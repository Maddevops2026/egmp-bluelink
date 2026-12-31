import { Config, CustomClimateConfig, ChargeLimitConfig, ClimateSeatSetting } from 'config'
import { Logger } from 'lib/logger'
import { Bluelink, ClimateRequest, ChargeLimit } from 'lib/bluelink-regions/base'
import { getChargeCompletionString, sleep } from 'lib/util'
import { t, getLocale } from 'lib/i18n'
import { checkPlugReminder } from 'lib/plugReminder'
import { checkSnowAlert } from 'lib/snowAlert'
import { getHealthSummary } from 'lib/vehicleHealth'
import { saveParkedPosition, runWalkAwayCheck } from 'lib/geofence'
import { runPeakCheck, forceChargeDuringPeak } from 'lib/hqPeak'
import { getChargeAdvice, runSmartChargeCheck } from 'lib/smartCharge'
import { geocodeDestination, planTrip, describeTripPlan } from 'lib/tripPlanner'
import { describeArrival } from 'tripView'
import { nearestMadCharge } from 'madChargeView'
import { getMaintenanceSummary } from 'lib/maintenance'
import { noteCommandSent } from 'lib/commandLog'
import { getEcoTips } from 'lib/ecoCoach'
import { startGuard, stopGuard, describeGuard, getActiveGuard } from 'lib/batteryGuard'
import { askCopilot, hasCopilotKey } from 'lib/copilot'
import { startTrip, endTrip } from 'lib/mileage'
import { describeParking, startParkingMeter } from 'lib/parking'
import { getMonthlyReports, describeMonthlyReport, getMonthKey, formatMonth } from 'lib/chargingLog'
import { getStormClimateRequest, getStormDuration } from 'lib/storm'
import { getWarmClimateRequest, getCoolClimateRequest, getClimateOffRequest } from 'lib/climate'
import { runPreconditionCheck, setManualDeparture, MAX_MANUAL_DEPARTURE } from 'lib/precondition'
import { createHomeSnapshot, isHomeSnapshotRequest } from 'lib/innovation'
import { getVehicleDistanceUnit } from 'lib/format'
import { parseClockTime, parseDelay } from 'lib/departureTime'
import { runTomorrowPlanCheck } from 'lib/tomorrowPlan'

const SIRI_LOG_FILE = 'egmp-bluelink-siri.log'

// A spoken unlock request waits this long for a "confirm" follow-up
const UNLOCK_CONFIRMATION_TIMEOUT = 60 * 1000

interface PendingSiriCommand {
  command: 'unlock'
  expires: number
}

/**
 * Normalizes text for keyword matching: lower case, no accents, straight apostrophes.
 * "Déverrouille l’auto" and "deverrouille l'auto" both become "deverrouille l'auto".
 * @param text - Dictated request or keyword
 * @returns The normalized text
 */
function normalizeForMatching(text: string): string {
  return text
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’`]/g, "'")
}

function getPendingCommandKey(): string {
  return `egmp-bluelink-siri-pending-${Script.name().replaceAll(' ', '')}`
}

/**
 * @returns The pending command waiting for confirmation, if it has not expired
 */
function getPendingCommand(): PendingSiriCommand | undefined {
  const key = getPendingCommandKey()
  if (!Keychain.contains(key)) return undefined
  try {
    const pending = JSON.parse(Keychain.get(key)) as PendingSiriCommand
    return pending.expires > Date.now() ? pending : undefined
  } catch (_error) {
    return undefined
  }
}

function setPendingCommand(command: PendingSiriCommand['command']) {
  Keychain.set(getPendingCommandKey(), JSON.stringify({ command, expires: Date.now() + UNLOCK_CONFIRMATION_TIMEOUT }))
}

function clearPendingCommand() {
  const key = getPendingCommandKey()
  if (Keychain.contains(key)) Keychain.remove(key)
}

/**
 * "L'auto est-elle barrée?", "est-ce que le char est verrouillé?", "is the car locked?": a question about the lock must
 * give the status, never lock or unlock. Only the state forms count ("est (elle) (dé)verrouillée", "est barrée",
 * "is ... (un)locked"), so an order that contains "est-ce que" ("est-ce que tu peux verrouiller l'auto?") still locks.
 * @param request - Normalized request
 * @returns True for a question about the lock state
 */
function isLockQuestion(request: string): boolean {
  return /\b(?:est|sont)[\s-]+(?:(?:elle|il)[\s-]+)?(?:de)?(?:verrouill|barr)(?:ees?|es?|s)?\b|\b(?:is|are)\b.*\b(?:un)?locked\b/.test(
    request,
  )
}

/**
 * Custom climate or charge limit called by its full name ("limite de recharge Road Trip"). Checked before the general
 * keywords, as a name can contain one of them ("trip" is also trip planning).
 * @param config - App configuration
 * @param request - Normalized request
 * @returns The matching command, if any
 */
function findNamedProfile(config: Config, request: string): commandDetection | undefined {
  const getWords = (text: string): string[] => normalizeForMatching(text).match(/[\p{L}\p{N}]+/gu) || []
  const requestWords = getWords(request)
  // every word of the name must be found: a word of 4 letters or more may also be the start of a request word, so
  // "Matin" finds "matinée" and "matinal"; shorter words must match exactly
  const isNamed = (name: string) => {
    const words = getWords(name)
    const isFound = (word: string) =>
      requestWords.some((requestWord) => (word.length >= 4 ? requestWord.startsWith(word) : requestWord === word))
    return words.length > 0 && words.every(isFound)
  }

  if (request.includes('charge') && request.includes('limit')) {
    const limit = config.chargeLimits.find((x) => isNamed(x.name))
    if (limit) return { words: [], function: setChargeLimit, data: limit }
  }
  // "arrête la climatisation Matin" must stop the climate, not start this profile
  const isStop = /\b(?:arret|etein|ferme|coupe|desactiv|stop|off\b)/.test(request)
  if (!isStop && /\bclim/.test(request)) {
    const climate = config.customClimates.find((x) => isNamed(x.name))
    if (climate) return { words: [], function: customClimate, data: climate }
  }
  return undefined
}

/**
 * Keywords short enough to hide inside another word: "pars" in "dispars", "tire" in "retire", "quitte" in "acquitte",
 * "data" in "metadata". They must start a word. Other keywords stay plain substrings, so that "chauffe" still matches
 * "réchauffe" and "verrouill" still matches "verrouillée".
 */
const WORD_START_KEYWORDS = ['pars', 'quitte', 'tire', 'data']

/**
 * Tells whether a keyword appears in the normalized request, following WORD_START_KEYWORDS.
 * @param request - Normalized request (see normalizeForMatching)
 * @param keyword - Keyword as written in commandMap
 * @returns True when the keyword is found
 */
function containsKeyword(request: string, keyword: string): boolean {
  const normalizedKeyword = normalizeForMatching(keyword)
  if (!WORD_START_KEYWORDS.includes(keyword)) return request.includes(normalizedKeyword)
  // the keyword must be at the start of the request or after a character that is not a letter or digit
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${normalizedKeyword}`, 'u').test(request)
}

export async function processSiriRequest(config: Config, bl: Bluelink, shortcutParameter: any): Promise<string> {
  const shortcutParameterAsString = String(shortcutParameter ?? '')
  const normalizedRequest = normalizeForMatching(shortcutParameterAsString)
  const logger = new Logger(SIRI_LOG_FILE, 100)
  if (config.debugLogging) logger.log(`Siri request: ${shortcutParameterAsString}`)
  if (isHomeSnapshotRequest(normalizedRequest.trim())) return getHomeSnapshot(bl)
  if (/^(?:domotique json|home assistant json)(?:\s|$)/.test(normalizedRequest.trim()))
    return t('siri.unsupported', { request: shortcutParameterAsString })

  // An explicit charger search is informational even if the sentence mentions departure or charging.
  if (
    /^(?:trouve|cherche|find|nearest|closest|borne rapide|fast charger)\b/.test(normalizedRequest.trim()) &&
    ((containsKeyword(normalizedRequest, 'borne') && containsKeyword(normalizedRequest, 'rapide')) ||
      (containsKeyword(normalizedRequest, 'fast') && containsKeyword(normalizedRequest, 'charger')))
  )
    return nearestMadCharge(bl)

  const commands: commandDetection[] = []
  const namedProfile = findNamedProfile(config, normalizedRequest)
  if (isLockQuestion(normalizedRequest)) commands.push({ words: [], function: getStatus })
  if (namedProfile) commands.push(namedProfile)
  commands.push(...commandMap)
  for (const value of config.customClimates) {
    commands.push({
      words: value.name.split(' ').concat(['climate']),
      function: customClimate,
      data: value,
    })
    // French: "<name> climatisation" or "clim <name>"
    commands.push({
      words: value.name.split(' ').concat(['clim']),
      function: customClimate,
      data: value,
    })
  }

  // note: the English keywords also match French requests ("limite de recharge <name>" contains "limit" and "charge")
  for (const value of config.chargeLimits) {
    commands.push({
      words: value.name.split(' ').concat(['charge', 'limit']),
      function: setChargeLimit,
      data: value,
    })
  }

  for (const commandDetection of commands) {
    let found = true
    for (const word of commandDetection.words) {
      if (!containsKeyword(normalizedRequest, word)) {
        if (config.debugLogging) logger.log(`could not find ${normalizeForMatching(word)} in ${normalizedRequest}`)
        found = false
        break
      }
    }

    if (found) {
      const response = await commandDetection.function(
        bl,
        commandDetection.data,
        normalizedRequest,
        shortcutParameterAsString,
      )
      if (config.debugLogging) logger.log(`Siri response: ${response}`)
      return response
    }
  }
  // no command matched: a free question goes to the AI copilot when it is set up
  if (config.copilotEnabled && hasCopilotKey() && shortcutParameterAsString.trim()) {
    return await askCopilot(config, await bl.getStatus(false, true), shortcutParameterAsString)
  }
  return t('siri.unsupported', { request: String(shortcutParameter) })
}

/**
 * Name used in Siri responses: the car nickname if set, otherwise "your <model>" in the current language.
 * @param bl - Bluelink instance (uses the cached status, no API call)
 * @returns The car reference for a spoken sentence
 */
function getCarReference(bl: Bluelink): string {
  const status = bl.getCachedStatus()
  return status.car.nickName || t('siri.yourCar', { model: status.car.modelName })
}

async function getStatus(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  const lastSeen = new Date(status.status.lastRemoteStatusCheck)

  // nickname, or "your <model>" - reads better than the model year in both languages
  const carName = getCarReference(bl)

  let response = t('siri.status.battery', {
    car: carName,
    soc: status.status.soc,
    lockState: status.status.locked ? t('siri.status.locked') : t('siri.status.unlocked'),
  })
  if (status.status.climate) response += t('siri.status.climateOn')

  if (status.status.isCharging) {
    const chargeCompleteTime = getChargeCompletionString(lastSeen, status.status.remainingChargeTimeMins, 'long')
    response += t('siri.status.charging', { power: status.status.chargingPower, time: chargeCompleteTime })
  } else if (status.status.isPluggedIn) {
    response += t('siri.status.pluggedIn')
  }
  const lastSeenShort = lastSeen.toLocaleString(getLocale(), {
    weekday: 'long',
    hour: 'numeric',
    minute: 'numeric',
  })
  response += t('siri.status.lastSeen', { car: carName, date: lastSeenShort })
  return response
}

async function getStatusData(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  return JSON.stringify(status, null, 2)
}

async function getHomeSnapshot(bl: Bluelink): Promise<string> {
  return JSON.stringify(
    createHomeSnapshot(bl.getCachedStatus().status, getVehicleDistanceUnit(bl.getConfig()), Date.now()),
  )
}

async function waitForCommandSent(
  bl: Bluelink,
  sleepTime = 200,
  startTime = Date.now(),
  counter = 1,
): Promise<boolean> {
  const lastCommand = bl.getLastCommandSent()
  if (lastCommand && lastCommand > startTime) return true
  if (counter > 10) return false
  await sleep(sleepTime)
  return await waitForCommandSent(bl, sleepTime, startTime, counter + 1)
}

async function getRemoteStatus(bl: Bluelink): Promise<string> {
  // send remote status request but dont wait for response as it takes to long
  // wait 5000ms just to ensure we send the command and allow for re-auth etc to complete
  bl.getStatus(true, true)
  //wait for getCar command to be completed + another 200ms to ensure the remote status command is sent
  const result = await waitForCommandSent(bl, 200)
  if (!result) return t('siri.remote.notSent')
  await sleep(200)
  return t('siri.remote.sent')
}

async function warm(bl: Bluelink): Promise<string> {
  return await blRequest(
    bl,
    'climate',
    t('siri.warm', { car: getCarReference(bl) }),
    getWarmClimateRequest(bl.getConfig()),
  )
}

async function cool(bl: Bluelink): Promise<string> {
  return await blRequest(
    bl,
    'climate',
    t('siri.cool', { car: getCarReference(bl) }),
    getCoolClimateRequest(bl.getConfig()),
  )
}

/**
 * Storm mode: saying the command is the confirmation (the app button asks for one).
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function storm(bl: Bluelink): Promise<string> {
  const config = bl.getConfig()
  return await blRequest(
    bl,
    'climate',
    t('siri.storm', { car: getCarReference(bl), minutes: getStormDuration(config) }),
    getStormClimateRequest(config),
  )
}

async function climateOff(bl: Bluelink): Promise<string> {
  return await blRequest(
    bl,
    'climate',
    t('siri.climateOff', { car: getCarReference(bl) }),
    getClimateOffRequest(bl.getConfig()),
  )
}

async function customClimate(bl: Bluelink, data: CustomClimateConfig): Promise<string> {
  return await blRequest(bl, 'climate', t('siri.customClimate', { name: data.name, car: getCarReference(bl) }), {
    ...data,
    enable: true,
    // also skips 'OFF', saved by earlier versions when the seats were left untouched
    ...(ClimateSeatSetting[data.seatClimate] && {
      seatClimateOption: {
        driver: ClimateSeatSetting[data.seatClimate],
        passenger: ['ALL', 'FRONT'].includes(data.seatClimateSettings) ? ClimateSeatSetting[data.seatClimate] : 0,
        rearLeft: ['ALL'].includes(data.seatClimateSettings) ? ClimateSeatSetting[data.seatClimate] : 0,
        rearRight: ['ALL'].includes(data.seatClimateSettings) ? ClimateSeatSetting[data.seatClimate] : 0,
      },
    }),
  } as ClimateRequest)
}

async function lock(bl: Bluelink): Promise<string> {
  return await blRequest(bl, 'lock', t('siri.lock', { car: getCarReference(bl) }))
}

async function unlock(bl: Bluelink): Promise<string> {
  clearPendingCommand()
  return await blRequest(bl, 'unlock', t('siri.unlock', { car: getCarReference(bl) }))
}

/**
 * Unlock request without confirmation words: asks for a spoken confirmation first when enabled in the settings.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function requestUnlock(bl: Bluelink): Promise<string> {
  if (!bl.getConfig().siriConfirmUnlock) return await unlock(bl)
  setPendingCommand('unlock')
  return t('siri.unlock.confirmPrompt', { car: getCarReference(bl) })
}

/**
 * "Confirm" follow-up: runs the pending command if it has not expired.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function confirmPendingCommand(bl: Bluelink): Promise<string> {
  const pending = getPendingCommand()
  if (!pending) return t('siri.confirm.nothingPending')
  return await unlock(bl)
}

/**
 * "Cancel" follow-up: forgets the pending command.
 * @returns The Siri response
 */
async function cancelPendingCommand(): Promise<string> {
  const pending = getPendingCommand()
  clearPendingCommand()
  return pending ? t('siri.confirm.cancelled') : t('siri.confirm.nothingPending')
}

async function startCharge(bl: Bluelink): Promise<string> {
  return await blRequest(bl, 'startCharge', t('siri.startCharge', { car: getCarReference(bl) }))
}

async function setChargeLimit(bl: Bluelink, data: ChargeLimitConfig): Promise<string> {
  return await blRequest(bl, 'chargeLimit', t('siri.chargeLimit', { name: data.name, car: getCarReference(bl) }), {
    acPercent: data.acPercent,
    dcPercent: data.dcPercent,
  } as ChargeLimit)
}

async function stopCharge(bl: Bluelink): Promise<string> {
  return await blRequest(bl, 'stopCharge', t('siri.stopCharge', { car: getCarReference(bl) }))
}

async function blRequest(
  bl: Bluelink,
  type: import('./lib/bluelink-regions/base').BluelinkCommandType,
  message: string,
  payload?: any,
): Promise<string> {
  noteCommandSent(type) // lets the anomaly detector know a stop was intentional
  const startTime = Date.now()
  let commandSent = false
  let counter = 1
  bl.processRequest(type, payload, async (_isComplete, _didSucceed, _data) => {
    const lastCommand = bl.getLastCommandSent()
    if (lastCommand && lastCommand > startTime) commandSent = true
  })
  while (!commandSent && counter < 10) {
    await sleep(500)
    counter += 1
  }
  return message
}

/**
 * Plug in reminder check on demand (ex: a Shortcuts automation at 9 PM, or "est-ce que l'auto est branchée?").
 * Uses a fresh API status (no car wake up). Sends the notification when needed, at most once per evening.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function plugReminderCheck(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  return (await checkPlugReminder(bl.getConfig(), status, true)).message
}

/**
 * Departure preconditioning on demand (ex: a Shortcuts automation when the alarm stops, or "prépare l'auto pour mon
 * départ"). Starts the climate when the next calendar departure is close, otherwise says when it will start.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function preconditionCheck(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  return (await runPreconditionCheck(bl.getConfig(), bl, status, true)).message
}

/**
 * "Je pars dans 10 minutes" / "Je pars à 7 h 30" / "I'm leaving in 10 minutes": warms or cools the car (depending on the forecast) so it
 * is ready at departure - right away when the departure is within 30 minutes, otherwise later on a widget refresh or
 * Shortcuts check (Scriptable cannot schedule an action itself).
 * @param bl - Bluelink instance
 * @param _data - Unused
 * @param request - Normalized request
 * @returns The Siri response
 */
async function readyWhenYouAre(bl: Bluelink, _data?: any, request?: string): Promise<string> {
  const text = request || ''
  // a departure days or weeks away is out of reach, whatever the number ("dans 2 semaines")
  if (
    /\b(?:\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|one|two|three|four|five|ten|a|an)\s+(?:jours?|days?|semaines?|weeks?)\b/.test(
      text,
    )
  )
    return t('ready.tooFar')
  const now = Date.now()
  const clockTime = parseClockTime(text, new Date(now))
  // a bare number is not a delay here: "je pars avec 2 personnes" must not start the climate 2 minutes from now
  const minutes = clockTime ? (clockTime.getTime() - now) / (60 * 1000) : parseDelay(text, false)
  if (minutes === undefined || minutes <= 0) return t('ready.noDelay')
  if (minutes * 60 * 1000 > MAX_MANUAL_DEPARTURE) return t('ready.tooFar')
  const departure = setManualDeparture(new Date(now + minutes * 60 * 1000))
  const status = await bl.getStatus(false, true)
  return (await runPreconditionCheck(bl.getConfig(), bl, status, true, departure)).message
}

/**
 * Snow alert on demand ("va-t-il neiger cette nuit?", "snow").
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function snowAlertCheck(bl: Bluelink): Promise<string> {
  return (await checkSnowAlert(bl.getConfig(), bl.getCachedStatus(), true)).message
}

/**
 * Vehicle health summary ("santé de l'auto", "pneus", "health", "tires"), from a fresh API status.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function healthCheck(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  return getHealthSummary(bl.getConfig(), status).replace(/\n• /g, '. ').replace(/\n/g, '. ').replace(/^• /, '')
}

/**
 * "Stationné" / "parked": saves the iPhone position as the car position (ex: on Bluetooth disconnection).
 * @returns The Siri response
 */
async function parked(): Promise<string> {
  return await saveParkedPosition()
}

/**
 * "Éloigné" / "walk away": alerts or locks when the iPhone is away from an unlocked car. Never unlocks.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function walkAway(bl: Bluelink): Promise<string> {
  return await runWalkAwayCheck(bl.getConfig(), bl)
}

/**
 * Monthly report ("bilan du mois", "monthly report"): this month so far, and last month.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function monthlyReport(bl: Bluelink): Promise<string> {
  const config = bl.getConfig()
  const reports = getMonthlyReports(config)
  const now = new Date()
  const current = reports.find((x) => x.month === getMonthKey(now.getTime()))
  const previousMonth = getMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 15).getTime())
  const previous = reports.find((x) => x.month === previousMonth)
  const sentences = []
  if (current) sentences.push(t('report.siri', { report: describeMonthlyReport(config, current) }))
  if (previous) {
    sentences.push(
      t('report.siriPrevious', { month: formatMonth(previousMonth), report: describeMonthlyReport(config, previous) }),
    )
  }
  return sentences.length > 0 ? sentences.join(' ') : t('report.none')
}

/**
 * Hydro-Québec peak check ("pointe", "peak"): pauses / resumes home charging when enabled, says the next peak.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function peakCheck(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  return (await runPeakCheck(bl.getConfig(), bl, status, true)).message
}

/**
 * "Force la recharge" / "force charging": starts charging and ignores the current peak.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function forceCharge(bl: Bluelink): Promise<string> {
  return await forceChargeDuringPeak(bl.getConfig(), bl)
}

/**
 * Best time to charge ("quand recharger?", "meilleur moment", "best time to charge"): advice, and the delayed charge
 * check when the automatic delay is on (ex: a Shortcuts automation at night).
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function bestTimeToCharge(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  await runSmartChargeCheck(bl.getConfig(), bl, status)
  return await getChargeAdvice(bl.getConfig(), status)
}

/**
 * Tomorrow plan ("plan de demain", "tomorrow plan"): distance of the next day with trips and charge target.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function tomorrowPlan(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  return await runTomorrowPlanCheck(bl.getConfig(), status, true)
}

/**
 * Trip planning ("trajet vers Québec", "itinéraire pour Sherbrooke", "trip to Quebec City").
 * @param bl - Bluelink instance
 * @param _data - Unused
 * @param request - Normalized request (the destination is what follows "vers", "pour", "à" or "to")
 * @returns The Siri response
 */
async function tripPlan(bl: Bluelink, _data?: any, request?: string): Promise<string> {
  // what follows the last "vers / pour / à / to" (ex: "trajet pour aller a quebec" -> "quebec")
  const match = (request || '').match(/.*\b(?:vers|pour|jusqu'a|a|to)\s+(.+)$/)
  const query = match && match[1] ? match[1].replace(/[?.!]+$/, '').trim() : ''
  if (!query) return t('trip.siriNoDestination')
  const destination = await geocodeDestination(query)
  if (!destination) return t('trip.noDestination', { query })
  const status = await bl.getStatus(false, true)
  const plan = await planTrip(bl.getConfig(), status, destination)
  return plan ? describeTripPlan(bl.getConfig(), plan).replace(/\n• /g, '. ').replace(/\n/g, ' ') : t('trip.noRoute')
}

/**
 * Maintenance summary ("entretien", "pneus d'hiver", "maintenance").
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function maintenanceCheck(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  return getMaintenanceSummary(bl.getConfig(), status).replace(/\n/g, '. ')
}

/**
 * "Où est l'auto?" / "where is my car": parking address and age of the position.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function whereIsTheCar(bl: Bluelink): Promise<string> {
  return await describeParking(bl.getCachedStatus())
}

/**
 * "Parcomètre 2 heures" / "parking meter 90 minutes": parking meter timer with reminders.
 * @param bl - Bluelink instance
 * @param _data - Unused
 * @param request - Normalized request (the duration is read like a departure delay)
 * @returns The Siri response
 */
async function parkingMeter(bl: Bluelink, _data?: any, request?: string): Promise<string> {
  const minutes = parseDelay(request || '')
  if (!minutes || minutes <= 0) return t('parking.meterNoDelay')
  return await startParkingMeter(bl.getConfig(), minutes)
}

/**
 * Eco-driving tips ("conseils de conduite", "écoconduite", "driving tips").
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function ecoTips(bl: Bluelink): Promise<string> {
  return getEcoTips(bl.getConfig(), bl.getCachedStatus()).join(' ')
}

/**
 * V2L guard ("mode V2L", "V2L"): starts the battery guard, or gives its status when it is already on.
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function v2lGuard(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  return getActiveGuard() ? describeGuard(status) : startGuard(bl.getConfig(), 'v2l', status)
}

/**
 * Camping mode ("mode camping", "camping mode"): battery guard with the camping minimum, safety reminders, and the
 * car's utility mode (Bluelink can only run the climate 30 minutes per remote command).
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
async function campingGuard(bl: Bluelink): Promise<string> {
  const status = await bl.getStatus(false, true)
  if (getActiveGuard()?.mode === 'camping') return describeGuard(status)
  return `${startGuard(bl.getConfig(), 'camping', status)} ${t('guard.campingSafety')}`
}

/**
 * Stops the V2L / camping guard ("arrête la surveillance", "stop monitoring").
 * @returns The Siri response
 */
async function stopBatteryGuard(): Promise<string> {
  return stopGuard()
}

/**
 * "Début de trajet d'affaires, réunion client" / "start business trip": starts a mileage log trip.
 * @param bl - Bluelink instance
 * @param _data - Unused
 * @param request - Normalized request (category)
 * @param original - Sentence as dictated (purpose, with its capitals and accents for the tax log)
 * @returns The Siri response
 */
async function startMileageTrip(bl: Bluelink, _data?: any, request?: string, original?: string): Promise<string> {
  const text = request || ''
  const category = /affaire|business|travail|work/.test(text)
    ? 'business'
    : /personnel|perso|personal/.test(text)
      ? 'personal'
      : undefined
  // purpose: what follows the category word or "pour" / "for" (ex: "début de trajet d'affaires, réunion client")
  const purpose = ((original || text).match(/(?:affaires?|business|pour|for)[,\s]+(.+)$/i) || [])[1]
    ?.replace(/[?.!]+$/, '')
    .trim()
  return await startTrip(bl.getConfig(), await bl.getStatus(false, true), category, purpose)
}

/**
 * "Fin de trajet à Laval" / "end trip": ends the mileage log trip.
 * @param bl - Bluelink instance
 * @param _data - Unused
 * @param request - Normalized request
 * @param original - Sentence as dictated (destination after the last "à" / "to", capitals and accents kept)
 * @returns The Siri response
 */
async function endMileageTrip(bl: Bluelink, _data?: any, request?: string, original?: string): Promise<string> {
  const destination = ((original || request || '').match(/.*(?:^|\s)(?:à|a|to|at)\s+(.+)$/i) || [])[1]
    ?.replace(/[?.!]+$/, '')
    .trim()
  return endTrip(bl.getConfig(), await bl.getStatus(false, true), destination)
}

/**
 * "Partage mon arrivée vers Québec" / "share my arrival to Québec": the arrival message (charging stops included),
 * for a Shortcut that sends it with the Messages action (confirmed by the owner).
 * @param bl - Bluelink instance
 * @param _data - Unused
 * @param request - Normalized request (destination after the last "vers / pour / à / to")
 * @returns The arrival message
 */
async function shareArrival(bl: Bluelink, _data?: any, request?: string): Promise<string> {
  const match = (request || '').match(/.*\b(?:vers|pour|jusqu'a|a|to)\s+(.+)$/)
  const query = match && match[1] ? match[1].replace(/[?.!]+$/, '').trim() : ''
  if (!query) return t('trip.siriNoDestination')
  const destination = await geocodeDestination(query)
  if (!destination) return t('trip.noDestination', { query })
  const plan = await planTrip(bl.getConfig(), await bl.getStatus(false, true), destination)
  return plan ? (plan.incomplete ? t('trip.incomplete') : describeArrival(bl.getConfig(), plan)) : t('trip.noRoute')
}

interface commandDetection {
  words: string[]
  function: (bl: Bluelink, data?: any, request?: string, original?: string) => Promise<string>
  data?: any
}

// Note order matters in this list, as we check a sentence for presence of words
// and certain words contain sub-words. Hence "unlock" needs to be before "lock" etc
// Keywords are compared without case or accents (see normalizeForMatching), French keywords are word stems so
// they match the usual verb forms ("verrouille", "verrouiller", ...).
const commandMap: commandDetection[] = [
  // questions such as "est-ce que l'auto est (dé)verrouillée?" must give the status, never lock or unlock
  { words: ['verrouillee'], function: getStatus },
  // unlock with the confirmation in the same sentence (ex: a Shortcut that asked for confirmation itself)
  { words: ['unlock', 'confirm'], function: unlock },
  { words: ['deverrouill', 'confirm'], function: unlock },
  { words: ['debarr', 'confirm'], function: unlock },
  // follow-ups of a spoken unlock request
  { words: ['confirm'], function: confirmPendingCommand },
  { words: ['cancel'], function: cancelPendingCommand },
  { words: ['annul'], function: cancelPendingCommand },
  // evening plug in reminder ("rappel", "est-ce que l'auto est branchée?", "plug reminder")
  { words: ['plug'], function: plugReminderCheck },
  { words: ['rappel'], function: plugReminderCheck },
  { words: ['branche'], function: plugReminderCheck },
  // "pars le chauffage" starts the climate, it is not a departure
  { words: ['pars le chauffage'], function: warm },
  { words: ['pars la clim'], function: cool },
  // "je pars dans 10 minutes", "je pars à 7 h 30" / "I'm leaving in 10 minutes" - before the calendar departure keywords
  { words: ['pars'], function: readyWhenYouAre },
  { words: ['quitte'], function: readyWhenYouAre },
  { words: ['depart', 'dans'], function: readyWhenYouAre },
  { words: ['leaving'], function: readyWhenYouAre },
  { words: ['leave', 'in'], function: readyWhenYouAre },
  // departure preconditioning ("prépare l'auto pour mon départ", "departure")
  { words: ['depart'], function: preconditionCheck },
  { words: ['departure'], function: preconditionCheck },
  { words: ['precondition'], function: preconditionCheck },
  // storm mode ("mode tempête", "storm mode") - before snow: "tempête de neige" is storm mode
  { words: ['storm'], function: storm },
  { words: ['tempete'], function: storm },
  // maintenance ("entretien", "maintenance")
  { words: ['entretien'], function: maintenanceCheck },
  { words: ['maintenance'], function: maintenanceCheck },
  // arrival time sharing ("partage mon arrivée vers Québec", "share my arrival to Quebec")
  { words: ['partage', 'arrivee'], function: shareArrival },
  { words: ['share', 'arrival'], function: shareArrival },
  // business mileage log (before trip planning: "début de trajet" also contains "trajet")
  { words: ['plan', 'demain'], function: tomorrowPlan },
  { words: ['tomorrow', 'plan'], function: tomorrowPlan },

  { words: ['debut', 'trajet'], function: startMileageTrip },
  { words: ['fin', 'trajet'], function: endMileageTrip },
  { words: ['start', 'trip'], function: startMileageTrip },
  { words: ['end', 'trip'], function: endMileageTrip },
  // trip planning ("trajet vers Québec", "trip to Quebec City")
  { words: ['trajet'], function: tripPlan },
  { words: ['itineraire'], function: tripPlan },
  { words: ['trip'], function: tripPlan },
  // best time to charge ("quand recharger?", "meilleur moment pour recharger", "best time to charge")
  { words: ['quand', 'recharge'], function: bestTimeToCharge },
  { words: ['meilleur moment'], function: bestTimeToCharge },
  { words: ['best time'], function: bestTimeToCharge },
  // Hydro-Québec peaks ("force la recharge" before the generic charge commands)
  { words: ['force', 'recharge'], function: forceCharge },
  { words: ['force', 'charg'], function: forceCharge },
  { words: ['pointe'], function: peakCheck },
  { words: ['peak'], function: peakCheck },
  // V2L / camping battery guard
  { words: ['arret', 'surveillance'], function: stopBatteryGuard },
  { words: ['stop', 'monitoring'], function: stopBatteryGuard },
  { words: ['v2l'], function: v2lGuard },
  { words: ['camping'], function: campingGuard },
  // eco-driving coach ("conseils de conduite", "écoconduite", "driving tips")
  { words: ['conseil', 'conduite'], function: ecoTips },
  { words: ['ecoconduite'], function: ecoTips },
  { words: ['driving', 'tip'], function: ecoTips },
  // monthly report ("bilan du mois", "monthly report")
  { words: ['bilan'], function: monthlyReport },
  { words: ['monthly'], function: monthlyReport },
  // parking ("où est l'auto?", "parcomètre 2 heures", "where is my car", "parking meter 90 minutes")
  { words: ['parcometre'], function: parkingMeter },
  { words: ['parking', 'meter'], function: parkingMeter },
  { words: ['ou est', 'auto'], function: whereIsTheCar },
  { words: ['ou est', 'voiture'], function: whereIsTheCar },
  { words: ['where', 'car'], function: whereIsTheCar },
  // walk away check: "stationné" saves the parking position, "éloigné" checks the lock state from afar
  { words: ['stationn'], function: parked },
  { words: ['parked'], function: parked },
  { words: ['eloign'], function: walkAway },
  { words: ['walk', 'away'], function: walkAway },
  { words: ['georep'], function: walkAway },
  // vehicle health ("santé de l'auto", "pression des pneus", "vehicle health", "tires")
  { words: ['sante'], function: healthCheck },
  { words: ['pneu'], function: healthCheck },
  { words: ['health'], function: healthCheck },
  { words: ['tire'], function: healthCheck },
  // overnight snow alert ("va-t-il neiger cette nuit?", "snow tonight")
  { words: ['neig'], function: snowAlertCheck },
  { words: ['snow'], function: snowAlertCheck },
  {
    words: ['status', 'remote'],
    function: getRemoteStatus,
  },
  { words: ['etat', 'distance'], function: getRemoteStatus },
  { words: ['actualise'], function: getRemoteStatus },
  { words: ['rafraich', 'etat'], function: getRemoteStatus },
  {
    words: ['data'],
    function: getStatusData,
  },
  { words: ['donnees'], function: getStatusData },
  {
    words: ['status'],
    function: getStatus,
  },
  { words: ['etat'], function: getStatus },
  { words: ['statut'], function: getStatus },
  // French climate off before warm / cool ("arrête le chauffage", "éteins la clim")
  { words: ['arret', 'clim'], function: climateOff },
  { words: ['arret', 'chauff'], function: climateOff },
  { words: ['eteins', 'clim'], function: climateOff },
  { words: ['eteins', 'chauff'], function: climateOff },
  { words: ['ferme', 'clim'], function: climateOff },
  { words: ['ferme', 'chauff'], function: climateOff },
  { words: ['coupe', 'clim'], function: climateOff },
  { words: ['coupe', 'chauff'], function: climateOff },
  // "démarre le chauffage" - with a verb, so that a question about heating still goes to the copilot
  { words: ['demarre', 'chauffage'], function: warm },
  { words: ['allume', 'chauffage'], function: warm },
  { words: ['active le chauffage'], function: warm },
  { words: ['mets le chauffage'], function: warm },
  { words: ['lance', 'chauffage'], function: warm },
  { words: ['demarre', 'clim'], function: cool },
  { words: ['allume', 'clim'], function: cool },
  { words: ['active la clim'], function: cool },
  { words: ['mets la clim'], function: cool },
  { words: ['lance', 'clim'], function: cool },
  {
    words: ['warm'],
    function: warm,
  },
  { words: ['chauffe'], function: warm },
  {
    words: ['cool'],
    function: cool,
  },
  { words: ['climatise'], function: cool },
  { words: ['rafraich'], function: cool },
  {
    words: ['climate', 'off'],
    function: climateOff,
  },
  {
    words: ['unlock'],
    function: requestUnlock,
  },
  { words: ['deverrouill'], function: requestUnlock },
  { words: ['debarr'], function: requestUnlock },
  {
    words: ['lock'],
    function: lock,
  },
  { words: ['verrouill'], function: lock },
  { words: ['barre'], function: lock },
  {
    words: ['start', 'charging'],
    function: startCharge,
  },
  { words: ['demarre', 'recharge'], function: startCharge },
  { words: ['commence', 'recharge'], function: startCharge },
  { words: ['lance', 'recharge'], function: startCharge },
  {
    words: ['stop', 'charging'],
    function: stopCharge,
  },
  { words: ['arret', 'recharge'], function: stopCharge },
  { words: ['stop', 'recharge'], function: stopCharge },
  { words: ['suspend', 'recharge'], function: stopCharge },
]

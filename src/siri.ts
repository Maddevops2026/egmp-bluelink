import {
  Config,
  CustomClimateConfig,
  ChargeLimitConfig,
  ClimateSeatSetting,
  ClimateSeatSettingCool,
  ClimateSeatSettingWarm,
} from 'config'
import { Logger } from 'lib/logger'
import { Bluelink, ClimateRequest, ChargeLimit } from 'lib/bluelink-regions/base'
import { getChargeCompletionString, sleep } from 'lib/util'
import { t, getLocale } from 'lib/i18n'
import { checkPlugReminder } from 'lib/plugReminder'
import { getStormClimateRequest, getStormDuration } from 'lib/storm'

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

export async function processSiriRequest(config: Config, bl: Bluelink, shortcutParameter: any): Promise<string> {
  const shortcutParameterAsString = String(shortcutParameter ?? '')
  const normalizedRequest = normalizeForMatching(shortcutParameterAsString)
  const logger = new Logger(SIRI_LOG_FILE, 100)
  if (config.debugLogging) logger.log(`Siri request: ${shortcutParameterAsString}`)

  const commands = commandMap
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
      if (!normalizedRequest.includes(normalizeForMatching(word))) {
        if (config.debugLogging) logger.log(`could not find ${normalizeForMatching(word)} in ${normalizedRequest}`)
        found = false
        break
      }
    }

    if (found) {
      const response = await commandDetection.function(bl, commandDetection.data)
      if (config.debugLogging) logger.log(`Siri response: ${response}`)
      return response
    }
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
  const config = bl.getConfig()
  return await blRequest(bl, 'climate', t('siri.warm', { car: getCarReference(bl) }), {
    enable: true,
    frontDefrost: true,
    rearDefrost: true,
    steering: true,
    temp: bl.getConfig().climateTempWarm,
    durationMinutes: 15,
    ...(config.climateSeatLevel !== 'Off' && {
      seatClimateOption: {
        driver: ClimateSeatSettingWarm[config.climateSeatLevel],
        passenger: ClimateSeatSettingWarm[config.climateSeatLevel],
        rearLeft: ClimateSeatSettingWarm[config.climateSeatLevel],
        rearRight: ClimateSeatSettingWarm[config.climateSeatLevel],
      },
    }),
  } as ClimateRequest)
}

async function cool(bl: Bluelink): Promise<string> {
  const config = bl.getConfig()
  return await blRequest(bl, 'climate', t('siri.cool', { car: getCarReference(bl) }), {
    enable: true,
    frontDefrost: false,
    rearDefrost: false,
    steering: false,
    temp: config.climateTempCold,
    durationMinutes: 15,
    ...(config.climateSeatLevel !== 'Off' && {
      seatClimateOption: {
        driver: ClimateSeatSettingCool[config.climateSeatLevel],
        passenger: ClimateSeatSettingCool[config.climateSeatLevel],
        rearLeft: ClimateSeatSettingCool[config.climateSeatLevel],
        rearRight: ClimateSeatSettingCool[config.climateSeatLevel],
      },
    }),
  } as ClimateRequest)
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
  const config = bl.getConfig()
  return await blRequest(bl, 'climate', t('siri.climateOff', { car: getCarReference(bl) }), {
    enable: false,
    frontDefrost: false,
    rearDefrost: false,
    steering: false,
    temp: config.climateTempCold,
    durationMinutes: 15,
  } as ClimateRequest)
}

async function customClimate(bl: Bluelink, data: CustomClimateConfig): Promise<string> {
  return await blRequest(bl, 'climate', t('siri.customClimate', { name: data.name, car: getCarReference(bl) }), {
    ...data,
    enable: true,
    ...(data.seatClimate &&
      data.seatClimate !== 'Off' && {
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

async function blRequest(bl: Bluelink, type: string, message: string, payload?: any): Promise<string> {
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

interface commandDetection {
  words: string[]
  function: (bl: Bluelink, data?: any) => Promise<string>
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
  // storm mode ("mode tempête", "storm mode")
  { words: ['storm'], function: storm },
  { words: ['tempete'], function: storm },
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

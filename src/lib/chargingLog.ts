/**
 * Charging log: one entry per charging session, built from the car statuses the app reads.
 *
 * Each status read (widget refresh, app, Siri) opens a session when the car starts charging, updates it while it
 * charges and closes it when it stops. Statuses are sparse (widget refreshes), so times are approximate: the end is the
 * first status seen after charging, capped by the completion time estimated while charging.
 * Energy and cost are computed when read (battery capacity x state of charge gained, rates from the settings), so a
 * settings change updates the whole history. The log is stored in a local Scriptable file (it can outgrow the
 * Keychain).
 */

import { Config, getChargingLogConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { getWeather } from './weather'
import { t, getLocale } from './i18n'
import { getVehicleDistanceUnit } from './format'

// Above this power the car is on a DC fast charger (same rule as getChargingPowerString)
const DC_POWER_THRESHOLD = 11 // kW
// Sessions adding less than this are ignored (status glitches, a few minutes plugged in)
const MIN_SESSION_SOC_GAIN = 1 // percent
const MAX_SESSIONS = 1000
// Consumption between two charges is only computed over this distance at least (short trips are too imprecise)
const MIN_TRIP_DISTANCE = 10 // km or mi

export interface ChargingSession {
  /** Start time (epoch milliseconds), also the unique id */
  start: number
  end?: number
  /** Last status seen while charging (epoch milliseconds) */
  lastSeen: number
  /** Completion time estimated by the car at the last status seen while charging */
  expectedEnd?: number
  startSoc: number
  endSoc: number
  maxPowerKw: number
  fast: boolean
  /** Outdoor temperature when the session started (Celsius) */
  tempC?: number
  odometerStart?: number
  odometerEnd?: number
  /** Estimated range when the session started */
  rangeStart?: number
  /** Rounded car location, used to group sessions per charger */
  latitude?: number
  longitude?: number
  open: boolean
  /** Amount actually paid, entered by the user (replaces the estimated cost) */
  paid?: number
  /** Energy measured by the home charger (kWh), entered or imported - the charger, not the car, is the reference */
  chargerKwh?: number
}

interface ChargingLogFile {
  version: 1
  sessions: ChargingSession[]
  /** Charger names (reverse geocoded or set by the user), by charger key */
  chargers?: Record<string, string>
  /** First and last odometer seen each month (YYYY-MM), for the monthly distance */
  odometer?: Record<string, { first: number; last: number }>
  /** Last month whose report notification was sent (YYYY-MM) */
  lastReportedMonth?: string
}

function getLogPath(): string {
  const fm = FileManager.local()
  return fm.joinPath(fm.libraryDirectory(), `egmp-bluelink-charging-log-${Script.name().replaceAll(' ', '')}.json`)
}

function readLogFile(): ChargingLogFile {
  try {
    const fm = FileManager.local()
    const path = getLogPath()
    if (!fm.fileExists(path)) return { version: 1, sessions: [] }
    const file = JSON.parse(fm.readString(path)) as ChargingLogFile
    return { ...file, version: 1, sessions: file.sessions || [], chargers: file.chargers || {} }
  } catch (_error) {
    return { version: 1, sessions: [] }
  }
}

function writeLogFile(file: ChargingLogFile) {
  FileManager.local().writeString(
    getLogPath(),
    JSON.stringify({ ...file, version: 1, sessions: file.sessions.slice(-MAX_SESSIONS) }),
  )
}

/** @returns All sessions, oldest first */
export function readChargingSessions(): ChargingSession[] {
  return readLogFile().sessions
}

function writeChargingSessions(sessions: ChargingSession[]) {
  writeLogFile({ ...readLogFile(), sessions: sessions })
}

/**
 * Saves the amount actually paid for a session (undefined removes it and goes back to the estimate).
 * @param start - Session start (its id)
 * @param paid - Amount paid
 */
export function setSessionPaid(start: number, paid: number | undefined) {
  const sessions = readChargingSessions()
  const session = sessions.find((x) => x.start === start)
  if (!session) return
  session.paid = paid
  writeChargingSessions(sessions)
}

/**
 * Saves the energy measured by the home charger for a session (undefined removes it).
 * @param start - Session start (its id)
 * @param kwh - kWh measured by the charger
 */
export function setSessionChargerKwh(start: number, kwh: number | undefined) {
  const sessions = readChargingSessions()
  const session = sessions.find((x) => x.start === start)
  if (!session) return
  session.chargerKwh = kwh
  writeChargingSessions(sessions)
}

/** Deletes the whole log (from the log screen) */
export function clearChargingLog() {
  writeChargingSessions([])
}

/**
 * Updates the log from a car status. Never throws.
 * @param config - App config (log settings)
 * @param status - Latest car status
 */
export async function recordChargingStatus(config: Config, status: Status) {
  try {
    if (!getChargingLogConfig(config).enabled) return
    recordMonthlyOdometer(status)
    await sendMonthlyReportIfDue(config)
    const s = status.status
    const seen = s.lastRemoteStatusCheck
    const sessions = readChargingSessions()
    const open = sessions.find((session) => session.open)
    if (open && seen <= open.lastSeen && s.isCharging) return // already recorded

    if (s.isCharging) {
      const expectedEnd = s.remainingChargeTimeMins > 0 ? seen + s.remainingChargeTimeMins * 60 * 1000 : undefined
      if (open) {
        open.lastSeen = seen
        open.endSoc = Math.max(open.endSoc, s.soc)
        open.maxPowerKw = Math.max(open.maxPowerKw, s.chargingPower || 0)
        open.fast = open.fast || s.chargingPower > DC_POWER_THRESHOLD
        open.expectedEnd = expectedEnd
      } else {
        const weather = await getWeather(s.location)
        const latitude = s.location ? Number(s.location.latitude) : NaN
        const longitude = s.location ? Number(s.location.longitude) : NaN
        sessions.push({
          start: seen,
          lastSeen: seen,
          expectedEnd: expectedEnd,
          startSoc: s.soc,
          endSoc: s.soc,
          maxPowerKw: s.chargingPower || 0,
          fast: s.chargingPower > DC_POWER_THRESHOLD,
          tempC: weather ? weather.currentC : undefined,
          odometerStart: s.odometer || undefined,
          rangeStart: s.range || undefined,
          ...(!isNaN(latitude) &&
            !isNaN(longitude) && {
              latitude: Math.round(latitude * 1000) / 1000,
              longitude: Math.round(longitude * 1000) / 1000,
            }),
          open: true,
        })
      }
    } else if (open) {
      if (seen < open.lastSeen) return // older status than what was recorded
      // a higher state of charge means it kept charging after the last status seen while charging
      open.endSoc = Math.max(open.endSoc, s.soc)
      open.end = open.expectedEnd ? Math.min(seen, open.expectedEnd) : seen
      open.odometerEnd = s.odometer || undefined
      open.open = false
      if (open.endSoc - open.startSoc < MIN_SESSION_SOC_GAIN) sessions.splice(sessions.indexOf(open), 1)
    } else {
      return
    }
    writeChargingSessions(sessions)
  } catch (_error) {
    // the log is best effort - never break the widget / app / Siri
  }
}

/**
 * @param config - App config (battery capacity)
 * @param session - Charging session
 * @returns Energy added to the battery in kWh (estimate from the state of charge gained)
 */
export function getSessionEnergy(config: Config, session: ChargingSession): number {
  return ((session.endSoc - session.startSoc) / 100) * getChargingLogConfig(config).batteryCapacityKwh
}

/**
 * @param config - App config (rates)
 * @param session - Charging session
 * @returns Estimated cost: energy x the home (AC) or public fast charger (DC) rate
 */
export function getSessionCost(config: Config, session: ChargingSession): number {
  if (session.paid !== undefined) return session.paid
  const logConfig = getChargingLogConfig(config)
  return getSessionEnergy(config, session) * (session.fast ? logConfig.publicDcRate : logConfig.homeRate)
}

/** @returns Session duration in minutes (until now for an open session) */
export function getSessionMinutes(session: ChargingSession): number {
  return Math.round(((session.end || session.lastSeen) - session.start) / 60000)
}

export interface TemperatureBucket {
  /** Lower bound (Celsius), undefined for the coldest bucket */
  min?: number
  /** Upper bound (Celsius), undefined for the warmest bucket */
  max?: number
  /** Average consumption in kWh per 100 km (or mi) between charges, if measured */
  consumption?: number
  /** Average estimated range at 100 % */
  rangeAtFull?: number
  samples: number
}

const BUCKET_LIMITS = [-20, -10, 0, 10, 20]

function getBucketIndex(tempC: number): number {
  const index = BUCKET_LIMITS.findIndex((limit) => tempC < limit)
  return index === -1 ? BUCKET_LIMITS.length : index
}

/**
 * Winter effect: consumption between charges and estimated range at 100 %, grouped by outdoor temperature.
 * Consumption uses the energy used between the end of a charge and the start of the next one, over the distance
 * driven between them (needs the odometer), with the temperature at the start of the next charge.
 * @param config - App config (battery capacity)
 * @param sessions - Charging sessions, oldest first
 * @returns One bucket per temperature range, coldest first
 */
export function getTemperatureBuckets(config: Config, sessions: ChargingSession[]): TemperatureBucket[] {
  const capacity = getChargingLogConfig(config).batteryCapacityKwh
  const consumption: number[][] = BUCKET_LIMITS.map(() => []).concat([[]])
  const ranges: number[][] = BUCKET_LIMITS.map(() => []).concat([[]])
  const closed = sessions.filter((session) => !session.open)
  closed.forEach((session, index) => {
    if (session.tempC === undefined) return
    const bucket = getBucketIndex(session.tempC)
    if (session.rangeStart && session.startSoc >= 10)
      ranges[bucket]?.push((session.rangeStart / session.startSoc) * 100)
    const previous = closed[index - 1]
    if (!previous || previous.odometerEnd === undefined || session.odometerStart === undefined) return
    const distance = session.odometerStart - previous.odometerEnd
    const energy = ((previous.endSoc - session.startSoc) / 100) * capacity
    if (distance >= MIN_TRIP_DISTANCE && energy > 0) consumption[bucket]?.push((energy / distance) * 100)
  })
  const average = (values: number[] | undefined) =>
    values && values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : undefined
  return consumption.map((values, index) => ({
    min: index === 0 ? undefined : BUCKET_LIMITS[index - 1],
    max: BUCKET_LIMITS[index],
    consumption: average(values),
    rangeAtFull: average(ranges[index]),
    samples: Math.max(values.length, ranges[index]?.length || 0),
  }))
}

export interface ChargerStats {
  /** Charger key (rounded location) */
  key: string
  name: string
  latitude: number
  longitude: number
  sessions: number
  energyKwh: number
  /** Cost per kWh from the amounts actually paid, when at least one was entered */
  paidRate?: number
  /** Cost per kWh from the estimates (rates in the settings) */
  estimatedRate: number
  /** Average power: energy / duration (approximate, statuses are sparse) */
  averagePowerKw?: number
  maxPowerKw: number
}

/**
 * @param session - Charging session
 * @returns The charger key (location rounded to ~100 m), or undefined when the location is unknown
 */
export function getChargerKey(session: ChargingSession): string | undefined {
  if (session.latitude === undefined || session.longitude === undefined) return undefined
  return `${session.latitude.toFixed(3)},${session.longitude.toFixed(3)}`
}

/**
 * Public charger comparison: sessions on a DC fast charger, or with an amount paid, grouped per charger location.
 * @param config - App config (capacity and rates)
 * @param sessions - Charging sessions
 * @returns One entry per charger, most used first
 */
export function getChargerStats(config: Config, sessions: ChargingSession[]): ChargerStats[] {
  const names = readLogFile().chargers || {}
  const byKey: Record<string, ChargingSession[]> = {}
  for (const session of sessions) {
    const key = getChargerKey(session)
    if (!key || session.open || !(session.fast || session.paid !== undefined)) continue
    ;(byKey[key] = byKey[key] || []).push(session)
  }
  return Object.entries(byKey)
    .map(([key, group]) => {
      const energy = group.reduce((total, x) => total + getSessionEnergy(config, x), 0)
      const paidGroup = group.filter((x) => x.paid !== undefined)
      const paidEnergy = paidGroup.reduce((total, x) => total + getSessionEnergy(config, x), 0)
      const paidTotal = paidGroup.reduce((total, x) => total + (x.paid || 0), 0)
      const hours = group.reduce((total, x) => total + getSessionMinutes(x) / 60, 0)
      const estimatedTotal = group
        .filter((x) => x.paid === undefined)
        .reduce((total, x) => total + getSessionCost(config, x), 0)
      const estimatedEnergy = energy - paidEnergy
      const first = group[0] as ChargingSession
      return {
        key,
        name: names[key] || key,
        latitude: first.latitude as number,
        longitude: first.longitude as number,
        sessions: group.length,
        energyKwh: energy,
        paidRate: paidEnergy > 0 ? paidTotal / paidEnergy : undefined,
        estimatedRate:
          estimatedEnergy > 0 ? estimatedTotal / estimatedEnergy : getChargingLogConfig(config).publicDcRate,
        averagePowerKw: hours > 0 ? energy / hours : undefined,
        maxPowerKw: Math.max(...group.map((x) => x.maxPowerKw)),
      }
    })
    .sort((a, b) => b.sessions - a.sessions || b.energyKwh - a.energyKwh)
}

/**
 * Names a charger (from the log screen).
 * @param key - Charger key
 * @param name - Name to show
 */
export function setChargerName(key: string, name: string) {
  const file = readLogFile()
  file.chargers = { ...(file.chargers || {}), [key]: name }
  writeLogFile(file)
}

/**
 * Gives a name to chargers that have none, with the iOS reverse geocoding (place or street name).
 * Never throws - charger keys stay as names when geocoding is not available.
 * @param config - App config
 * @param locale - Locale for the place names
 */
export async function nameUnknownChargers(config: Config, locale?: string) {
  try {
    const file = readLogFile()
    const chargers = file.chargers || {}
    let changed = false
    for (const charger of getChargerStats(config, file.sessions).slice(0, 10)) {
      if (chargers[charger.key]) continue
      const places = await Location.reverseGeocode(charger.latitude, charger.longitude, locale)
      const place = places[0]
      if (!place) continue
      const street = [place.subThoroughfare, place.thoroughfare].filter(Boolean).join(' ')
      chargers[charger.key] = [place.areasOfInterest?.[0] || place.name || street, place.locality]
        .filter(Boolean)
        .join(', ')
      changed = true
    }
    if (changed) writeLogFile({ ...file, chargers })
  } catch (_error) {
    // ignore - names are a convenience
  }
}

/** @returns The month key (YYYY-MM, local time) of a date */
export function getMonthKey(time: number): string {
  const date = new Date(time)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Keeps the first and last odometer seen each month, from any status (charging or not).
 * @param status - Latest car status
 */
function recordMonthlyOdometer(status: Status) {
  const odometer = status.status.odometer
  if (!odometer || odometer <= 0) return
  const file = readLogFile()
  const month = getMonthKey(status.status.lastRemoteStatusCheck || Date.now())
  const months = file.odometer || {}
  const current = months[month]
  if (current && current.last === odometer) return // nothing new - avoid a write
  months[month] = current
    ? { first: Math.min(current.first, odometer), last: Math.max(current.last, odometer) }
    : { first: odometer, last: odometer }
  writeLogFile({ ...file, odometer: months })
}

export interface MonthlyReport {
  /** YYYY-MM */
  month: string
  /** Distance driven (km or mi), undefined when the odometer was not seen enough */
  distance?: number
  energyKwh: number
  cost: number
  sessions: number
  /** Cost of the same distance with a gasoline car (comparison settings) */
  gasCost?: number
  /** gasCost - cost */
  savings?: number
}

/**
 * Monthly reports: distance (odometer), energy charged, charging cost and savings compared with gasoline.
 * The distance of a month runs from its first odometer seen to the first one of the next month (or its last one).
 * @param config - App config (rates and gasoline comparison)
 * @returns One report per month with data, most recent first
 */
export function getMonthlyReports(config: Config): MonthlyReport[] {
  const logConfig = getChargingLogConfig(config)
  const file = readLogFile()
  const odometer = file.odometer || {}
  const months = new Set<string>(Object.keys(odometer))
  file.sessions.forEach((session) => months.add(getMonthKey(session.start)))
  const sorted = Array.from(months).sort()
  return sorted
    .map((month, index) => {
      const sessions = file.sessions.filter((session) => getMonthKey(session.start) === month)
      const energy = sessions.reduce((total, session) => total + getSessionEnergy(config, session), 0)
      const cost = sessions.reduce((total, session) => total + getSessionCost(config, session), 0)
      const reading = odometer[month]
      const next = odometer[sorted[index + 1] || '']
      const distance = reading ? (next ? next.first : reading.last) - reading.first : undefined
      // gasoline comparison: L/100 km and price per litre, or mpg and price per gallon for miles
      const gasCost =
        distance !== undefined && distance > 0
          ? getVehicleDistanceUnit(config) === 'mi'
            ? (distance / logConfig.gasConsumption) * logConfig.gasPrice
            : (distance / 100) * logConfig.gasConsumption * logConfig.gasPrice
          : undefined
      return {
        month,
        distance: distance !== undefined && distance > 0 ? distance : undefined,
        energyKwh: energy,
        cost: cost,
        sessions: sessions.length,
        gasCost: gasCost,
        savings: gasCost !== undefined ? gasCost - cost : undefined,
      }
    })
    .reverse()
}

/**
 * Sends last month's report as a notification on the first status read of a new month (when enabled).
 * @param config - App config
 */
async function sendMonthlyReportIfDue(config: Config) {
  if (!getChargingLogConfig(config).monthlyNotification) return
  const now = new Date()
  const previousMonth = getMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 15).getTime())
  const file = readLogFile()
  if (file.lastReportedMonth === previousMonth) return
  const report = getMonthlyReports(config).find((x) => x.month === previousMonth)
  writeLogFile({ ...file, lastReportedMonth: previousMonth })
  if (!report || (report.sessions === 0 && report.distance === undefined)) return
  const notification = new Notification()
  notification.identifier = `egmp-bluelink-monthly-${previousMonth}`
  notification.title = t('report.notificationTitle', { month: formatMonth(previousMonth) })
  notification.body = describeMonthlyReport(config, report)
  notification.scriptName = Script.name()
  await notification.schedule()
}

/**
 * @param month - YYYY-MM
 * @returns The month name in the current language (ex: "novembre 2026")
 */
export function formatMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(year || 2000, (monthNumber || 1) - 1, 1).toLocaleDateString(getLocale(), {
    month: 'long',
    year: 'numeric',
  })
}

/**
 * One sentence describing a monthly report (also used by Siri).
 * @param config - App config
 * @param report - Monthly report
 * @returns The description
 */
export function describeMonthlyReport(config: Config, report: MonthlyReport): string {
  const logConfig = getChargingLogConfig(config)
  const money = (value: number) =>
    value.toLocaleString(getLocale(), { style: 'currency', currency: logConfig.currency })
  const number = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 0 })
  const parts = []
  if (report.distance !== undefined) parts.push(`${number(report.distance)} ${getVehicleDistanceUnit(config)}`)
  parts.push(
    t(report.sessions === 1 ? 'report.energyOne' : 'report.energy', {
      kwh: number(report.energyKwh),
      sessions: report.sessions,
    }),
  )
  parts.push(t('report.cost', { cost: money(report.cost) }))
  if (report.savings !== undefined) parts.push(t('report.savings', { savings: money(report.savings) }))
  return parts.join(' · ')
}

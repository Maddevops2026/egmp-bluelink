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
}

interface ChargingLogFile {
  version: 1
  sessions: ChargingSession[]
}

function getLogPath(): string {
  const fm = FileManager.local()
  return fm.joinPath(fm.libraryDirectory(), `egmp-bluelink-charging-log-${Script.name().replaceAll(' ', '')}.json`)
}

/** @returns All sessions, oldest first */
export function readChargingSessions(): ChargingSession[] {
  try {
    const fm = FileManager.local()
    const path = getLogPath()
    if (!fm.fileExists(path)) return []
    return (JSON.parse(fm.readString(path)) as ChargingLogFile).sessions || []
  } catch (_error) {
    return []
  }
}

function writeChargingSessions(sessions: ChargingSession[]) {
  const file: ChargingLogFile = { version: 1, sessions: sessions.slice(-MAX_SESSIONS) }
  FileManager.local().writeString(getLogPath(), JSON.stringify(file))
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

/**
 * Eco-driving coach, from the owner's own data.
 *
 * The Bluelink trip history is not mapped in this app (no tested API call for it), so the coach uses the consumption
 * measured between two charges (charging log: energy used / distance driven, with the outdoor temperature) and
 * compares the latest trips with the owner's average at a similar temperature, then gives concrete tips for the
 * conditions (cold, high consumption, warnings).
 */

import { Config, getChargingLogConfig, getWinterConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t, TranslationKey, getLocale } from './i18n'
import { readChargingSessions, ChargingSession } from './chargingLog'
import { getVehicleDistanceUnit } from './format'

// Consumption is only measured over this distance at least (short trips are too imprecise)
const MIN_TRIP_DISTANCE = 10
// Two trips are "at a similar temperature" within this range (Celsius)
const SIMILAR_TEMPERATURE = 5
// Latest trip consumption this much above the usual one is "high"
const HIGH_RATIO = 1.15

export interface TripConsumption {
  date: number
  distance: number
  /** kWh per 100 km (or mi) */
  consumption: number
  tempC?: number
}

/**
 * Consumption of each driving period between two charges.
 * @param config - App config (battery capacity)
 * @param sessions - Charging sessions, oldest first
 * @returns One entry per period long enough, oldest first
 */
export function getTripConsumptions(config: Config, sessions: ChargingSession[]): TripConsumption[] {
  const capacity = getChargingLogConfig(config).batteryCapacityKwh
  const closed = sessions.filter((x) => !x.open)
  const trips: TripConsumption[] = []
  closed.forEach((session, index) => {
    const previous = closed[index - 1]
    if (!previous || previous.odometerEnd === undefined || session.odometerStart === undefined) return
    const distance = session.odometerStart - previous.odometerEnd
    const energy = ((previous.endSoc - session.startSoc) / 100) * capacity
    if (distance < MIN_TRIP_DISTANCE || energy <= 0) return
    trips.push({ date: session.start, distance, consumption: (energy / distance) * 100, tempC: session.tempC })
  })
  return trips
}

/** @returns A signed whole percentage (ex: "+18", "-5") */
function signedPercent(value: number): string {
  const rounded = Math.round(value)
  return rounded > 0 ? `+${rounded}` : String(rounded)
}

/**
 * Coaching sentences: latest consumption vs the usual one at a similar temperature, then tips.
 * @param config - App config
 * @param status - Car status (warnings, outdoor temperature from the latest trip)
 * @returns The sentences, most important first
 */
export function getEcoTips(config: Config, status?: Status): string[] {
  const trips = getTripConsumptions(config, readChargingSessions())
  const per = getVehicleDistanceUnit(config) === 'mi' ? 'kWh/100 mi' : 'kWh/100 km'
  const number = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 1 })
  const lines: string[] = []
  const latest = trips[trips.length - 1]
  if (!latest) return [t('eco.noData')]

  const similar = trips
    .slice(0, -1)
    .filter(
      (x) =>
        latest.tempC === undefined || x.tempC === undefined || Math.abs(x.tempC - latest.tempC) <= SIMILAR_TEMPERATURE,
    )
  const usual =
    similar.length >= 3 ? similar.reduce((total, x) => total + x.consumption, 0) / similar.length : undefined
  lines.push(
    usual === undefined
      ? t('eco.latest', { consumption: `${number(latest.consumption)} ${per}`, distance: Math.round(latest.distance) })
      : t('eco.compare', {
          consumption: `${number(latest.consumption)} ${per}`,
          usual: `${number(usual)} ${per}`,
          diff: signedPercent(((latest.consumption - usual) / usual) * 100),
        }),
  )

  const tips: TranslationKey[] = []
  const cold = latest.tempC !== undefined && latest.tempC <= getWinterConfig(config).coldThresholdC
  const high = usual !== undefined && latest.consumption > usual * HIGH_RATIO
  if (cold) tips.push('eco.tip.preconditionPlugged', 'eco.tip.seatHeating')
  if (high) tips.push('eco.tip.speed', 'eco.tip.smooth')
  if (status?.status.warnings?.tirePressure) tips.push('eco.tip.tires')
  if (!cold && !high) tips.push('eco.tip.regen')
  return lines.concat(tips.map((key) => t(key)))
}

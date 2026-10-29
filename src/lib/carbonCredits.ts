/**
 * Home charging profitability: carbon credits and net cost per charge.
 *
 * In Québec, home charging on an eligible connected charger generates carbon credits under the federal Clean Fuel
 * Regulations, paid back to owners by programs such as Roulez Électrique, TechnoVÉ EcoWatt, Grizzl-E, SWTCH,
 * ChargeLab or Pion Power (Québec government list). The kWh are measured by the charger, not the car.
 * Checked in October 2026: Roulez Électrique pays 13 to 18 points per kWh depending on the charger (1 point = 1 ¢),
 * converted once a year (2026 points around September 2027), conversion not guaranteed; the other programs do not
 * publish their rates, so the rate is a setting. The app never claims credits: it estimates, compares and advises.
 */

import { Config, getCarbonConfig, getChargingLogConfig, getSmartChargeConfig } from 'config'
import { ChargingSession, getSessionEnergy, getSessionCost, getChargerStats, getMonthKey } from './chargingLog'
import { distanceInMetres } from './location'

// Energy drawn by an AC charger vs stored in the battery (charging losses), when the charger kWh are unknown
export const AC_CHARGING_EFFICIENCY = 0.9
// A session counts as at home within this distance of the saved home position
const HOME_RADIUS = 300 // metres
const YEAR = 365.25 * 24 * 60 * 60 * 1000

/** Program presets: rate in $ per kWh when it is published (users can always type their own) */
export const CREDIT_PROGRAMS: { id: string; name: string; rate?: number }[] = [
  { id: 'roulez', name: 'Roulez Électrique', rate: 0.13 },
  { id: 'technove', name: 'TechnoVÉ EcoWatt' },
  { id: 'grizzle', name: 'Grizzl-E' },
  { id: 'swtch', name: 'SWTCH' },
  { id: 'chargelab', name: 'ChargeLab' },
  { id: 'pion', name: 'Pion Power' },
  { id: 'other', name: 'Other' },
]

/**
 * Home sessions are the ones earning credits: AC charging at the saved home position (or any AC session without an
 * amount paid when no home position is saved).
 * @param config - App config (home position)
 * @param session - Charging session
 * @returns True for a home charging session
 */
export function isHomeSession(config: Config, session: ChargingSession): boolean {
  if (session.fast || session.paid !== undefined) return false
  const home = getSmartChargeConfig(config).home
  if (!home || session.latitude === undefined || session.longitude === undefined) return !home
  return distanceInMetres(home, { latitude: session.latitude, longitude: session.longitude }) <= HOME_RADIUS
}

/**
 * Energy measured by the charger: the value entered / imported (see the session cross-check), else an estimate from
 * the energy stored in the battery and the charging losses.
 * @param config - App config
 * @param session - Charging session
 * @returns kWh drawn from the home meter
 */
export function getChargerEnergy(config: Config, session: ChargingSession): number {
  return session.chargerKwh !== undefined
    ? session.chargerKwh
    : getSessionEnergy(config, session) / AC_CHARGING_EFFICIENCY
}

/**
 * @param config - App config (credit rate)
 * @param session - Charging session
 * @returns Estimated carbon credit for the session ($), 0 for public charging
 */
export function getSessionCredit(config: Config, session: ChargingSession): number {
  if (!getCarbonConfig(config).enabled || !isHomeSession(config, session)) return 0
  return getChargerEnergy(config, session) * getCarbonConfig(config).creditRatePerKwh
}

/**
 * @param config - App config
 * @param session - Charging session
 * @returns Electricity cost (home: charger kWh x home rate, public: paid or estimated) minus the estimated credit
 */
export function getSessionNetCost(config: Config, session: ChargingSession): number {
  if (isHomeSession(config, session) && session.paid === undefined) {
    return getChargerEnergy(config, session) * getChargingLogConfig(config).homeRate - getSessionCredit(config, session)
  }
  return getSessionCost(config, session)
}

export interface ProfitSummary {
  /** Home kWh (charger) over the last 12 months */
  homeKwh: number
  /** Public kWh (battery) over the last 12 months */
  publicKwh: number
  /** Credits earned since January 1 (estimate) */
  creditsThisYear: number
  /** Credits expected for the whole calendar year, projected from the pace so far */
  creditsYearForecast: number
  /** Net home cost per kWh: home rate - credit rate */
  homeNetRate: number
  /** Average public cost per kWh (paid amounts when entered, else the public rate) */
  publicRate: number
}

/**
 * Profitability summary over the log.
 * @param config - App config
 * @param sessions - Charging sessions
 * @returns The summary
 */
export function getProfitSummary(config: Config, sessions: ChargingSession[]): ProfitSummary {
  const now = Date.now()
  const lastYear = sessions.filter((x) => !x.open && x.start > now - YEAR)
  const home = lastYear.filter((x) => isHomeSession(config, x))
  const publicSessions = lastYear.filter((x) => !isHomeSession(config, x))
  const yearStart = new Date(new Date(now).getFullYear(), 0, 1).getTime()
  const thisYear = sessions.filter((x) => !x.open && x.start >= yearStart)
  const creditsThisYear = thisYear.reduce((total, x) => total + getSessionCredit(config, x), 0)
  const elapsed = Math.max(now - yearStart, 30 * 24 * 60 * 60 * 1000) // at least a month to project
  const publicKwh = publicSessions.reduce((total, x) => total + getSessionEnergy(config, x), 0)
  const publicCost = publicSessions.reduce((total, x) => total + getSessionCost(config, x), 0)
  const logConfig = getChargingLogConfig(config)
  return {
    homeKwh: home.reduce((total, x) => total + getChargerEnergy(config, x), 0),
    publicKwh,
    creditsThisYear,
    creditsYearForecast: (creditsThisYear / elapsed) * YEAR,
    homeNetRate: logConfig.homeRate - (getCarbonConfig(config).enabled ? getCarbonConfig(config).creditRatePerKwh : 0),
    publicRate: publicKwh > 0 ? publicCost / publicKwh : logConfig.publicDcRate,
  }
}

/**
 * Credits of a month (for the monthly reports).
 * @param config - App config
 * @param sessions - Charging sessions
 * @param month - YYYY-MM
 * @returns Estimated credits ($)
 */
export function getMonthCredits(config: Config, sessions: ChargingSession[], month: string): number {
  return sessions
    .filter((x) => !x.open && getMonthKey(x.start) === month)
    .reduce((total, x) => total + getSessionCredit(config, x), 0)
}

/**
 * Cheapest public chargers used (for the recommendation).
 * @param config - App config
 * @param sessions - Charging sessions
 * @returns Up to 3 chargers with their cost per kWh, cheapest first
 */
export function getCheapestPublicChargers(config: Config, sessions: ChargingSession[]) {
  return getChargerStats(config, sessions)
    .map((x) => ({ name: x.name, rate: x.paidRate !== undefined ? x.paidRate : x.estimatedRate }))
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 3)
}

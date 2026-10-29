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
import { t, getLocale } from './i18n'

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

/** @returns A rate per kWh in the current locale (ex: "0,15") */
function formatRate(rate: number): string {
  return rate.toLocaleString(getLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 3 })
}

export interface ProgramRate {
  name: string
  /** $ per kWh, undefined when unknown */
  rate?: number
  /** Current promotion (ex: "bonus 20 % until December 31") */
  promo?: string
  /** Works with the user's home charger */
  compatible: boolean
  /** Where the rate comes from */
  source: 'preset' | 'user' | 'remote'
}

const RATES_CACHE_TTL = 7 * 24 * 60 * 60 * 1000 // 1 week
const ALERTS_TO_KEEP = 30

function getKey(name: string): string {
  return `egmp-bluelink-credits-${name}-${Script.name().replaceAll(' ', '')}`
}

function readJson<T>(key: string, fallback: T): T {
  try {
    return Keychain.contains(key) ? (JSON.parse(Keychain.get(key)) as T) : fallback
  } catch (_error) {
    return fallback
  }
}

/**
 * Downloads the optional rates source (JSON list of { program, rate, promo }), at most once a week. Never throws.
 * @param config - App config (rates source URL)
 * @returns The remote rates by program name, possibly cached or empty
 */
export async function getRemoteProgramRates(
  config: Config,
): Promise<Record<string, { rate?: number; promo?: string }>> {
  const url = getCarbonConfig(config).ratesUrl
  const cache = readJson<{ fetchedAt: number; url: string; rates: Record<string, { rate?: number; promo?: string }> }>(
    getKey('remote'),
    { fetchedAt: 0, url: '', rates: {} },
  )
  if (!url) return {}
  if (cache.url === url && cache.fetchedAt + RATES_CACHE_TTL > Date.now()) return cache.rates
  try {
    const request = new Request(url)
    request.timeoutInterval = 10
    const list = (await request.loadJSON()) as { program: string; rate?: number; promo?: string }[]
    const rates: Record<string, { rate?: number; promo?: string }> = {}
    for (const item of Array.isArray(list) ? list : []) {
      if (item && typeof item.program === 'string') {
        rates[item.program] = {
          rate: typeof item.rate === 'number' ? item.rate : undefined,
          promo: typeof item.promo === 'string' ? item.promo : undefined,
        }
      }
    }
    Keychain.set(getKey('remote'), JSON.stringify({ fetchedAt: Date.now(), url, rates }))
    return rates
  } catch (_error) {
    return cache.url === url ? cache.rates : {}
  }
}

/**
 * Rates of every program: presets, then the optional remote source, then what the user entered (user wins).
 * @param config - App config
 * @returns One entry per program, best rate first (unknown rates last)
 */
export async function getProgramRates(config: Config): Promise<ProgramRate[]> {
  const carbon = getCarbonConfig(config)
  const remote = await getRemoteProgramRates(config)
  return CREDIT_PROGRAMS.filter((x) => x.id !== 'other')
    .map((preset) => {
      const user = carbon.programRates[preset.name]
      const fromRemote = remote[preset.name]
      const rate = user?.rate ?? fromRemote?.rate ?? preset.rate
      const source: ProgramRate['source'] =
        user?.rate !== undefined ? 'user' : fromRemote?.rate !== undefined ? 'remote' : 'preset'
      return {
        name: preset.name,
        rate,
        promo: user?.promo || fromRemote?.promo,
        // the current program is compatible by definition, others when the user said so
        compatible: preset.name === carbon.program || Boolean(user?.compatible),
        source,
      }
    })
    .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1))
}

/**
 * Saves what the user knows about a program.
 * @param config - App config (saved by the caller)
 * @param name - Program name
 * @param value - Rate, promotion and compatibility
 * @returns The updated config
 */
export function setProgramRate(
  config: Config,
  name: string,
  value: { rate?: number; promo?: string; compatible?: boolean },
): Config {
  const carbon = getCarbonConfig(config)
  config.carbonConfig = {
    ...carbon,
    programRates: { ...carbon.programRates, [name]: { ...(carbon.programRates[name] || {}), ...value } },
  }
  return config
}

/**
 * Alerts once when a compatible program pays more than the current one, or announces a promotion. Never throws.
 * @param config - App config
 */
export async function checkBetterProgram(config: Config) {
  try {
    const carbon = getCarbonConfig(config)
    if (!carbon.enabled) return
    const rates = await getProgramRates(config)
    const alerted = readJson<string[]>(getKey('alerts'), [])
    for (const program of rates.filter((x) => x.compatible && x.name !== carbon.program)) {
      const better = program.rate !== undefined && program.rate > carbon.creditRatePerKwh + 0.005
      const id = `${program.name}|${program.rate}|${program.promo || ''}`
      if ((!better && !program.promo) || alerted.includes(id)) continue
      const notification = new Notification()
      notification.identifier = `egmp-bluelink-credits-${program.name}`
      notification.title = t('credits.betterTitle')
      notification.body = better
        ? t('credits.better', {
            program: program.name,
            rate: formatRate(program.rate as number),
            current: formatRate(carbon.creditRatePerKwh),
          })
        : t('credits.promo', { program: program.name, promo: program.promo as string })
      notification.scriptName = Script.name()
      await notification.schedule()
      alerted.push(id)
    }
    Keychain.set(getKey('alerts'), JSON.stringify(alerted.slice(-ALERTS_TO_KEEP)))
  } catch (_error) {
    // best effort
  }
}

export interface GainForecast {
  /** Days of history used (at least 30) */
  days: number
  /** Home kWh per year (charger), projected */
  homeKwhPerYear: number
  /** Credits per year, projected */
  creditsPerYear: number
  /** Public kWh per year (battery), projected */
  publicKwhPerYear: number
  /** Extra yearly gain if this share of public charging moved home: credits + cheaper electricity */
  shifts: { share: number; extraCredits: number; extraSavings: number }[]
}

/**
 * Yearly gain forecast from the charging habits, and the extra gain of charging more at home.
 * @param config - App config (rates, credit rate)
 * @param sessions - Charging sessions
 * @returns The forecast, or undefined without any closed session
 */
export function getGainForecast(config: Config, sessions: ChargingSession[]): GainForecast | undefined {
  const closed = sessions.filter((x) => !x.open)
  const first = closed[0]
  if (!first) return undefined
  const days = Math.max((Date.now() - first.start) / (24 * 60 * 60 * 1000), 30)
  const perYear = 365.25 / days
  const homeKwh = closed
    .filter((x) => isHomeSession(config, x))
    .reduce((total, x) => total + getChargerEnergy(config, x), 0)
  const publicSessions = closed.filter((x) => !isHomeSession(config, x))
  const publicKwh = publicSessions.reduce((total, x) => total + getSessionEnergy(config, x), 0)
  const publicCost = publicSessions.reduce((total, x) => total + getSessionCost(config, x), 0)
  const publicRate = publicKwh > 0 ? publicCost / publicKwh : getChargingLogConfig(config).publicDcRate
  const creditRate = getCarbonConfig(config).creditRatePerKwh
  const homeRate = getChargingLogConfig(config).homeRate
  return {
    days,
    homeKwhPerYear: homeKwh * perYear,
    creditsPerYear: homeKwh * perYear * creditRate,
    publicKwhPerYear: publicKwh * perYear,
    shifts: [0.25, 0.5, 1].map((share) => {
      // the battery energy moved home is drawn from the home meter with the charging losses
      const movedBattery = publicKwh * perYear * share
      const movedCharger = movedBattery / AC_CHARGING_EFFICIENCY
      return {
        share,
        extraCredits: movedCharger * creditRate,
        extraSavings: movedBattery * publicRate - movedCharger * homeRate,
      }
    }),
  }
}

export interface ChargerRoi {
  /** Purchase + installation - subsidy */
  netCost: number
  /** Credits earned since the installation */
  credits: number
  /** Saved vs public charging since the installation: public cost of the same energy - home electricity */
  savings: number
  /** Months since the installation (at least 1) */
  months: number
  /** Estimated date the charger is paid back, undefined when there is no gain yet */
  paybackDate?: Date
  paidBack: boolean
}

/**
 * Return on investment of the home charger.
 * @param config - App config (costs, subsidy, installation date, rates)
 * @param sessions - Charging sessions
 * @returns The ROI, or undefined when no cost or installation date is set
 */
export function getChargerRoi(config: Config, sessions: ChargingSession[]): ChargerRoi | undefined {
  const carbon = getCarbonConfig(config)
  const installed = carbon.installDate ? new Date(`${carbon.installDate}T00:00:00`).getTime() : NaN
  const netCost = (carbon.purchaseCost || 0) + (carbon.installCost || 0) - (carbon.subsidy || 0)
  if (isNaN(installed) || netCost <= 0) return undefined
  const home = sessions.filter((x) => !x.open && x.start >= installed && isHomeSession(config, x))
  const logConfig = getChargingLogConfig(config)
  const publicRate = getProfitSummary(config, sessions).publicRate || logConfig.publicDcRate
  const credits = home.reduce((total, x) => total + getSessionCredit(config, x), 0)
  const savings = home.reduce(
    (total, x) => total + getSessionEnergy(config, x) * publicRate - getChargerEnergy(config, x) * logConfig.homeRate,
    0,
  )
  const months = Math.max((Date.now() - installed) / (30.44 * 24 * 60 * 60 * 1000), 1)
  const gained = credits + savings
  const perMonth = gained / months
  const remaining = netCost - gained
  return {
    netCost,
    credits,
    savings,
    months,
    paidBack: remaining <= 0,
    paybackDate:
      remaining <= 0
        ? new Date()
        : perMonth > 0
          ? new Date(Date.now() + (remaining / perMonth) * 30.44 * 24 * 60 * 60 * 1000)
          : undefined,
  }
}

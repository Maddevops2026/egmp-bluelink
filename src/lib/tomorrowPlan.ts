/**
 * Tomorrow plan: reads the calendar events of the next day with trips, estimates the energy the day needs (home ->
 * event 1 -> ... -> event N -> home) and recommends a charge target - by an evening notification, Siri and the app.
 *
 * This first version only informs ('notify') or proposes the target in the app ('suggest'): it never changes the car
 * by itself. Event titles and locations are never written to the logs.
 *
 * Scriptable cannot schedule itself, so the evening check runs when something wakes the script up: a Shortcuts
 * automation in the evening, a widget refresh, or Siri ("plan de demain", "tomorrow plan").
 */

import {
  Config,
  getChargingLogConfig,
  getPreconditionConfig,
  getSmartChargeConfig,
  getTomorrowPlanConfig,
} from '../config'
import type { Status } from './bluelink-regions/base'
import { readChargingSessions } from './chargingLog'
import { getTripConsumptions } from './ecoCoach'
import { getVehicleDistanceUnit } from './format'
import { createEnergyPlan } from './energyPlan'
import { getLocale, t } from './i18n'
import { isFreshStatus } from './practicalEstimates'
import { computeChargePlan } from './smartCharge'
import { geocodeDestination, getRoutes } from './tripPlanner'
import {
  buildLegs,
  consumptionForTemperature,
  fallbackConsumption,
  normalizeEventLocation,
  requiredTarget,
  straightLineKm,
  type LatLon,
  type TargetResult,
} from './tomorrowPlanCalculations'
import { formatTemperature, getTemperatureAt, getWeather } from './weather'

export interface TomorrowResult {
  /** Sentences describing the plan, in the current language */
  message: string
  target?: number
  verdict?: TargetResult['verdict']
  /** Start of the first event of the day */
  departure?: number
  /** Usual AC charge limit of the car, when known */
  usualLimit?: number
}

export interface DayEvent {
  title: string
  start: number
  /** Normalized location (one line) */
  location: string
}

export interface DayPlanData {
  /** Events whose location was found, in time order */
  events: DayEvent[]
  /** Locations that could not be found */
  unrecognized: string[]
  /** Distance of each leg (km) */
  legsKm: number[]
  totalKm: number
  /** True when at least one leg is a straight line distance (no road route) */
  usedFallback: boolean
  firstDeparture?: number
}

// Events are looked for up to this far ahead
const LOOKAHEAD = 36 * 60 * 60 * 1000
// Road distance estimate from a straight line, when no route can be computed
const STRAIGHT_LINE_FACTOR = 1.3
const KM_PER_MILE = 1.609344
const GEOCACHE_KEY = 'egmp-bluelink-tomorrow-geocache'
const GEOCACHE_TTL = 90 * 86400000
const GEOCACHE_MAX_ENTRIES = 50

type GeoCache = Record<string, { latitude: number; longitude: number; savedAt: number }>

function readGeoCache(): GeoCache {
  try {
    if (!Keychain.contains(GEOCACHE_KEY)) return {}
    const cache = JSON.parse(Keychain.get(GEOCACHE_KEY))
    return cache && typeof cache === 'object' ? (cache as GeoCache) : {}
  } catch (_error) {
    return {}
  }
}

/** @returns The calendar day of a time, in local time (ex: "2026-12-17") */
function localDayKey(time: number): string {
  const date = new Date(time)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

/**
 * Timed events with a location of the next day that has some (within 36 hours), in the preconditioning calendars.
 * @param config - App config (calendars of the preconditioning settings)
 * @param now - Current time
 * @returns The events in time order - empty when the calendar cannot be read
 */
export async function getDayEvents(config: Config, now: number): Promise<DayEvent[]> {
  try {
    const selected = getPreconditionConfig(config).calendars
    const allCalendars = await Calendar.forEvents()
    const calendars =
      selected.length > 0 ? allCalendars.filter((calendar) => selected.includes(calendar.title)) : allCalendars
    if (calendars.length === 0) return []
    const events = (await CalendarEvent.between(new Date(now), new Date(now + LOOKAHEAD), calendars))
      .filter((event) => !event.isAllDay && event.startDate.getTime() > now)
      .map((event) => ({
        title: event.title || '',
        start: event.startDate.getTime(),
        location: normalizeEventLocation(event.location) || '',
      }))
      .filter((event) => event.location.length > 0)
      .sort((a, b) => a.start - b.start)
    const first = events[0]
    if (!first) return []
    const day = localDayKey(first.start)
    return events.filter((event) => localDayKey(event.start) === day)
  } catch (_error) {
    return [] // calendar access not granted
  }
}

/**
 * Geocodes a location, with a local cache (90 days, 50 places) to keep the use of the free services light.
 * @param location - Normalized location
 * @param now - Current time
 * @returns The position, or undefined when the place is not found
 */
export async function geocodeCached(location: string, now: number): Promise<LatLon | undefined> {
  const key = location.toLowerCase()
  const cache = readGeoCache()
  const cached = cache[key]
  if (cached && now - cached.savedAt <= GEOCACHE_TTL) return { latitude: cached.latitude, longitude: cached.longitude }
  const place = await geocodeDestination(location)
  if (!place || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return undefined
  cache[key] = { latitude: place.latitude, longitude: place.longitude, savedAt: now }
  const keys = Object.keys(cache).sort((a, b) => cache[a]!.savedAt - cache[b]!.savedAt)
  keys.slice(0, Math.max(0, keys.length - GEOCACHE_MAX_ENTRIES)).forEach((old) => delete cache[old])
  try {
    Keychain.set(GEOCACHE_KEY, JSON.stringify(cache))
  } catch (_error) {
    // the cache is only an optimisation
  }
  return { latitude: place.latitude, longitude: place.longitude }
}

/**
 * Events, legs and distances of the next day with trips.
 * @param config - App config
 * @param origin - Home (or the car position)
 * @param now - Current time
 * @returns The data of the day (no events: empty legs)
 */
export async function collectDayPlanData(config: Config, origin: LatLon, now: number): Promise<DayPlanData> {
  const dayEvents = await getDayEvents(config, now)
  const events: DayEvent[] = []
  const stops: LatLon[] = []
  const unrecognized: string[] = []
  // one at a time: Nominatim usage policy
  for (const event of dayEvents) {
    const position = await geocodeCached(event.location, now)
    if (position) {
      events.push(event)
      stops.push(position)
    } else if (!unrecognized.includes(event.location)) {
      unrecognized.push(event.location)
    }
  }
  const legsKm: number[] = []
  let usedFallback = false
  for (const leg of buildLegs(origin, stops)) {
    let km: number | undefined
    try {
      km = (await getRoutes(leg.from, leg.to, false))[0]?.distanceKm
    } catch (_error) {
      km = undefined
    }
    if (km === undefined || !Number.isFinite(km)) {
      const straight = straightLineKm(leg.from, leg.to)
      // two events at the same place: 0 km, no route needed
      if (straight > 0.05) usedFallback = true
      km = straight * STRAIGHT_LINE_FACTOR
    }
    legsKm.push(km)
  }
  return {
    events,
    unrecognized,
    legsKm,
    totalKm: legsKm.reduce((sum, km) => sum + km, 0),
    usedFallback,
    firstDeparture: events[0]?.start,
  }
}

function getSentKey(): string {
  return `egmp-bluelink-tomorrow-sent-${Script.name().replaceAll(' ', '')}`
}

function formatTime(time: number): string {
  return new Date(time).toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' })
}

function formatDay(time: number): string {
  const text = new Date(time).toLocaleDateString(getLocale(), { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** @returns The origin of the day: home when it is set, else the car position */
function getOrigin(config: Config, status: Status): LatLon | undefined {
  const home = getSmartChargeConfig(config).home
  if (home && Number.isFinite(home.latitude) && Number.isFinite(home.longitude)) return home
  const location = status.status.location
  const latitude = Number(location?.latitude)
  const longitude = Number(location?.longitude)
  return location && Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : undefined
}

/**
 * Plan of the next day with trips: distance, temperature, charge target and verdict.
 * The consumption is the highest one measured at a similar temperature (charging log); without enough history, the
 * consumption implied by the car estimate (fresh status only), with a cold factor.
 * @param config - App config
 * @param status - Car status (charge limit, state of charge, location)
 * @param now - Current time
 * @returns The plan - without target when it cannot be estimated
 */
export async function computeTomorrowPlan(config: Config, status: Status, now: number): Promise<TomorrowResult> {
  const settings = getTomorrowPlanConfig(config)
  const origin = getOrigin(config, status)
  if (!origin) return { message: [t('tomorrow.noOrigin'), t('tomorrow.disclaimer')].join('\n\n') }

  const data = await collectDayPlanData(config, origin, now)
  const extra: string[] = []
  if (data.unrecognized.length > 0) extra.push(t('tomorrow.unrecognized', { places: data.unrecognized.join(' ; ') }))
  if (data.events.length === 0 || data.firstDeparture === undefined) {
    return { message: [t('tomorrow.noTrips'), ...extra].join('\n\n') }
  }
  if (data.usedFallback) extra.push(t('tomorrow.fallback'))

  const departure = data.firstDeparture
  const unit = getVehicleDistanceUnit(config)
  const distance = unit === 'mi' ? data.totalKm / KM_PER_MILE : data.totalKm
  const weather = await getWeather(status.status.location)
  const tempC = weather ? getTemperatureAt(weather, departure) : undefined
  const temperatureKnown = tempC !== undefined && Number.isFinite(tempC)
  const capacity = getChargingLogConfig(config).batteryCapacityKwh
  const state = status.status

  let consumption = temperatureKnown
    ? consumptionForTemperature(getTripConsumptions(config, readChargingSessions()), tempC, now)
    : undefined
  const usedConsumptionFallback = consumption === undefined
  if (consumption === undefined && isFreshStatus(state.lastRemoteStatusCheck, now)) {
    // unknown temperature: assume it is cold (pessimistic)
    consumption = fallbackConsumption(capacity, state.soc, state.range, temperatureKnown ? tempC : -1)
  }
  const usualLimit = state.chargeLimit?.acPercent
  const limitKnown = usualLimit !== undefined && Number.isFinite(usualLimit) && usualLimit > 0
  const result =
    consumption === undefined
      ? undefined
      : requiredTarget({
          distance,
          consumption,
          capacityKwh: capacity,
          reservePercent: settings.reservePercent,
          usualLimit: limitKnown ? usualLimit : 100,
        })

  const summaryParams = {
    day: formatDay(departure),
    count: data.events.length,
    distance: Math.round(distance),
    unit,
    temperature: temperatureKnown ? formatTemperature(tempC, config.tempType) : '?',
  }
  const lines: string[] = []
  if (!result) {
    lines.push(t('tomorrow.summaryNoTarget', summaryParams), t('tomorrow.unknown'))
  } else {
    lines.push(t('tomorrow.summary', { ...summaryParams, target: result.target }))
    const guardian = createEnergyPlan({
      now,
      observedAt: state.lastRemoteStatusCheck,
      departure,
      socPercent: state.soc,
      targetPercent: result.target,
      capacityKwh: capacity,
      chargerKw: getSmartChargeConfig(config).homeChargerKw,
      isPluggedIn: state.isPluggedIn,
      needsFastCharge: result.verdict === 'needsFastCharge',
      usedRouteFallback: data.usedFallback,
      usedConsumptionFallback,
    })
    if (guardian)
      lines.push(
        t(`tomorrow.guardian.${guardian.action}`, {
          target: guardian.targetPercent,
          energy: guardian.energyNeededKwh.toFixed(1),
          minutes: guardian.chargeMinutes,
          confidence: t(`tomorrow.guardian.confidence.${guardian.confidence}`),
        }),
      )
    if (result.verdict === 'needsFastCharge') lines.push(t('tomorrow.needsFastCharge'))
    else if (limitKnown && result.verdict === 'raise')
      lines.push(t('tomorrow.raise', { limit: usualLimit, target: result.target }))
    else if (limitKnown) lines.push(t('tomorrow.alreadyOk', { limit: usualLimit }))
    if (result.verdict !== 'needsFastCharge' && isFreshStatus(state.lastRemoteStatusCheck, now)) {
      try {
        const plan = await computeChargePlan(config, status, result.target)
        if (plan)
          lines.push(
            t('tomorrow.finish', {
              power: getSmartChargeConfig(config).homeChargerKw,
              target: result.target,
              time: formatTime(plan.finish.getTime()),
            }),
          )
      } catch (_error) {
        // the finish time is only a hint
      }
    }
  }
  lines.push(...extra, t('tomorrow.disclaimer'))
  return {
    message: lines.join('\n\n'),
    target: result?.target,
    verdict: result?.verdict,
    departure,
    usualLimit: limitKnown ? usualLimit : undefined,
  }
}

/**
 * Evening check: sends the plan of the next day as a notification, once a day, from the summary hour.
 * @param config - App config
 * @param status - Car status
 * @param explicit - True when the user asks (Siri / app): always computes the plan, sends no notification
 * @returns The plan message, or an empty string when nothing was done
 */
export async function runTomorrowPlanCheck(config: Config, status: Status, explicit: boolean): Promise<string> {
  const now = Date.now()
  if (explicit) return (await computeTomorrowPlan(config, status, now)).message
  const settings = getTomorrowPlanConfig(config)
  if (!settings.enabled || new Date(now).getHours() < settings.summaryHour) return ''
  const key = getSentKey()
  const today = localDayKey(now)
  if (Keychain.contains(key) && Keychain.get(key) === today) return ''
  const result = await computeTomorrowPlan(config, status, now)
  // marked first: a notification that fails is not retried on every widget refresh
  Keychain.set(key, today)
  if (result.departure === undefined) return '' // no trip tomorrow: no notification
  const notification = new Notification()
  notification.title = t('tomorrow.title')
  notification.body = result.message
  notification.threadIdentifier = 'egmp-bluelink-tomorrow-plan'
  notification.scriptName = Script.name() // tapping the notification opens the app
  await notification.schedule()
  return result.message
}

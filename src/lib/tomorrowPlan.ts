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

import { Config, getPreconditionConfig } from '../config'
import { geocodeDestination, getRoutes } from './tripPlanner'
import { buildLegs, normalizeEventLocation, straightLineKm, type LatLon } from './tomorrowPlanCalculations'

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

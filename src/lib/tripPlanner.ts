/**
 * Trip planning with charging stops on the Circuit électrique fast chargers.
 *
 * - destination: Open-Meteo geocoding (cities, no key), else OpenStreetMap Nominatim (addresses)
 * - route: the public OSRM server (OpenStreetMap road routing, no key)
 * - usable range: the Bluelink range estimate minus a reserve (15 %, 25 % when it is cold), so you arrive with margin
 * - stops: when the range is not enough, the most powerful fast charger near the route before the range runs out,
 *   assuming a charge to 80 % (the usual DC limit), repeated until the destination is reachable
 * All of this is an estimate: the car's own navigation (which also preconditions the battery) stays the reference.
 */

import { Config, getWinterConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t, getLocale, getLanguage } from './i18n'
import { getFastChargers, FastChargerSite } from './chargers'
import { distanceInMetres, getPhonePosition } from './location'
import { getWeather } from './weather'
import { getVehicleDistanceUnit } from './format'

const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving'
const OPEN_METEO_GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const REQUEST_TIMEOUT_SECONDS = 10
// Chargers farther than this from the route are not suggested
const MAX_DETOUR = 5000 // metres
// Charge level assumed when leaving a fast charger
const STOP_CHARGE_TARGET = 80 // percent
const NORMAL_RESERVE = 0.15
const COLD_RESERVE = 0.25
const MAX_STOPS = 5

export interface Place {
  name: string
  latitude: number
  longitude: number
}

export interface ChargingStop {
  site: FastChargerSite
  /** Distance from the start of the route (km) */
  distanceKm: number
  /** Driving time from the start (minutes, without charging time) */
  minutesFromStart: number
  /** Estimated battery percent on arrival at the charger */
  arrivalSoc: number
}

export interface TripPlan {
  destination: Place
  distanceKm: number
  durationMinutes: number
  stops: ChargingStop[]
  /** Estimated battery percent on arrival at the destination */
  arrivalSoc: number
  /** True when the plan could not reach the destination with the known chargers */
  incomplete: boolean
  coldReserve: boolean
}

/**
 * Finds a destination from what the user typed or said.
 * @param query - City or address (ex: "Québec", "Sherbrooke", "1000 rue Sherbrooke Ouest, Montréal")
 * @returns The place, or undefined when nothing matches
 */
export async function geocodeDestination(query: string): Promise<Place | undefined> {
  try {
    const request = new Request(
      `${OPEN_METEO_GEOCODING_URL}?name=${encodeURIComponent(query)}&count=1&language=${getLanguage()}&format=json`,
    )
    request.timeoutInterval = REQUEST_TIMEOUT_SECONDS
    const city = (await request.loadJSON())?.results?.[0]
    if (city) {
      return {
        name: [city.name, city.admin1].filter(Boolean).join(', '),
        latitude: city.latitude,
        longitude: city.longitude,
      }
    }
  } catch (_error) {
    // fall back to Nominatim below
  }
  try {
    const request = new Request(`${NOMINATIM_URL}?q=${encodeURIComponent(query)}&format=json&limit=1`)
    request.timeoutInterval = REQUEST_TIMEOUT_SECONDS
    // Nominatim usage policy: identify the application, light use only
    request.headers = { 'User-Agent': 'egmp-bluelink-scriptable (personal use)', 'Accept-Language': getLanguage() }
    const place = (await request.loadJSON())?.[0]
    if (place) return { name: place.display_name, latitude: Number(place.lat), longitude: Number(place.lon) }
  } catch (_error) {
    // no result
  }
  return undefined
}

/**
 * @param from - Start position
 * @param to - Destination
 * @returns The road route (distance, duration and points), or undefined when it cannot be computed
 */
async function getRoute(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): Promise<{ distanceKm: number; durationMinutes: number; points: [number, number][] } | undefined> {
  try {
    const request = new Request(
      `${OSRM_URL}/${from.longitude},${from.latitude};${to.longitude},${to.latitude}?overview=full&geometries=geojson`,
    )
    request.timeoutInterval = REQUEST_TIMEOUT_SECONDS
    const route = (await request.loadJSON())?.routes?.[0]
    if (!route) return undefined
    return {
      distanceKm: route.distance / 1000,
      durationMinutes: route.duration / 60,
      points: route.geometry.coordinates as [number, number][], // [longitude, latitude]
    }
  } catch (_error) {
    return undefined
  }
}

/**
 * Plans a trip from the car (or iPhone) position to a destination, with fast charging stops when needed.
 * @param config - App config
 * @param status - Car status (battery, range, location)
 * @param destination - Destination place
 * @returns The plan, or undefined when the route cannot be computed
 */
export async function planTrip(config: Config, status: Status, destination: Place): Promise<TripPlan | undefined> {
  const location = status.status.location
  const carPosition =
    location && !isNaN(Number(location.latitude))
      ? { latitude: Number(location.latitude), longitude: Number(location.longitude) }
      : undefined
  const start = carPosition || (await getPhonePosition())
  if (!start) return undefined
  const route = await getRoute(start, destination)
  if (!route) return undefined

  // distance units: the Bluelink range is in the user unit, the route in km
  const toKm = getVehicleDistanceUnit(config) === 'mi' ? 1.609 : 1
  const soc = Math.max(status.status.soc, 1)
  const rangeAtFullKm = ((status.status.range * toKm) / soc) * 100
  const weather = await getWeather(status.status.location)
  const coldReserve = weather !== undefined && weather.currentC <= getWinterConfig(config).coldThresholdC
  const reserve = coldReserve ? COLD_RESERVE : NORMAL_RESERVE

  // cumulative distance along the route points
  const cumulative: number[] = [0]
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1] as [number, number]
    const b = route.points[i] as [number, number]
    cumulative.push(
      (cumulative[i - 1] as number) +
        distanceInMetres({ latitude: a[1], longitude: a[0] }, { latitude: b[1], longitude: b[0] }) / 1000,
    )
  }
  const routeLength = cumulative[cumulative.length - 1] || route.distanceKm
  const scale = route.distanceKm / Math.max(routeLength, 1) // align point distances with the OSRM distance

  // nearest route position of each charger close to the route
  const sites = await getFastChargers()
  const candidates: { site: FastChargerSite; distanceKm: number }[] = []
  for (const site of sites) {
    let best = Infinity
    let bestIndex = -1
    for (let i = 0; i < route.points.length; i += 2) {
      const point = route.points[i] as [number, number]
      const metres = distanceInMetres({ latitude: point[1], longitude: point[0] }, site)
      if (metres < best) {
        best = metres
        bestIndex = i
      }
    }
    if (best <= MAX_DETOUR && bestIndex >= 0) {
      candidates.push({ site, distanceKm: (cumulative[bestIndex] as number) * scale })
    }
  }

  const stops: ChargingStop[] = []
  let position = 0 // km along the route
  let currentSoc = status.status.soc
  let incomplete = false
  while (stops.length < MAX_STOPS) {
    const usable = rangeAtFullKm * (currentSoc / 100 - reserve)
    if (position + usable >= route.distanceKm) break
    // farthest reachable part of the route: prefer powerful chargers in the last 40 % of the reachable distance
    const reachable = candidates.filter((x) => x.distanceKm > position + 5 && x.distanceKm <= position + usable)
    if (reachable.length === 0) {
      incomplete = true
      break
    }
    const late = reachable.filter((x) => x.distanceKm >= position + usable * 0.6)
    const pool = late.length > 0 ? late : reachable
    const choice = pool.sort((a, b) => b.site.maxPowerKw - a.site.maxPowerKw || b.distanceKm - a.distanceKm)[0] as {
      site: FastChargerSite
      distanceKm: number
    }
    const arrivalSoc = currentSoc - ((choice.distanceKm - position) / rangeAtFullKm) * 100
    stops.push({
      site: choice.site,
      distanceKm: choice.distanceKm,
      minutesFromStart: (choice.distanceKm / route.distanceKm) * route.durationMinutes,
      arrivalSoc: Math.round(arrivalSoc),
    })
    position = choice.distanceKm
    currentSoc = Math.max(STOP_CHARGE_TARGET, arrivalSoc)
  }
  const arrivalSoc = Math.round(currentSoc - ((route.distanceKm - position) / rangeAtFullKm) * 100)
  return {
    destination,
    distanceKm: route.distanceKm,
    durationMinutes: route.durationMinutes,
    stops,
    arrivalSoc,
    incomplete: incomplete || stops.length >= MAX_STOPS,
    coldReserve,
  }
}

/**
 * Apple Plans URL for the trip: directions to the first charging stop, or to the destination when no stop is needed.
 * @param plan - Trip plan
 * @returns The URL to open
 */
export function getMapsUrl(plan: TripPlan): string {
  const target = plan.stops[0] ? plan.stops[0].site : plan.destination
  return `http://maps.apple.com/?daddr=${target.latitude},${target.longitude}&dirflg=d`
}

/**
 * @param minutes - Duration
 * @returns The duration in the current language (ex: "3 h 25")
 */
export function formatDuration(minutes: number): string {
  const rounded = Math.round(minutes)
  const hours = Math.floor(rounded / 60)
  const rest = rounded % 60
  if (hours === 0) return `${rest} min`
  return `${hours} h ${String(rest).padStart(2, '0')}`
}

/** @returns A distance in km formatted for the current locale */
export function formatKm(km: number, distanceUnit: 'km' | 'mi'): string {
  const value = distanceUnit === 'mi' ? km / 1.609 : km
  return `${Math.round(value).toLocaleString(getLocale())} ${distanceUnit}`
}

/**
 * Describes a trip plan in the current language (app alert and Siri response).
 * @param config - App config (distance unit)
 * @param plan - Trip plan
 * @returns The description, one line per piece of information
 */
export function describeTripPlan(config: Config, plan: TripPlan): string {
  const lines = [
    t('trip.summary', {
      destination: plan.destination.name,
      distance: formatKm(plan.distanceKm, config.distanceUnit),
      duration: formatDuration(plan.durationMinutes),
    }),
  ]
  if (plan.stops.length === 0) {
    lines.push(t('trip.noStop', { soc: Math.max(plan.arrivalSoc, 0) }))
  } else {
    lines.push(plan.stops.length === 1 ? t('trip.oneStop') : t('trip.stops', { count: plan.stops.length }))
    for (const stop of plan.stops) {
      lines.push(
        t('trip.stop', {
          name: stop.site.name,
          city: stop.site.city,
          distance: formatKm(stop.distanceKm, config.distanceUnit),
          power: stop.site.maxPowerKw,
          soc: Math.max(stop.arrivalSoc, 0),
          target: STOP_CHARGE_TARGET,
        }),
      )
    }
    lines.push(t('trip.arrival', { soc: Math.max(plan.arrivalSoc, 0) }))
  }
  if (plan.stops.length > 0) lines.push(t('trip.preconditionTip'))
  if (plan.incomplete) lines.push(t('trip.incomplete'))
  if (plan.coldReserve) lines.push(t('trip.cold'))
  lines.push(t('trip.estimate'))
  return lines.join('\n')
}

// Battery preconditioning reminder: before each fast charging stop (longer when it is cold)
const PRECONDITION_LEAD_COLD = 30 // minutes
const PRECONDITION_LEAD = 20 // minutes
// Average share of the peak power actually delivered between the arrival level and 80 %
const AVERAGE_DC_POWER_SHARE = 0.6
const PRECONDITION_ID_PREFIX = 'egmp-bluelink-battery-precondition-'

/**
 * Estimated time spent charging at a stop, from its arrival level to the 80 % target.
 * @param stop - Charging stop
 * @param batteryCapacityKwh - Usable battery capacity
 * @returns Minutes
 */
export function estimateChargingMinutes(stop: ChargingStop, batteryCapacityKwh: number): number {
  const energy = (Math.max(STOP_CHARGE_TARGET - stop.arrivalSoc, 0) / 100) * batteryCapacityKwh
  const power = Math.max(Math.min(stop.site.maxPowerKw, 240) * AVERAGE_DC_POWER_SHARE, 20) // E-GMP peaks ~240 kW
  return (energy / power) * 60
}

/**
 * "Leave now": schedules a reminder before each fast charging stop to precondition the battery (the Bluelink API has
 * no remote command for it - the car does it when its own navigation goes to a charger, or from the EV menu).
 * @param plan - Trip plan
 * @param batteryCapacityKwh - Usable battery capacity (charging time estimate for later stops)
 * @returns Number of reminders scheduled
 */
export async function scheduleBatteryPreconditionReminders(
  plan: TripPlan,
  batteryCapacityKwh: number,
): Promise<number> {
  const lead = plan.coldReserve ? PRECONDITION_LEAD_COLD : PRECONDITION_LEAD
  const pending = await Notification.allPending()
  await Notification.removePending(
    pending.map((x) => x.identifier).filter((id) => id.startsWith(PRECONDITION_ID_PREFIX)),
  )
  let chargingSoFar = 0 // minutes spent charging at the previous stops
  let scheduled = 0
  for (const [index, stop] of plan.stops.entries()) {
    const arrival = Date.now() + (stop.minutesFromStart + chargingSoFar) * 60 * 1000
    const remindAt = new Date(arrival - lead * 60 * 1000)
    chargingSoFar += estimateChargingMinutes(stop, batteryCapacityKwh)
    if (remindAt.getTime() < Date.now() + 60 * 1000) continue
    const notification = new Notification()
    notification.identifier = `${PRECONDITION_ID_PREFIX}${index}`
    notification.threadIdentifier = 'egmp-bluelink-trip'
    notification.title = t('trip.preconditionTitle')
    notification.body = t('trip.preconditionBody', { minutes: lead, name: stop.site.name, city: stop.site.city })
    notification.setTriggerDate(remindAt)
    await notification.schedule()
    scheduled++
  }
  return scheduled
}

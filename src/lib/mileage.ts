/**
 * Business mileage log for taxes: date, destination, purpose and distance of each trip, from the car odometer.
 *
 * The Bluelink trip history is not mapped in this app, so trips are marked at their start and end (Siri / app), and
 * classified by rules: a trip is "business" when an event of the chosen business calendars is ongoing or starts
 * within 2 hours (its title and location then give the purpose and destination), or when the start sentence says so.
 * Trips are stored in a local Scriptable file and exported as CSV.
 */

import { Config, getMileageConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'
import { getVehicleDistanceUnit } from './format'

const BUSINESS_EVENT_WINDOW = 2 * 60 * 60 * 1000 // 2 hours

export type TripCategory = 'business' | 'personal'

export interface MileageTrip {
  /** Start time (epoch milliseconds), also the id */
  start: number
  end?: number
  odometerStart: number
  odometerEnd?: number
  category: TripCategory
  purpose: string
  destination: string
}

function getPath(): string {
  const fm = FileManager.local()
  return fm.joinPath(fm.libraryDirectory(), `egmp-bluelink-mileage-${Script.name().replaceAll(' ', '')}.json`)
}

/** @returns All trips, oldest first */
export function readTrips(): MileageTrip[] {
  try {
    const fm = FileManager.local()
    return fm.fileExists(getPath()) ? (JSON.parse(fm.readString(getPath())) as MileageTrip[]) : []
  } catch (_error) {
    return []
  }
}

export function writeTrips(trips: MileageTrip[]) {
  FileManager.local().writeString(getPath(), JSON.stringify(trips))
}

function getOdometer(status: Status): number {
  return Math.max(status.status.odometer || 0, status.car?.odometer || 0)
}

/**
 * @param config - App config (business calendars)
 * @returns The business calendar event ongoing or starting within 2 hours, if any
 */
async function findBusinessEvent(config: Config): Promise<CalendarEvent | undefined> {
  const titles = getMileageConfig(config).businessCalendars
  if (titles.length === 0) return undefined
  try {
    const calendars = (await Calendar.forEvents()).filter((x) => titles.includes(x.title))
    if (calendars.length === 0) return undefined
    const now = Date.now()
    const events = await CalendarEvent.between(
      new Date(now - 12 * 3600000),
      new Date(now + BUSINESS_EVENT_WINDOW),
      calendars,
    )
    return events
      .filter((x) => !x.isAllDay && x.endDate.getTime() > now)
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0]
  } catch (_error) {
    return undefined
  }
}

/**
 * Starts a trip ("début de trajet d'affaires, réunion client").
 * @param config - App config
 * @param status - Fresh car status (odometer)
 * @param saidCategory - Category said in the sentence, if any
 * @param saidPurpose - Purpose said in the sentence, if any
 * @returns The response
 */
export async function startTrip(
  config: Config,
  status: Status,
  saidCategory?: TripCategory,
  saidPurpose?: string,
): Promise<string> {
  const trips = readTrips()
  const open = trips.find((x) => x.end === undefined)
  if (open) trips.splice(trips.indexOf(open), 1) // an unfinished trip is replaced
  const event = await findBusinessEvent(config)
  const trip: MileageTrip = {
    start: Date.now(),
    odometerStart: getOdometer(status),
    category: saidCategory || (event ? 'business' : 'personal'),
    purpose: saidPurpose || event?.title || '',
    destination: event?.location || '',
  }
  trips.push(trip)
  writeTrips(trips)
  return t('mileage.started', {
    category: t(trip.category === 'business' ? 'mileage.business' : 'mileage.personal'),
    odometer: `${Math.round(trip.odometerStart)} ${getVehicleDistanceUnit(config)}`,
    purpose: trip.purpose || t('mileage.noPurpose'),
  })
}

/**
 * Ends the open trip ("fin de trajet à Laval").
 * @param config - App config
 * @param status - Fresh car status (odometer)
 * @param saidDestination - Destination said in the sentence, if any
 * @returns The response
 */
export function endTrip(config: Config, status: Status, saidDestination?: string): string {
  const trips = readTrips()
  const open = trips.find((x) => x.end === undefined)
  if (!open) return t('mileage.noOpenTrip')
  open.end = Date.now()
  open.odometerEnd = Math.max(getOdometer(status), open.odometerStart)
  if (saidDestination) open.destination = saidDestination
  writeTrips(trips)
  return t('mileage.ended', {
    distance: `${Math.round(open.odometerEnd - open.odometerStart)} ${getVehicleDistanceUnit(config)}`,
    category: t(open.category === 'business' ? 'mileage.business' : 'mileage.personal'),
  })
}

/** @returns Distance of a finished trip (0 while open) */
export function getTripDistance(trip: MileageTrip): number {
  return trip.odometerEnd !== undefined ? trip.odometerEnd - trip.odometerStart : 0
}

/**
 * Updates a trip (category, purpose, destination) from the app.
 * @param start - Trip start (its id)
 * @param changes - Fields to change
 */
export function updateTrip(start: number, changes: Partial<Pick<MileageTrip, 'category' | 'purpose' | 'destination'>>) {
  const trips = readTrips()
  const trip = trips.find((x) => x.start === start)
  if (!trip) return
  Object.assign(trip, changes)
  writeTrips(trips)
}

/**
 * Tax export of a year: date, destination, purpose, distance, odometer start / end and category.
 * @param config - App config (distance unit)
 * @param year - Calendar year
 * @param businessOnly - Only the business trips
 * @returns The CSV text
 */
export function buildMileageCsv(config: Config, year: number, businessOnly: boolean): string {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`
  const header = [
    t('mileage.csv.date'),
    t('mileage.csv.destination'),
    t('mileage.csv.purpose'),
    t('mileage.csv.distance', { unit: getVehicleDistanceUnit(config) }),
    t('mileage.csv.odometerStart'),
    t('mileage.csv.odometerEnd'),
    t('mileage.csv.category'),
  ]
  const rows = readTrips()
    .filter((x) => x.end !== undefined && new Date(x.start).getFullYear() === year)
    .filter((x) => !businessOnly || x.category === 'business')
    .map((x) =>
      [
        quote(new Date(x.start).toLocaleDateString(getLocale(), { year: 'numeric', month: '2-digit', day: '2-digit' })),
        quote(x.destination),
        quote(x.purpose),
        String(Math.round(getTripDistance(x))),
        String(Math.round(x.odometerStart)),
        String(Math.round(x.odometerEnd as number)),
        quote(t(x.category === 'business' ? 'mileage.business' : 'mileage.personal')),
      ].join(','),
    )
  return [header.map(quote).join(',')].concat(rows).join('\n')
}

/**
 * Parking reminder: where the car is parked (to walk back with Apple Plans) and a parking meter timer.
 *
 * The parking position is the one saved with "stationné" / "parked" (iPhone position, see lib/geofence.ts) when it is
 * recent, else the last Bluelink location. The meter timer schedules two local notifications: a few minutes before
 * the meter expires, and when it expires.
 */

import { Config, getGeofenceConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'
import { getParkedPosition } from './geofence'

const METER_SOON_ID = 'egmp-bluelink-meter-soon'
const METER_END_ID = 'egmp-bluelink-meter-end'

export interface ParkingPosition {
  latitude: number
  longitude: number
  /** When the position was saved / read (epoch milliseconds) */
  at: number
  source: 'phone' | 'car'
}

/**
 * @param status - Car status (Bluelink location as a fallback)
 * @returns Where the car is parked, or undefined when unknown
 */
export function getParkingPosition(status: Status): ParkingPosition | undefined {
  const parked = getParkedPosition()
  if (parked) return { latitude: parked.latitude, longitude: parked.longitude, at: parked.at, source: 'phone' }
  const location = status.status.location
  const latitude = location ? Number(location.latitude) : NaN
  const longitude = location ? Number(location.longitude) : NaN
  if (isNaN(latitude) || isNaN(longitude)) return undefined
  return { latitude, longitude, at: status.status.lastRemoteStatusCheck, source: 'car' }
}

/**
 * @param position - Parking position
 * @returns A short address for the position (street and city), or undefined when geocoding is not available
 */
export async function getParkingAddress(position: ParkingPosition): Promise<string | undefined> {
  try {
    const place = (await Location.reverseGeocode(position.latitude, position.longitude, getLocale()))[0]
    if (!place) return undefined
    const street = [place.subThoroughfare, place.thoroughfare].filter(Boolean).join(' ')
    return [street || place.name, place.locality].filter(Boolean).join(', ')
  } catch (_error) {
    return undefined
  }
}

/** @returns Apple Plans walking directions to the parking position */
export function getWalkingDirectionsUrl(position: ParkingPosition): string {
  return `http://maps.apple.com/?daddr=${position.latitude},${position.longitude}&dirflg=w`
}

/**
 * "Où est l'auto?": sentence with the address and how old the position is.
 * @param status - Car status
 * @returns The Siri response
 */
export async function describeParking(status: Status): Promise<string> {
  const position = getParkingPosition(status)
  if (!position) return t('parking.unknown')
  const address =
    (await getParkingAddress(position)) || `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}`
  const time = new Date(position.at).toLocaleString(getLocale(), {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
  const meter = await getMeterEnd()
  return [
    t(position.source === 'phone' ? 'parking.wherePhone' : 'parking.whereCar', { address, time }),
    ...(meter ? [t('parking.meterUntil', { time: formatTime(meter) })] : []),
  ].join(' ')
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' })
}

/** @returns When the current meter expires, if a timer is running */
export async function getMeterEnd(): Promise<Date | undefined> {
  try {
    const pending = await Notification.allPending()
    const end = pending.find((x) => x.identifier === METER_END_ID)
    return end && end.nextTriggerDate ? end.nextTriggerDate : undefined
  } catch (_error) {
    return undefined
  }
}

/**
 * Starts a parking meter timer: notifications a few minutes before it expires (Settings) and when it expires.
 * @param config - App config (reminder delay)
 * @param minutes - Paid parking time
 * @returns The Siri / app response
 */
export async function startParkingMeter(config: Config, minutes: number): Promise<string> {
  const end = new Date(Date.now() + minutes * 60 * 1000)
  const before = getGeofenceConfig(config).meterReminderMinutes
  await Notification.removePending([METER_SOON_ID, METER_END_ID])
  const schedule = async (identifier: string, date: Date, title: string, body: string) => {
    const notification = new Notification()
    notification.identifier = identifier
    notification.threadIdentifier = 'egmp-bluelink-parking'
    notification.title = title
    notification.body = body
    notification.scriptName = Script.name()
    notification.setTriggerDate(date)
    await notification.schedule()
  }
  const soon = new Date(end.getTime() - before * 60 * 1000)
  if (soon.getTime() > Date.now() + 60 * 1000) {
    await schedule(
      METER_SOON_ID,
      soon,
      t('parking.meterSoonTitle'),
      t('parking.meterSoon', { minutes: before, time: formatTime(end) }),
    )
  }
  await schedule(METER_END_ID, end, t('parking.meterEndTitle'), t('parking.meterEnd'))
  return t('parking.meterStarted', { time: formatTime(end), minutes: before })
}

/** Cancels the parking meter timer */
export async function cancelParkingMeter(): Promise<string> {
  await Notification.removePending([METER_SOON_ID, METER_END_ID])
  return t('parking.meterCancelled')
}

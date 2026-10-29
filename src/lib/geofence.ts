/**
 * Walk away check: lock the car, or alert, when the iPhone is away from an unlocked car. Never unlocks.
 *
 * Meant for a Shortcuts automation, ex: on Bluetooth / CarPlay disconnection
 * 1. run the app with "stationné" / "parked": the iPhone position (at the car) is saved as the car position
 * 2. wait a couple of minutes (Shortcuts "Wait" action), then run the app with "éloigné" / "walk away"
 * The car position falls back to the last Bluelink location when no recent parked position was saved.
 */

import { Config, getGeofenceConfig } from 'config'
import type { Bluelink, Status } from './bluelink-regions/base'
import { t } from './i18n'
import { sendCommandAndWait } from './climate'
import { formatDistance } from './format'

// A parked position older than this is not trusted (the car has probably moved since)
const PARKED_POSITION_MAX_AGE = 24 * 60 * 60 * 1000
const LOCATION_TIMEOUT = 5000 // milliseconds

export interface ParkedPosition {
  latitude: number
  longitude: number
  /** When it was saved (epoch milliseconds) */
  at: number
}

function getParkedKey(): string {
  return `egmp-bluelink-parked-${Script.name().replaceAll(' ', '')}`
}

/**
 * @returns The iPhone position, or undefined when location is not allowed / not available in time
 */
async function getPhonePosition(): Promise<{ latitude: number; longitude: number } | undefined> {
  try {
    Location.setAccuracyToBest()
    const timeout = new Promise<undefined>((resolve) =>
      Timer.schedule(LOCATION_TIMEOUT, false, () => resolve(undefined)),
    )
    const position = await Promise.race([Location.current(), timeout])
    return position ? { latitude: position.latitude, longitude: position.longitude } : undefined
  } catch (_error) {
    return undefined
  }
}

/**
 * Great-circle distance between two positions (haversine formula).
 * @returns The distance in metres
 */
export function distanceInMetres(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const EARTH_RADIUS = 6371000
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const dLat = toRadians(b.latitude - a.latitude)
  const dLon = toRadians(b.longitude - a.longitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(h))
}

/** @returns The saved parked position, if recent enough */
export function getParkedPosition(): ParkedPosition | undefined {
  const key = getParkedKey()
  if (!Keychain.contains(key)) return undefined
  try {
    const parked = JSON.parse(Keychain.get(key)) as ParkedPosition
    return parked.at + PARKED_POSITION_MAX_AGE > Date.now() ? parked : undefined
  } catch (_error) {
    return undefined
  }
}

/**
 * Saves the current iPhone position as the car position ("stationné" / "parked").
 * @returns The Siri response
 */
export async function saveParkedPosition(): Promise<string> {
  const position = await getPhonePosition()
  if (!position) return t('geofence.noPhoneLocation')
  Keychain.set(getParkedKey(), JSON.stringify({ ...position, at: Date.now() } as ParkedPosition))
  return t('geofence.parkedSaved')
}

/**
 * @param status - Car status (last Bluelink location as a fallback)
 * @returns The car position: the recent parked position, else the last Bluelink location
 */
function getCarPosition(status: Status): { latitude: number; longitude: number } | undefined {
  const parked = getParkedPosition()
  if (parked) return parked
  const location = status.status.location
  if (location && location.latitude && location.longitude) {
    const latitude = Number(location.latitude)
    const longitude = Number(location.longitude)
    if (!isNaN(latitude) && !isNaN(longitude)) return { latitude, longitude }
  }
  return undefined
}

/**
 * Walk away check ("éloigné" / "walk away"): when the iPhone is farther than the configured distance and the car is
 * not locked, alerts or sends a lock command depending on the settings. Never unlocks.
 * @param config - App config (walk away settings)
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
export async function runWalkAwayCheck(config: Config, bl: Bluelink): Promise<string> {
  const geofenceConfig = getGeofenceConfig(config)
  const phone = await getPhonePosition()
  if (!phone) return t('geofence.noPhoneLocation')

  // server status (no car wake up) - the car uploads its lock state when it is turned off / locked
  const status = await bl.getStatus(false, true)
  const car = getCarPosition(status)
  if (!car) return t('geofence.noCarLocation')

  const metres = distanceInMetres(phone, car)
  const distance = formatDistance(metres, config.distanceUnit)
  if (metres < geofenceConfig.distanceMeters) return t('geofence.near', { distance })
  if (status.status.locked) return t('geofence.locked', { distance })

  if (geofenceConfig.action === 'lock') {
    const sent = await sendCommandAndWait(bl, 'lock')
    return sent ? t('geofence.lockedNow', { distance }) : t('geofence.lockFailed')
  }

  const notification = new Notification()
  notification.identifier = 'egmp-bluelink-walk-away'
  notification.title = t('geofence.alertTitle')
  notification.body = t('geofence.alert', { distance })
  notification.scriptName = Script.name() // tapping opens the app, to lock it
  await notification.schedule()
  return t('geofence.alert', { distance })
}

/**
 * Simplified sentinel, from the car statuses the app already reads (no extra remote status request, to spare the 12V
 * battery):
 * - the car drives while the iPhone is still near its parking position (odometer increasing): someone else drives it
 * - the car is unlocked while the iPhone is far away
 * Bluelink only refreshes the car location on request, so the parking position saved with "stationné" (iPhone) is the
 * reference; one notification per event.
 */

import { Config, getGeofenceConfig } from '../config'
import type { Status } from './bluelink-regions/base'
import { t } from './i18n'
import { getPhonePosition, distanceInMetres } from './location'
import { getParkedPosition } from './geofence'
import { formatDistance, getVehicleDistanceUnit } from './format'
import { evaluateSentinelDoor, SentinelDoorState } from './sentinelDoorState'

interface SentinelState {
  odometer?: number
  /** Status time of that odometer reading */
  odometerTime?: number
  /** Status time of the last "unlocked while away" alert, reset when the car is locked */
  unlockedAlert?: number
  movedAlertOdometer?: number
  doorsByVehicle?: Record<string, SentinelDoorState>
}

function getKey(): string {
  return `egmp-bluelink-sentinel-${Script.name().replaceAll(' ', '')}`
}

function readState(): SentinelState {
  try {
    return Keychain.contains(getKey()) ? (JSON.parse(Keychain.get(getKey())) as SentinelState) : {}
  } catch (_error) {
    return {}
  }
}

async function notify(identifier: string, body: string) {
  const notification = new Notification()
  notification.identifier = identifier
  notification.threadIdentifier = 'egmp-bluelink-sentinel'
  notification.title = t('sentinel.title')
  notification.body = body
  notification.scriptName = Script.name()
  notification.sound = 'alert'
  await notification.schedule()
}

/**
 * Checks a new status. Never throws.
 * @param config - App config (sentinel settings)
 * @param status - Latest car status
 */
export async function runSentinel(config: Config, status: Status) {
  try {
    const settings = getGeofenceConfig(config)
    if (!settings.sentinelEnabled) return
    const state = readState()
    const s = status.status
    const odometer = Math.max(s.odometer || 0, status.car?.odometer || 0)
    const parked = getParkedPosition()
    const location = s.location
    const car =
      parked ||
      (location && !isNaN(Number(location.latitude))
        ? { latitude: Number(location.latitude), longitude: Number(location.longitude) }
        : undefined)
    const phone = car ? await getPhonePosition() : undefined
    const distance = phone && car ? distanceInMetres(phone, car) : undefined
    const unit = getVehicleDistanceUnit(config)

    // the car drove while the iPhone stayed near where it was parked
    if (
      parked &&
      distance !== undefined &&
      state.odometer !== undefined &&
      odometer > state.odometer + 1 &&
      // no new parking saved since the previous reading: the owner did not drive it there and back
      parked.at < (state.odometerTime || 0) &&
      distance < settings.distanceMeters &&
      state.movedAlertOdometer !== odometer
    ) {
      await notify(
        'egmp-bluelink-sentinel-moved',
        t('sentinel.moved', { km: `${Math.round(odometer - state.odometer)} ${unit}` }),
      )
      state.movedAlertOdometer = odometer
    }

    // unlocked while the iPhone is far away (once until it is locked again)
    if (s.locked) {
      state.unlockedAlert = undefined
    } else if (distance !== undefined && distance >= settings.distanceMeters && state.unlockedAlert === undefined) {
      await notify(
        'egmp-bluelink-sentinel-unlocked',
        t('sentinel.unlocked', { distance: formatDistance(distance, unit) }),
      )
      state.unlockedAlert = s.lastRemoteStatusCheck
    }

    const vehicleId = status.car?.id || status.car?.vin
    if (vehicleId && s.warnings) {
      const doors = state.doorsByVehicle || {}
      const result = evaluateSentinelDoor(
        doors[vehicleId],
        s.warnings.doorOpen,
        s.lastRemoteStatusCheck,
        Date.now(),
        distance !== undefined && distance >= settings.distanceMeters,
      )
      if (result.notify) await notify('egmp-bluelink-sentinel-door', t('sentinel.doorOpen'))
      if (result.state) doors[vehicleId] = result.state
      state.doorsByVehicle = doors
    }

    if (odometer > 0) {
      state.odometer = odometer
      state.odometerTime = s.lastRemoteStatusCheck
    }
    Keychain.set(getKey(), JSON.stringify(state))
  } catch (_error) {
    // best effort - never break the widget / app / Siri
  }
}

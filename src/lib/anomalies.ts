/**
 * Anomaly detector: compares each new car status with the previous one and with the owner's habits.
 * - battery drop while parked (odometer unchanged, not charging)
 * - door / trunk / hood / window open during quiet hours, unless that hour is a habit (seen open there before)
 * - charging stopped well below the target and before the expected end, when no stop was requested by this app
 * One notification per event; each kind can be turned off (Settings > Anomaly Detector).
 */

import { Config, getAnomalyConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t } from './i18n'
import { getChargeTarget } from './chargeAlerts'
import { getLastCommandTime } from './commandLog'

// A drop is only judged over at least this parked time (shorter windows are status noise)
const MIN_PARKED_TIME = 6 * 60 * 60 * 1000
// A charge stopping this far below its target counts as interrupted
const INTERRUPTED_MARGIN = 10 // percent
// ...and this long before its expected end
const INTERRUPTED_EARLY = 15 * 60 * 1000
// An hour where something was seen open this many times is a habit, not an anomaly
const HABIT_COUNT = 3

interface Snapshot {
  time: number
  soc: number
  odometer: number
  charging: boolean
  plugged: boolean
  expectedEnd?: number
  target?: number
}

interface AnomalyState {
  last?: Snapshot
  /** Start of the parked period (no odometer change, not charging) */
  parked?: Snapshot
  /** How many times something was seen open, per hour of the day */
  openHours: number[]
  /** Events already notified */
  notified: string[]
}

function getKey(): string {
  return `egmp-bluelink-anomalies-${Script.name().replaceAll(' ', '')}`
}

function readState(): AnomalyState {
  try {
    const key = getKey()
    if (!Keychain.contains(key)) return { openHours: new Array(24).fill(0), notified: [] }
    const saved = JSON.parse(Keychain.get(key)) as Partial<AnomalyState>
    return { ...saved, openHours: saved.openHours || new Array(24).fill(0), notified: saved.notified || [] }
  } catch (_error) {
    return { openHours: new Array(24).fill(0), notified: [] }
  }
}

async function notify(id: string, body: string, state: AnomalyState) {
  if (state.notified.includes(id)) return
  const notification = new Notification()
  notification.identifier = `egmp-bluelink-anomaly-${id.split('|')[0]}`
  notification.threadIdentifier = 'egmp-bluelink-anomalies'
  notification.title = t('anomaly.title')
  notification.body = body
  notification.scriptName = Script.name()
  await notification.schedule()
  state.notified = state.notified.concat([id]).slice(-50)
}

/**
 * @param hour - Hour of the day
 * @param start - Quiet hours start
 * @param end - Quiet hours end
 * @returns True when the hour is within the quiet hours (which can wrap around midnight)
 */
function isQuietHour(hour: number, start: number, end: number): boolean {
  return start <= end ? hour >= start && hour < end : hour >= start || hour < end
}

/**
 * Checks a new status for anomalies. Never throws.
 * @param config - App config (anomaly settings)
 * @param status - Latest car status
 */
export async function detectAnomalies(config: Config, status: Status) {
  try {
    const settings = getAnomalyConfig(config)
    if (!settings.enabled) return
    const s = status.status
    const state = readState()
    const time = s.lastRemoteStatusCheck
    if (state.last && time <= state.last.time) return // nothing new
    const snapshot: Snapshot = {
      time,
      soc: s.soc,
      odometer: Math.max(s.odometer || 0, status.car?.odometer || 0),
      charging: s.isCharging,
      plugged: s.isPluggedIn,
      expectedEnd: s.isCharging && s.remainingChargeTimeMins > 0 ? time + s.remainingChargeTimeMins * 60000 : undefined,
      target: s.isCharging ? getChargeTarget(status) : undefined,
    }
    const previous = state.last

    // 1. battery drop while parked
    const parkedStill =
      state.parked &&
      state.parked.odometer === snapshot.odometer &&
      !snapshot.charging &&
      snapshot.soc <= state.parked.soc
    if (!parkedStill) state.parked = snapshot.charging ? undefined : snapshot
    else if (settings.drainAlert && state.parked) {
      const drop = state.parked.soc - snapshot.soc
      const hours = (time - state.parked.time) / 3600000
      if (drop >= settings.drainThreshold && time - state.parked.time >= MIN_PARKED_TIME) {
        await notify(`drain|${state.parked.time}`, t('anomaly.drain', { drop, hours: Math.round(hours) }), state)
      }
    }

    // 2. something open during quiet hours, unless it is a habit
    const warnings = s.warnings
    const open = warnings && (warnings.doorOpen || warnings.trunkOpen || warnings.hoodOpen || warnings.windowOpen)
    if (open) {
      const hour = new Date(time).getHours()
      const habit = (state.openHours[hour] || 0) >= HABIT_COUNT
      if (settings.openAlert && !habit && isQuietHour(hour, settings.quietStart, settings.quietEnd)) {
        await notify(`open|${new Date(time).toDateString()}|${hour}`, t('anomaly.open', { time: `${hour} h` }), state)
      }
      state.openHours[hour] = (state.openHours[hour] || 0) + 1
    }

    // 3. charging stopped early, without a stop requested by this app since it was last seen charging
    if (settings.chargeStopAlert && previous && previous.charging && !snapshot.charging) {
      const target = previous.target || 100
      const stoppedOnPurpose = getLastCommandTime('stopCharge') >= previous.time
      const early = previous.expectedEnd !== undefined && time < previous.expectedEnd - INTERRUPTED_EARLY
      if (!stoppedOnPurpose && early && snapshot.soc < target - INTERRUPTED_MARGIN) {
        await notify(`stop|${previous.time}`, t('anomaly.chargeStopped', { soc: snapshot.soc, target }), state)
      }
    }

    state.last = snapshot
    Keychain.set(getKey(), JSON.stringify(state))
  } catch (_error) {
    // best effort - never break the widget / app / Siri
  }
}

/**
 * Best time to charge at home: start at night (low grid demand) and finish just before the departure (next calendar
 * departure, else a fixed hour), outside Hydro-Québec peak events - the battery is then full and still warm.
 *
 * Advice is always available (Siri "quand recharger?"). The optional automatic delay stops a home charge that starts
 * too early and restarts it at the planned time. Scriptable cannot act at a given time by itself, so the restart needs
 * a trigger (widget refresh requested at that time, Shortcuts automation, opening the app). As a safety net a
 * notification is scheduled a few minutes after the planned start: tapping it opens the app, which restarts the charge.
 * The car's own scheduled charging (car menu / Bluelink app) stays the most reliable option.
 */

import { Config, getSmartChargeConfig, getChargingLogConfig, getHqPeakConfig } from 'config'
import type { Bluelink, Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'
import { sendCommandAndWait } from './climate'
import { getNextCalendarDeparture } from './precondition'
import { getPeakEvents } from './hqPeak'
import { distanceInMetres } from './location'
import { getChargeTarget } from './chargeAlerts'

// Night hours with low grid demand (local time): charging should preferably happen in this window
const NIGHT_START_HOUR = 23
// Margin kept before the departure (charging estimates are approximate)
const FINISH_MARGIN = 30 * 60 * 1000
// Charger efficiency: energy stored in the battery / energy drawn
const CHARGING_EFFICIENCY = 0.9
// Calendar departures considered for the overnight plan
const PLAN_LOOKAHEAD = 18 * 60 * 60 * 1000
// The car counts as at home within this distance of the saved home position
const HOME_RADIUS = 300 // metres
// Above this power the car is on a DC fast charger
const DC_POWER_THRESHOLD = 11 // kW
const FAILSAFE_DELAY = 10 * 60 * 1000
// When the restart command fails, the plan is kept and the restart is tried again after this delay
const RETRY_DELAY = 10 * 60 * 1000
const FAILSAFE_ID = 'egmp-bluelink-smart-charge-failsafe'

export interface ChargePlan {
  start: Date
  finish: Date
  departure: Date
  target: number
  hours: number
}

function getPlanKey(): string {
  return `egmp-bluelink-smart-charge-${Script.name().replaceAll(' ', '')}`
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' })
}

/**
 * @param config - App config (home position)
 * @param status - Car status (location)
 * @returns True when the car is known to be at the saved home position
 */
export function isCarAtHome(config: Config, status: Status): boolean {
  const home = getSmartChargeConfig(config).home
  const location = status.status.location
  if (!home || !location) return false
  const car = { latitude: Number(location.latitude), longitude: Number(location.longitude) }
  if (isNaN(car.latitude) || isNaN(car.longitude)) return false
  return distanceInMetres(home, car) <= HOME_RADIUS
}

/**
 * Computes when to start charging to finish just before the departure, at night and outside peak events.
 * @param config - App config
 * @param status - Car status (state of charge, charge limit)
 * @param targetOverride - Charge target to plan for instead of the car one (ex: the tomorrow plan target)
 * @returns The plan, or undefined when no charge is needed
 */
export async function computeChargePlan(
  config: Config,
  status: Status,
  targetOverride?: number,
): Promise<ChargePlan | undefined> {
  const smartConfig = getSmartChargeConfig(config)
  const target = targetOverride ?? (getChargeTarget(status) || status.status.chargeLimit?.acPercent || 100)
  const soc = status.status.soc
  if (soc >= target) return undefined

  // departure: next calendar departure within the plan horizon, else the fixed departure hour
  const now = Date.now()
  let departure: Date | undefined
  try {
    departure = (await getNextCalendarDeparture(config, PLAN_LOOKAHEAD))?.start
  } catch (_error) {
    departure = undefined
  }
  if (!departure) {
    departure = new Date()
    departure.setHours(smartConfig.departureHour, 0, 0, 0)
    if (departure.getTime() <= now) departure.setDate(departure.getDate() + 1)
  }

  // charging must be done before the departure, and before a Hydro-Québec peak that starts earlier
  let finishBy = departure.getTime() - FINISH_MARGIN
  if (getHqPeakConfig(config).enabled) {
    const peaks = await getPeakEvents(getHqPeakConfig(config).offer)
    const peakBefore = peaks.find((peak) => peak.start < finishBy && peak.end > now)
    if (peakBefore && peakBefore.start > now) finishBy = Math.min(finishBy, peakBefore.start)
  }

  const energy = ((target - soc) / 100) * getChargingLogConfig(config).batteryCapacityKwh
  const hours = energy / (smartConfig.homeChargerKw * CHARGING_EFFICIENCY)
  let start = finishBy - hours * 60 * 60 * 1000

  // prefer the night window, but never start later than needed
  const nightStart = new Date()
  nightStart.setHours(NIGHT_START_HOUR, 0, 0, 0)
  if (nightStart.getTime() > finishBy) nightStart.setDate(nightStart.getDate() - 1)
  if (start < nightStart.getTime() && nightStart.getTime() + hours * 3600000 <= finishBy) start = nightStart.getTime()
  if (start < now) start = now
  return {
    start: new Date(start),
    finish: new Date(start + hours * 60 * 60 * 1000),
    departure,
    target,
    hours,
  }
}

/**
 * Advice sentence (Siri "quand recharger?", "best time to charge").
 * @param config - App config
 * @param status - Car status
 * @returns The advice
 */
export async function getChargeAdvice(config: Config, status: Status): Promise<string> {
  const plan = await computeChargePlan(config, status)
  if (!plan) return t('smart.noNeed')
  const params = {
    start: formatTime(plan.start),
    finish: formatTime(plan.finish),
    departure: formatTime(plan.departure),
    target: plan.target,
  }
  return plan.start.getTime() - Date.now() < 5 * 60 * 1000 ? t('smart.startNow', params) : t('smart.advice', params)
}

/**
 * Automatic delay of home charging (when enabled): stops a home charge that starts too early, and restarts it at the
 * planned time. Never throws.
 * @param config - App config
 * @param bl - Bluelink instance
 * @param status - Car status
 * @returns When the next check should run (planned start), for the widget refresh
 */
export async function runSmartChargeCheck(config: Config, bl: Bluelink, status: Status): Promise<Date | undefined> {
  try {
    if (!getSmartChargeConfig(config).autoDelay) return undefined
    const s = status.status
    const key = getPlanKey()
    const saved = Keychain.contains(key) ? (JSON.parse(Keychain.get(key)) as { start: number }) : undefined

    if (saved) {
      if (!s.isPluggedIn) {
        Keychain.remove(key) // unplugged: forget the plan
        await Notification.removePending([FAILSAFE_ID])
        return undefined
      }
      if (Date.now() >= saved.start) {
        // time to charge: restart, then forget the plan. If the command fails, the plan and the failsafe reminder are
        // kept so the next check tries again (and the owner is still reminded if nothing works)
        if (!s.isCharging && !(await sendCommandAndWait(bl, 'startCharge'))) return new Date(Date.now() + RETRY_DELAY)
        Keychain.remove(key)
        await Notification.removePending([FAILSAFE_ID])
        return undefined
      }
      return new Date(saved.start)
    }

    // a home AC charge that starts more than 30 minutes before the planned start: delay it
    if (!s.isCharging || s.chargingPower > DC_POWER_THRESHOLD || !isCarAtHome(config, status)) return undefined
    const plan = await computeChargePlan(config, status)
    if (!plan || plan.start.getTime() - Date.now() < 30 * 60 * 1000) return undefined
    // The restart plan and the failsafe reminder are saved BEFORE stopping the charge: if the script is interrupted
    // after the stop, the car is never left stopped without a plan to restart it
    Keychain.set(key, JSON.stringify({ start: plan.start.getTime() }))
    const failsafe = new Notification()
    failsafe.identifier = FAILSAFE_ID
    failsafe.title = t('smart.failsafeTitle')
    failsafe.body = t('smart.failsafe')
    failsafe.scriptName = Script.name() // opening the app runs this check and restarts the charge
    failsafe.setTriggerDate(new Date(plan.start.getTime() + FAILSAFE_DELAY))
    await failsafe.schedule()

    let stopSent: boolean
    try {
      stopSent = await sendCommandAndWait(bl, 'stopCharge')
    } catch (_error) {
      // unknown whether the stop went through: keep the plan so the car is never left stopped without a restart
      return plan.start
    }
    if (!stopSent) {
      // the stop command was not sent: nothing to restart, forget the plan and the reminder
      Keychain.remove(key)
      await Notification.removePending([FAILSAFE_ID])
      return undefined
    }

    const message = t('smart.delayed', {
      start: formatTime(plan.start),
      finish: formatTime(plan.finish),
      target: plan.target,
    })
    const notification = new Notification()
    notification.identifier = 'egmp-bluelink-smart-charge-delayed'
    notification.title = t('smart.delayedTitle')
    notification.body = message
    notification.scriptName = Script.name()
    await notification.schedule()
    return plan.start
  } catch (_error) {
    return undefined
  }
}

/**
 * Runs the smart charge check from a widget refresh, and asks iOS to refresh at the planned start.
 * @param config - App config
 * @param bl - Bluelink instance
 * @param widget - Widget being displayed
 */
export async function runSmartChargeFromWidget(config: Config, bl: Bluelink, widget: ListWidget) {
  const next = await runSmartChargeCheck(config, bl, bl.getCachedStatus())
  if (next && (!widget.refreshAfterDate || next < widget.refreshAfterDate)) widget.refreshAfterDate = next
}

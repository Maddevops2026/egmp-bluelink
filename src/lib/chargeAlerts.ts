/**
 * Charging notifications, scheduled ahead of time from the estimated completion time.
 *
 * Scriptable can schedule local notifications at a given date, so no polling is needed: every time a car status is
 * read (widget refresh, app, Siri) the pending notifications are (re)scheduled from the latest estimate, and removed
 * when the car is no longer charging.
 * - "almost done" a few minutes before the end, then "charging complete" - to avoid public charger idle fees
 * - optional progress milestones (ex: 50 %, 80 %), estimated linearly between the current charge and the target
 */

import { Config, getChargeAlertConfig, PROGRESS_THRESHOLD_OPTIONS } from 'config'
import type { Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'

// Above this power the car is on a DC fast charger (same rule as getChargingPowerString)
const DC_POWER_THRESHOLD = 11 // kW
const DONE_ID = 'egmp-bluelink-charge-done'
const SOON_ID = 'egmp-bluelink-charge-soon'
const THREAD_ID = 'egmp-bluelink-charging'
// Do not schedule a notification that would fire within this delay (the estimate is not that precise)
const MIN_SCHEDULE_DELAY = 60 * 1000
// All milestone identifiers are cleaned up, whatever the current selection
const progressId = (percent: number) => `egmp-bluelink-charge-progress-${percent}`

/**
 * Schedules one notification, replacing a pending one with the same identifier.
 * @param identifier - Notification identifier (scheduling again replaces it)
 * @param date - When it fires
 * @param title - Notification title
 * @param body - Notification body
 */
async function scheduleAt(identifier: string, date: Date, title: string, body: string) {
  const notification = new Notification()
  notification.identifier = identifier
  notification.threadIdentifier = THREAD_ID
  notification.title = title
  notification.body = body
  notification.scriptName = Script.name()
  notification.setTriggerDate(date)
  await notification.schedule()
}

/**
 * @param status - Car status
 * @returns The estimated charge completion time, or undefined when not charging (or no estimate)
 */
export function getChargeCompletion(status: Status): Date | undefined {
  const s = status.status
  if (!s.isCharging || !s.remainingChargeTimeMins || s.remainingChargeTimeMins <= 0) return undefined
  return new Date(s.lastRemoteStatusCheck + s.remainingChargeTimeMins * 60 * 1000)
}

/**
 * @param status - Car status
 * @returns The charge limit the car is charging to (DC limit on a fast charger, AC otherwise), if known
 */
export function getChargeTarget(status: Status): number | undefined {
  const s = status.status
  if (!s.chargeLimit) return undefined
  return s.chargingPower > DC_POWER_THRESHOLD ? s.chargeLimit.dcPercent : s.chargeLimit.acPercent
}

/**
 * (Re)schedules the progress milestone notifications. The time to reach each milestone is estimated linearly between
 * the current charge and the target - DC charging slows down near the end, so later milestones come a bit later.
 * @param status - Latest car status
 * @param completion - Estimated completion time, undefined when not charging
 * @param thresholds - Selected milestones (percent)
 */
async function updateProgressNotifications(status: Status, completion: Date | undefined, thresholds: number[]) {
  await Notification.removePending(PROGRESS_THRESHOLD_OPTIONS.map(progressId))
  if (!completion) return
  const soc = status.status.soc
  const target = getChargeTarget(status) || 100
  if (target <= soc) return
  const from = status.status.lastRemoteStatusCheck
  const end = completion.toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' })
  for (const percent of thresholds) {
    if (percent <= soc || percent >= target) continue
    const date = new Date(from + ((percent - soc) / (target - soc)) * (completion.getTime() - from))
    if (date.getTime() < Date.now() + MIN_SCHEDULE_DELAY) continue
    await scheduleAt(
      progressId(percent),
      date,
      t('chargeAlert.progressTitle', { percent }),
      t('chargeAlert.progress', { percent, time: end }),
    )
  }
}

/**
 * (Re)schedules the charging notifications from the latest car status. Never throws.
 * @param config - App config (charging notification settings)
 * @param status - Latest car status
 */
export async function updateChargeNotifications(config: Config, status: Status) {
  try {
    const alertConfig = getChargeAlertConfig(config)
    const completion = getChargeCompletion(status)
    // milestones: removed and rescheduled (nothing is scheduled when turned off or not charging)
    await updateProgressNotifications(
      status,
      alertConfig.progressEnabled ? completion : undefined,
      alertConfig.progressThresholds,
    )
    if (!alertConfig.chargeDoneEnabled) {
      await Notification.removePending([DONE_ID, SOON_ID])
      return
    }

    const isFastCharging = status.status.chargingPower > DC_POWER_THRESHOLD
    const applies = completion && (alertConfig.scope === 'all' || isFastCharging)
    if (!completion || !applies || completion.getTime() < Date.now() + MIN_SCHEDULE_DELAY) {
      // not charging any more (or the estimate is already over): nothing should fire later
      await Notification.removePending([DONE_ID, SOON_ID])
      return
    }

    const target = getChargeTarget(status)
    await scheduleAt(
      DONE_ID,
      completion,
      t('chargeAlert.doneTitle'),
      target ? t('chargeAlert.done', { percent: target }) : t('chargeAlert.doneNoTarget'),
    )

    const soon = new Date(completion.getTime() - alertConfig.idleReminderMinutes * 60 * 1000)
    if (soon.getTime() > Date.now() + MIN_SCHEDULE_DELAY) {
      await scheduleAt(
        SOON_ID,
        soon,
        t('chargeAlert.soonTitle'),
        t('chargeAlert.soon', { minutes: alertConfig.idleReminderMinutes }),
      )
    } else {
      await Notification.removePending([SOON_ID])
    }
  } catch (_error) {
    // notifications are best effort - never break the widget / app / Siri
  }
}

/**
 * Evening "forgot to plug in" reminder.
 *
 * After the configured hour, if the car is not plugged in and tonight's forecast low is at or below the configured
 * threshold, a local notification is sent - at most once per evening. The check runs:
 * - on any widget refresh (iOS decides the exact refresh time, so the widget asks to refresh around the reminder hour)
 * - from Siri / Shortcuts ("rappel", "plug reminder"), ideal for a Shortcuts time-of-day automation at the reminder hour
 */

import { Config, getWinterConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t } from './i18n'
import { getWeather, getMinimumTemperature, formatTemperature } from './weather'

// Tonight's low is the coldest forecast temperature from now until this hour tomorrow morning
const NIGHT_END_HOUR = 9

export type PlugReminderOutcome = 'notified' | 'alreadyNotified' | 'plugged' | 'warm' | 'noForecast' | 'notDue'

export interface PlugReminderResult {
  outcome: PlugReminderOutcome
  /** Sentence describing the outcome, in the current language (used as the Siri response) */
  message: string
}

function getLastReminderKey(): string {
  return `egmp-bluelink-plug-reminder-${Script.name().replaceAll(' ', '')}`
}

/** @returns Local date as YYYY-MM-DD, used to send at most one reminder per evening */
function getDayKey(date = new Date()): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

function wasNotifiedToday(): boolean {
  const key = getLastReminderKey()
  return Keychain.contains(key) && Keychain.get(key) === getDayKey()
}

/** @returns Tomorrow morning at NIGHT_END_HOUR (epoch milliseconds) */
function getNightEnd(): number {
  const end = new Date()
  end.setDate(end.getDate() + 1)
  end.setHours(NIGHT_END_HOUR, 0, 0, 0)
  return end.getTime()
}

/**
 * Checks whether a reminder is needed and sends the notification when it is.
 * @param config - App config (winter settings)
 * @param status - Car status, from the Bluelink cache or a fresh API call
 * @param ignoreSchedule - True when the user asks explicitly (Siri / Shortcuts): checks even before the reminder hour or
 * when the reminder is turned off. A notification is still sent at most once per evening.
 * @returns What happened, with a sentence describing it
 */
export async function checkPlugReminder(
  config: Config,
  status: Status,
  ignoreSchedule = false,
): Promise<PlugReminderResult> {
  const winterConfig = getWinterConfig(config)
  if (!ignoreSchedule && (!winterConfig.plugReminderEnabled || new Date().getHours() < winterConfig.plugReminderHour)) {
    return { outcome: 'notDue', message: '' }
  }

  if (status.status.isPluggedIn || status.status.isCharging) {
    return { outcome: 'plugged', message: t('plugReminder.plugged') }
  }

  const weather = await getWeather(status.status.location)
  const tonightLowC = weather ? getMinimumTemperature(weather, getNightEnd()) : undefined
  if (tonightLowC === undefined) {
    return { outcome: 'noForecast', message: t('plugReminder.noForecast') }
  }

  const temp = formatTemperature(tonightLowC, config.tempType)
  if (tonightLowC > winterConfig.plugReminderThresholdC) {
    return {
      outcome: 'warm',
      message: t('plugReminder.warm', {
        temp,
        threshold: formatTemperature(winterConfig.plugReminderThresholdC, config.tempType),
      }),
    }
  }

  const body = t('plugReminder.body', { temp })
  if (wasNotifiedToday()) return { outcome: 'alreadyNotified', message: body }

  const notification = new Notification()
  notification.title = t('plugReminder.title')
  notification.body = body
  notification.threadIdentifier = 'egmp-bluelink-plug-reminder'
  notification.scriptName = Script.name() // tapping the notification opens the app
  await notification.schedule()
  Keychain.set(getLastReminderKey(), getDayKey())
  return { outcome: 'notified', message: body }
}

/**
 * Next time a widget should refresh to run the reminder check.
 * @param config - App config (winter settings)
 * @returns The reminder time today (or tomorrow once today's reminder was sent), or undefined when the reminder is
 * off or the evening check is already in progress (normal widget refreshes keep checking)
 */
export function getNextReminderCheck(config: Config): Date | undefined {
  const winterConfig = getWinterConfig(config)
  if (!winterConfig.plugReminderEnabled) return undefined
  const next = new Date()
  next.setHours(winterConfig.plugReminderHour, 0, 0, 0)
  if (wasNotifiedToday()) {
    next.setDate(next.getDate() + 1)
    return next
  }
  return next.getTime() > Date.now() ? next : undefined
}

/**
 * Runs the reminder check from a widget refresh, and asks iOS to refresh the widget around the reminder hour.
 * Never throws: a reminder problem must not break the widget.
 * @param config - App config
 * @param status - Cached car status used by the widget
 * @param widget - Widget being displayed
 */
export async function runPlugReminderFromWidget(config: Config, status: Status, widget: ListWidget) {
  try {
    await checkPlugReminder(config, status)
  } catch (_error) {
    // ignore - the reminder is best effort, the widget must still display
  }
  const next = getNextReminderCheck(config)
  if (next && (!widget.refreshAfterDate || next < widget.refreshAfterDate)) widget.refreshAfterDate = next
}

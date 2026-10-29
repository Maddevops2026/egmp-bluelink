/**
 * Evening snow alert: when snow is forecast overnight, suggest setting the alarm earlier to clear the car.
 *
 * Scriptable cannot change iOS alarms, so the notification suggests it, and departure preconditioning (when on)
 * starts earlier on snowy mornings (see lib/precondition.ts). Same triggers as the plug in reminder: widget refreshes
 * after the alert hour, and Siri / Shortcuts ("neige", "snow").
 */

import { Config, getWinterConfig, getPreconditionConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t } from './i18n'
import { getWeather, getSnowfallTotal, formatSnowfall } from './weather'

// Overnight snow is counted until this hour tomorrow morning
const NIGHT_END_HOUR = 9

export type SnowAlertOutcome = 'notified' | 'alreadyNotified' | 'noSnow' | 'noForecast' | 'notDue'

export interface SnowAlertResult {
  outcome: SnowAlertOutcome
  /** Sentence describing the outcome, in the current language (used as the Siri response) */
  message: string
}

function getLastAlertKey(): string {
  return `egmp-bluelink-snow-alert-${Script.name().replaceAll(' ', '')}`
}

/** @returns Local date as YYYY-MM-DD, used to send at most one alert per evening */
function getDayKey(date = new Date()): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

function wasNotifiedToday(): boolean {
  const key = getLastAlertKey()
  return Keychain.contains(key) && Keychain.get(key) === getDayKey()
}

function getNightEnd(): number {
  const end = new Date()
  end.setDate(end.getDate() + 1)
  end.setHours(NIGHT_END_HOUR, 0, 0, 0)
  return end.getTime()
}

/**
 * Checks tonight's snow forecast and sends the alert when needed.
 * @param config - App config (winter settings)
 * @param status - Car status (location for the forecast)
 * @param ignoreSchedule - True when the user asks (Siri / Shortcuts): checks even before the alert hour or when the
 * alert is turned off. A notification is still sent at most once per evening.
 * @returns What happened, with a sentence describing it
 */
export async function checkSnowAlert(config: Config, status: Status, ignoreSchedule = false): Promise<SnowAlertResult> {
  const winterConfig = getWinterConfig(config)
  if (!ignoreSchedule && (!winterConfig.snowAlertEnabled || new Date().getHours() < winterConfig.snowAlertHour)) {
    return { outcome: 'notDue', message: '' }
  }

  const weather = await getWeather(status.status.location)
  if (!weather) return { outcome: 'noForecast', message: t('plugReminder.noForecast') }

  // include the current hour (hourly values are dated at the start of the hour)
  const snowCm = getSnowfallTotal(weather, Date.now() - 60 * 60 * 1000, getNightEnd())
  const snow = formatSnowfall(snowCm, config.distanceUnit)
  if (snowCm < winterConfig.snowAlertThresholdCm) return { outcome: 'noSnow', message: t('snow.none', { snow }) }

  const body =
    t('snow.body', { snow }) + (getPreconditionConfig(config).enabled ? ` ${t('snow.bodyPrecondition')}` : '')
  if (wasNotifiedToday()) return { outcome: 'alreadyNotified', message: body }

  const notification = new Notification()
  notification.title = t('snow.title')
  notification.body = body
  notification.threadIdentifier = 'egmp-bluelink-snow-alert'
  notification.scriptName = Script.name()
  await notification.schedule()
  Keychain.set(getLastAlertKey(), getDayKey())
  return { outcome: 'notified', message: body }
}

/**
 * Runs the snow alert check from a widget refresh, and asks iOS to refresh the widget around the alert hour.
 * Never throws: an alert problem must not break the widget.
 * @param config - App config
 * @param status - Cached car status used by the widget
 * @param widget - Widget being displayed
 */
export async function runSnowAlertFromWidget(config: Config, status: Status, widget: ListWidget) {
  const winterConfig = getWinterConfig(config)
  if (!winterConfig.snowAlertEnabled) return
  try {
    await checkSnowAlert(config, status)
  } catch (_error) {
    // ignore - the alert is best effort, the widget must still display
  }
  const next = new Date()
  next.setHours(winterConfig.snowAlertHour, 0, 0, 0)
  if (wasNotifiedToday()) next.setDate(next.getDate() + 1)
  if (next.getTime() > Date.now() && (!widget.refreshAfterDate || next < widget.refreshAfterDate)) {
    widget.refreshAfterDate = next
  }
}

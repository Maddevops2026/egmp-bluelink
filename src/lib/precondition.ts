/**
 * Departure preconditioning from the iOS calendar and the weather forecast.
 *
 * The next calendar event (within DEPARTURE_LOOKAHEAD, optionally only with a location and in chosen calendars) is
 * treated as a departure. Depending on the forecast temperature at that time, the climate is started a little before
 * (longer when it is colder) - once per event.
 *
 * Scriptable cannot schedule an action in the future, so the check runs when something wakes the script up:
 * - a widget refresh (the widget asks iOS to refresh at the planned start time)
 * - Siri / Shortcuts ("départ", "departure"), ex: a Shortcuts automation when the alarm stops
 */

import { Config, getPreconditionConfig } from 'config'
import type { Bluelink, Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'
import { getWeather, getTemperatureAt, formatTemperature } from './weather'
import { getWarmClimateRequest, getCoolClimateRequest, sendCommandAndWait } from './climate'

// Only events starting within this window are considered
const DEPARTURE_LOOKAHEAD = 2 * 60 * 60 * 1000 // 2 hours
// When asked explicitly (Siri), start right away if the departure is at most this far
const MAX_EXPLICIT_LEAD = 30 * 60 * 1000 // 30 minutes - the longest climate duration
const MAX_CLIMATE_DURATION = 30 // minutes
const DONE_EVENTS_TO_KEEP = 20

/**
 * How long before the departure the climate should start, depending on the forecast temperature.
 * @param tempC - Forecast temperature at departure (Celsius)
 * @returns Mode and lead time, or undefined when no preconditioning is needed (mild weather)
 */
export function getPreconditionLead(tempC: number): { mode: 'warm' | 'cool'; leadMinutes: number } | undefined {
  if (tempC <= -15) return { mode: 'warm', leadMinutes: 30 }
  if (tempC <= -5) return { mode: 'warm', leadMinutes: 20 }
  if (tempC <= 5) return { mode: 'warm', leadMinutes: 15 }
  if (tempC >= 27) return { mode: 'cool', leadMinutes: 10 }
  return undefined
}

export type PreconditionOutcome =
  | 'disabled'
  | 'noEvent'
  | 'noForecast'
  | 'noNeed'
  | 'notYet'
  | 'alreadyDone'
  | 'notPlugged'
  | 'started'
  | 'failed'

export interface PreconditionResult {
  outcome: PreconditionOutcome
  /** Sentence describing the outcome, in the current language (used as the Siri response) */
  message: string
  /** When the climate should start, for outcome 'notYet' */
  startAt?: Date
}

function getDoneKey(): string {
  return `egmp-bluelink-precondition-done-${Script.name().replaceAll(' ', '')}`
}

function getEventKey(event: CalendarEvent): string {
  return `${event.identifier}-${event.startDate.getTime()}`
}

function readDoneEvents(): string[] {
  const key = getDoneKey()
  if (!Keychain.contains(key)) return []
  try {
    return JSON.parse(Keychain.get(key)) as string[]
  } catch (_error) {
    return []
  }
}

function markEventDone(event: CalendarEvent) {
  const done = readDoneEvents()
    .concat([getEventKey(event)])
    .slice(-DONE_EVENTS_TO_KEEP)
  Keychain.set(getDoneKey(), JSON.stringify(done))
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' })
}

/**
 * Finds the next departure in the calendar.
 * @param config - App config (preconditioning settings)
 * @returns The next matching event within DEPARTURE_LOOKAHEAD, or undefined
 */
async function getNextDeparture(config: Config): Promise<CalendarEvent | undefined> {
  const preconditionConfig = getPreconditionConfig(config)
  const allCalendars = await Calendar.forEvents()
  const calendars =
    preconditionConfig.calendars.length > 0
      ? allCalendars.filter((calendar) => preconditionConfig.calendars.includes(calendar.title))
      : allCalendars
  if (calendars.length === 0) return undefined

  const now = new Date()
  const events = await CalendarEvent.between(now, new Date(now.getTime() + DEPARTURE_LOOKAHEAD), calendars)
  return events
    .filter((event) => !event.isAllDay && event.startDate.getTime() > now.getTime())
    .filter((event) => !preconditionConfig.onlyWithLocation || (event.location && event.location.trim().length > 0))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0]
}

/**
 * Checks the next departure and starts the climate when it is time.
 * @param config - App config
 * @param bl - Bluelink instance (sends the climate command)
 * @param status - Car status (plugged in state)
 * @param explicit - True when the user asks (Siri / Shortcuts): runs even when the feature is off, and starts right
 * away when the departure is close enough
 * @returns What happened, with a sentence describing it
 */
export async function runPreconditionCheck(
  config: Config,
  bl: Bluelink,
  status: Status,
  explicit = false,
): Promise<PreconditionResult> {
  const preconditionConfig = getPreconditionConfig(config)
  if (!explicit && !preconditionConfig.enabled) return { outcome: 'disabled', message: '' }

  const event = await getNextDeparture(config)
  if (!event) return { outcome: 'noEvent', message: t('precondition.noEvent') }

  const params = { event: event.title, time: formatTime(event.startDate) }
  if (readDoneEvents().includes(getEventKey(event))) {
    return { outcome: 'alreadyDone', message: t('precondition.alreadyDone', params) }
  }

  const weather = await getWeather(status.status.location)
  if (!weather) return { outcome: 'noForecast', message: t('precondition.noForecast') }
  const tempC = getTemperatureAt(weather, event.startDate.getTime())
  const temp = formatTemperature(tempC, config.tempType)
  const lead = getPreconditionLead(tempC)
  if (!lead) return { outcome: 'noNeed', message: t('precondition.noNeed', { ...params, temp }) }

  const departure = event.startDate.getTime()
  const startAt = new Date(departure - lead.leadMinutes * 60 * 1000)
  const isTime = Date.now() >= startAt.getTime() || (explicit && departure - Date.now() <= MAX_EXPLICIT_LEAD)
  if (!isTime) {
    return {
      outcome: 'notYet',
      message: t('precondition.notYet', { ...params, temp, start: formatTime(startAt) }),
      startAt: startAt,
    }
  }

  if (preconditionConfig.onlyWhenPlugged && !status.status.isPluggedIn && !status.status.isCharging) {
    return { outcome: 'notPlugged', message: t('precondition.notPlugged') }
  }

  // run until the departure, plus a margin, within the Bluelink maximum
  const minutesToDeparture = Math.ceil((departure - Date.now()) / 60000)
  const durationMinutes = Math.min(MAX_CLIMATE_DURATION, Math.max(10, minutesToDeparture + 10))
  const request =
    lead.mode === 'warm'
      ? getWarmClimateRequest(config, durationMinutes)
      : getCoolClimateRequest(config, durationMinutes)
  const sent = await sendCommandAndWait(bl, 'climate', request)
  if (!sent) return { outcome: 'failed', message: t('precondition.failed') }

  markEventDone(event)
  const message = t('precondition.started', { ...params, temp, minutes: durationMinutes })
  if (!explicit) {
    // automatic start (widget refresh) - let the user know
    const notification = new Notification()
    notification.title = t('precondition.startedTitle')
    notification.body = message
    notification.threadIdentifier = 'egmp-bluelink-precondition'
    notification.scriptName = Script.name()
    await notification.schedule()
  }
  return { outcome: 'started', message: message }
}

/**
 * Runs the preconditioning check from a widget refresh, and asks iOS to refresh the widget at the planned start time.
 * Never throws: a preconditioning problem must not break the widget.
 * @param config - App config
 * @param bl - Bluelink instance
 * @param widget - Widget being displayed
 */
export async function runPreconditionFromWidget(config: Config, bl: Bluelink, widget: ListWidget) {
  if (!getPreconditionConfig(config).enabled) return
  try {
    const result = await runPreconditionCheck(config, bl, bl.getCachedStatus())
    if (result.startAt && (!widget.refreshAfterDate || result.startAt < widget.refreshAfterDate)) {
      widget.refreshAfterDate = result.startAt
    }
  } catch (_error) {
    // ignore - preconditioning is best effort, the widget must still display
  }
}

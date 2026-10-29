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

import { Config, getPreconditionConfig, getWinterConfig } from 'config'
import type { Bluelink, Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'
import { getWeather, getTemperatureAt, formatTemperature, getSnowfallTotal } from './weather'
import { getWarmClimateRequest, getCoolClimateRequest, sendCommandAndWait } from './climate'

// Only events starting within this window are considered
const DEPARTURE_LOOKAHEAD = 2 * 60 * 60 * 1000 // 2 hours
// When asked explicitly (Siri), start right away if the departure is at most this far
const MAX_EXPLICIT_LEAD = 30 * 60 * 1000 // 30 minutes - the longest climate duration
const MAX_CLIMATE_DURATION = 30 // minutes
const DONE_EVENTS_TO_KEEP = 20
// Snow fallen in the hours before a departure makes preconditioning start earlier
const SNOW_LOOKBACK = 12 * 60 * 60 * 1000 // 12 hours
const SNOW_EXTRA_LEAD = 10 // minutes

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

/** A departure: the next calendar event, or a departure said to Siri ("je pars dans 10 minutes") */
export interface Departure {
  /** Unique key, so each departure is preconditioned once */
  key: string
  /** Event title (calendar departures only) */
  title: string
  start: Date
  manual: boolean
}

// Manual departures can be planned up to this far ahead
export const MAX_MANUAL_DEPARTURE = 12 * 60 * 60 * 1000 // 12 hours

function getDoneKey(): string {
  return `egmp-bluelink-precondition-done-${Script.name().replaceAll(' ', '')}`
}

function getManualDepartureKey(): string {
  return `egmp-bluelink-precondition-manual-${Script.name().replaceAll(' ', '')}`
}

function readDoneDepartures(): string[] {
  const key = getDoneKey()
  if (!Keychain.contains(key)) return []
  try {
    return JSON.parse(Keychain.get(key)) as string[]
  } catch (_error) {
    return []
  }
}

function markDepartureDone(departure: Departure) {
  const done = readDoneDepartures().concat([departure.key]).slice(-DONE_EVENTS_TO_KEEP)
  Keychain.set(getDoneKey(), JSON.stringify(done))
  if (departure.manual) clearManualDeparture()
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' })
}

/**
 * Saves a departure said to Siri, so a later widget refresh / Shortcuts check can start the climate at the right time.
 * @param start - Departure time
 * @returns The departure
 */
export function setManualDeparture(start: Date): Departure {
  Keychain.set(getManualDepartureKey(), JSON.stringify({ start: start.getTime() }))
  return { key: `manual-${start.getTime()}`, title: '', start: start, manual: true }
}

function clearManualDeparture() {
  const key = getManualDepartureKey()
  if (Keychain.contains(key)) Keychain.remove(key)
}

/**
 * @returns The pending manual departure, if it is still in the future
 */
export function getManualDeparture(): Departure | undefined {
  const key = getManualDepartureKey()
  if (!Keychain.contains(key)) return undefined
  try {
    const start = Number(JSON.parse(Keychain.get(key)).start)
    if (start > Date.now()) return { key: `manual-${start}`, title: '', start: new Date(start), manual: true }
  } catch (_error) {
    // ignore - invalid value, removed below
  }
  clearManualDeparture()
  return undefined
}

/**
 * Finds the next departure in the calendar.
 * @param config - App config (preconditioning settings)
 * @param lookahead - How far ahead to look (milliseconds), 2 hours by default
 * @returns The next matching event within the lookahead, or undefined
 */
export async function getNextCalendarDeparture(
  config: Config,
  lookahead = DEPARTURE_LOOKAHEAD,
): Promise<Departure | undefined> {
  const preconditionConfig = getPreconditionConfig(config)
  const allCalendars = await Calendar.forEvents()
  const calendars =
    preconditionConfig.calendars.length > 0
      ? allCalendars.filter((calendar) => preconditionConfig.calendars.includes(calendar.title))
      : allCalendars
  if (calendars.length === 0) return undefined

  const now = new Date()
  const events = await CalendarEvent.between(now, new Date(now.getTime() + lookahead), calendars)
  const event = events
    .filter((event) => !event.isAllDay && event.startDate.getTime() > now.getTime())
    .filter((event) => !preconditionConfig.onlyWithLocation || (event.location && event.location.trim().length > 0))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0]
  return event
    ? {
        key: `${event.identifier}-${event.startDate.getTime()}`,
        title: event.title,
        start: event.startDate,
        manual: false,
      }
    : undefined
}

/**
 * Checks a departure and starts the climate when it is time.
 * @param config - App config
 * @param bl - Bluelink instance (sends the climate command)
 * @param status - Car status (plugged in state)
 * @param explicit - True when the user asks (Siri / Shortcuts): runs even when the feature is off, and starts right
 * away when the departure is close enough
 * @param departure - Departure to check - by default the next calendar departure (when enabled) or the pending manual
 * departure, whichever comes first
 * @returns What happened, with a sentence describing it
 */
export async function runPreconditionCheck(
  config: Config,
  bl: Bluelink,
  status: Status,
  explicit = false,
  departure?: Departure,
): Promise<PreconditionResult> {
  const preconditionConfig = getPreconditionConfig(config)
  if (!departure) {
    const manual = getManualDeparture()
    const calendar = explicit || preconditionConfig.enabled ? await getNextCalendarDeparture(config) : undefined
    departure = [manual, calendar]
      .filter((x): x is Departure => x !== undefined)
      .sort((a, b) => a.start.getTime() - b.start.getTime())[0]
    if (!departure && !explicit && !preconditionConfig.enabled) return { outcome: 'disabled', message: '' }
  }
  if (!departure) return { outcome: 'noEvent', message: t('precondition.noEvent') }

  // calendar and manual departures use their own sentences
  const prefix = departure.manual ? 'ready' : 'precondition'
  const params = { event: departure.title, time: formatTime(departure.start) }
  if (readDoneDepartures().includes(departure.key)) {
    return { outcome: 'alreadyDone', message: t(`${prefix}.alreadyDone`, params) }
  }

  const weather = await getWeather(status.status.location)
  if (!weather) return { outcome: 'noForecast', message: t('precondition.noForecast') }
  const tempC = getTemperatureAt(weather, departure.start.getTime())
  const temp = formatTemperature(tempC, config.tempType)
  const lead = getPreconditionLead(tempC)
  // snow before the departure: start 10 minutes earlier to melt it (within the 30 minutes climate maximum).
  // Open-Meteo dates each snowfall at the end of its hour, hence the extra hour after the departure.
  const snowCm = getSnowfallTotal(
    weather,
    departure.start.getTime() - SNOW_LOOKBACK,
    departure.start.getTime() + 60 * 60 * 1000,
  )
  if (lead && lead.mode === 'warm' && snowCm >= getWinterConfig(config).snowAlertThresholdCm) {
    lead.leadMinutes = Math.min(MAX_CLIMATE_DURATION, lead.leadMinutes + SNOW_EXTRA_LEAD)
  }
  if (!lead) {
    if (departure.manual) clearManualDeparture()
    return { outcome: 'noNeed', message: t(`${prefix}.noNeed`, { ...params, temp }) }
  }

  const departureTime = departure.start.getTime()
  const startAt = new Date(departureTime - lead.leadMinutes * 60 * 1000)
  const isTime = Date.now() >= startAt.getTime() || (explicit && departureTime - Date.now() <= MAX_EXPLICIT_LEAD)
  if (!isTime) {
    return {
      outcome: 'notYet',
      message: t(`${prefix}.notYet`, { ...params, temp, start: formatTime(startAt) }),
      startAt: startAt,
    }
  }

  if (preconditionConfig.onlyWhenPlugged && !status.status.isPluggedIn && !status.status.isCharging) {
    return { outcome: 'notPlugged', message: t('precondition.notPlugged') }
  }

  // run until the departure, plus a margin, within the Bluelink maximum
  const minutesToDeparture = Math.ceil((departureTime - Date.now()) / 60000)
  const durationMinutes = Math.min(MAX_CLIMATE_DURATION, Math.max(10, minutesToDeparture + 10))
  const request =
    lead.mode === 'warm'
      ? getWarmClimateRequest(config, durationMinutes)
      : getCoolClimateRequest(config, durationMinutes)
  const sent = await sendCommandAndWait(bl, 'climate', request)
  if (!sent) return { outcome: 'failed', message: t('precondition.failed') }

  markDepartureDone(departure)
  const message = t(`${prefix}.started`, { ...params, temp, minutes: durationMinutes })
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
 * Handles calendar departures (when enabled) and manual departures said to Siri.
 * Never throws: a preconditioning problem must not break the widget.
 * @param config - App config
 * @param bl - Bluelink instance
 * @param widget - Widget being displayed
 */
export async function runPreconditionFromWidget(config: Config, bl: Bluelink, widget: ListWidget) {
  if (!getPreconditionConfig(config).enabled && !getManualDeparture()) return
  try {
    const result = await runPreconditionCheck(config, bl, bl.getCachedStatus())
    if (result.startAt && (!widget.refreshAfterDate || result.startAt < widget.refreshAfterDate)) {
      widget.refreshAfterDate = result.startAt
    }
  } catch (_error) {
    // ignore - preconditioning is best effort, the widget must still display
  }
}

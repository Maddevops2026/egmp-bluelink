/**
 * Hydro-Québec winter peak events: pause home charging during a peak, resume it after.
 *
 * Source: Hydro-Québec open data, dataset "evenements-pointe" (public API, no key), residential offers
 * CPC-D ("Crédit hivernal" winter credit option) and TPC-DPC (Flex D rate). Events are announced in advance.
 *
 * Only AC charging is paused (a DC fast charger is never on the home meter). Scriptable cannot act at a given time,
 * so the check runs on widget refreshes (the widget asks iOS to refresh at the peak start / end) and from Siri /
 * Shortcuts ("pointe", "peak") - a Shortcuts automation at the peak times makes it reliable.
 */

import { Config, getHqPeakConfig } from 'config'
import type { Bluelink, Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'
import { sendCommandAndWait } from './climate'

const HQ_EVENTS_URL = 'https://donnees.hydroquebec.com/api/explore/v2.1/catalog/datasets/evenements-pointe/records'
const EVENTS_CACHE_TTL = 60 * 60 * 1000 // 1 hour
const REQUEST_TIMEOUT_SECONDS = 5
// Above this power the car is on a DC fast charger (never on the home meter)
const DC_POWER_THRESHOLD = 11 // kW
const ANNOUNCED_TO_KEEP = 30
// When the charge cannot be resumed after a peak, the next try happens after this delay
const RETRY_DELAY = 10 * 60 * 1000

export interface PeakEvent {
  /** Unique id (offer + start) */
  id: string
  start: number
  end: number
}

interface PeakState {
  /** Event during which this app paused the charge (to resume it after) */
  pausedEventId?: string
  /** Paused event whose charge could not be resumed, already notified (one notification per event) */
  resumeFailedEventId?: string
  /** Event the user chose to ignore ("force la recharge") */
  overrideEventId?: string
  /** Events already announced by a notification */
  announced: string[]
}

export type PeakOutcome =
  | 'disabled'
  | 'noEvent'
  | 'upcoming'
  | 'active'
  | 'paused'
  | 'resumed'
  | 'overridden'
  | 'failed'

export interface PeakResult {
  outcome: PeakOutcome
  message: string
  /** Next time the check should run (peak start or end), for the widget refresh */
  nextCheck?: Date
}

function getKey(name: string): string {
  return `egmp-bluelink-hq-${name}-${Script.name().replaceAll(' ', '')}`
}

function readState(): PeakState {
  const key = getKey('state')
  if (!Keychain.contains(key)) return { announced: [] }
  try {
    const saved = JSON.parse(Keychain.get(key)) as Partial<PeakState>
    return { ...saved, announced: saved.announced || [] }
  } catch (_error) {
    return { announced: [] }
  }
}

function writeState(state: PeakState) {
  Keychain.set(getKey('state'), JSON.stringify({ ...state, announced: state.announced.slice(-ANNOUNCED_TO_KEEP) }))
}

/**
 * Current and upcoming peak events of the chosen offer, cached one hour. Never throws.
 * @param offer - Hydro-Québec offer code (CPC-D or TPC-DPC)
 * @returns Events not finished yet, earliest first - the last cached list when the request fails
 */
export async function getPeakEvents(offer: string): Promise<PeakEvent[]> {
  const cacheKey = getKey(`events-${offer}`)
  let cache: { fetchedAt: number; events: PeakEvent[] } | undefined
  try {
    if (Keychain.contains(cacheKey)) cache = JSON.parse(Keychain.get(cacheKey))
  } catch (_error) {
    cache = undefined
  }
  const notFinished = (events: PeakEvent[]) => events.filter((event) => event.end > Date.now())
  if (cache && cache.fetchedAt + EVENTS_CACHE_TTL > Date.now()) return notFinished(cache.events)

  try {
    const where = `secteurclient="Residentiel" and offre="${offer}" and datefin>=now()`
    const request = new Request(`${HQ_EVENTS_URL}?where=${encodeURIComponent(where)}&order_by=datedebut&limit=20`)
    request.timeoutInterval = REQUEST_TIMEOUT_SECONDS
    const json = await request.loadJSON()
    const events: PeakEvent[] = (json?.results || [])
      .map((record: any) => ({
        id: `${offer}-${record.datedebut}`,
        start: new Date(record.datedebut).getTime(),
        end: new Date(record.datefin).getTime(),
      }))
      .filter((event: PeakEvent) => !isNaN(event.start) && !isNaN(event.end))
    Keychain.set(cacheKey, JSON.stringify({ fetchedAt: Date.now(), events }))
    return notFinished(events)
  } catch (_error) {
    return cache ? notFinished(cache.events) : []
  }
}

function formatPeriod(event: PeakEvent): string {
  const day = new Date(event.start).toLocaleDateString(getLocale(), { weekday: 'long', day: 'numeric', month: 'long' })
  const time = (value: number) =>
    new Date(value).toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' })
  return t('peak.period', { day, start: time(event.start), end: time(event.end) })
}

async function notify(identifier: string, title: string, body: string) {
  const notification = new Notification()
  notification.identifier = identifier
  notification.threadIdentifier = 'egmp-bluelink-hq-peak'
  notification.title = title
  notification.body = body
  notification.scriptName = Script.name()
  await notification.schedule()
}

/**
 * Checks the peak events and pauses / resumes home charging.
 * @param config - App config (Hydro-Québec settings)
 * @param bl - Bluelink instance (stop / start charge)
 * @param status - Car status
 * @param explicit - True when the user asks (Siri): runs even when the feature is off (information only then)
 * @returns What happened, with a sentence describing it
 */
export async function runPeakCheck(
  config: Config,
  bl: Bluelink,
  status: Status,
  explicit = false,
): Promise<PeakResult> {
  const peakConfig = getHqPeakConfig(config)
  if (!peakConfig.enabled && !explicit) return { outcome: 'disabled', message: '' }

  const events = await getPeakEvents(peakConfig.offer)
  const state = readState()
  const now = Date.now()
  const active = events.find((event) => event.start <= now && now < event.end)
  const next = events.find((event) => event.start > now)

  // announce new events once
  if (peakConfig.enabled && peakConfig.announce) {
    for (const event of events.filter((x) => !state.announced.includes(x.id))) {
      await notify(`egmp-bluelink-hq-announce-${event.id}`, t('peak.announceTitle'), formatPeriod(event))
      state.announced.push(event.id)
    }
  }

  const s = status.status
  const isHomeCharging = s.isCharging && s.chargingPower <= DC_POWER_THRESHOLD
  let result: PeakResult

  if (active) {
    if (state.overrideEventId === active.id) {
      result = { outcome: 'overridden', message: t('peak.overridden', { period: formatPeriod(active) }) }
    } else if (peakConfig.enabled && peakConfig.pauseCharging && isHomeCharging) {
      const sent = await sendCommandAndWait(bl, 'stopCharge')
      if (sent) {
        state.pausedEventId = active.id
        const message = t('peak.paused', { period: formatPeriod(active) })
        await notify('egmp-bluelink-hq-paused', t('peak.pausedTitle'), message)
        result = { outcome: 'paused', message }
      } else {
        result = { outcome: 'failed', message: t('peak.failed') }
      }
    } else {
      result = { outcome: 'active', message: t('peak.active', { period: formatPeriod(active) }) }
    }
    result.nextCheck = new Date(active.end + 60 * 1000)
  } else {
    if (state.pausedEventId) {
      // the peak this app paused the charge for is over: resume if the car is still plugged in
      const pausedId = state.pausedEventId
      if (s.isPluggedIn && !s.isCharging) {
        if (await sendCommandAndWait(bl, 'startCharge')) {
          state.pausedEventId = undefined
          state.resumeFailedEventId = undefined
          const message = t('peak.resumed')
          await notify(`egmp-bluelink-hq-resumed-${pausedId}`, t('peak.resumedTitle'), message)
          result = { outcome: 'resumed', message }
        } else {
          // keep the paused event so the next check tries again, and tell the owner once (the car would otherwise
          // stay plugged in without charging)
          if (state.resumeFailedEventId !== pausedId) {
            state.resumeFailedEventId = pausedId
            await notify(
              `egmp-bluelink-hq-resume-failed-${pausedId}`,
              t('peak.resumeFailedTitle'),
              t('peak.resumeFailed'),
            )
          }
          result = { outcome: 'failed', message: t('peak.failed'), nextCheck: new Date(now + RETRY_DELAY) }
        }
      } else {
        // unplugged or already charging: nothing to resume
        state.pausedEventId = undefined
        state.resumeFailedEventId = undefined
        result = next
          ? { outcome: 'upcoming', message: t('peak.next', { period: formatPeriod(next) }) }
          : { outcome: 'noEvent', message: t('peak.none') }
      }
    } else if (next) {
      result = { outcome: 'upcoming', message: t('peak.next', { period: formatPeriod(next) }) }
    } else {
      result = { outcome: 'noEvent', message: t('peak.none') }
    }
    if (next && !result.nextCheck) result.nextCheck = new Date(next.start + 60 * 1000)
  }

  writeState(state)
  return result
}

/**
 * "Force la recharge": ignore the current peak and start charging now.
 * @param config - App config
 * @param bl - Bluelink instance
 * @returns The Siri response
 */
export async function forceChargeDuringPeak(config: Config, bl: Bluelink): Promise<string> {
  const events = await getPeakEvents(getHqPeakConfig(config).offer)
  const now = Date.now()
  const active = events.find((event) => event.start <= now && now < event.end)
  const state = readState()
  if (active) {
    state.overrideEventId = active.id
    state.pausedEventId = undefined
    writeState(state)
  }
  const sent = await sendCommandAndWait(bl, 'startCharge')
  return sent ? t('peak.forced') : t('peak.failed')
}

/**
 * Runs the peak check from a widget refresh, and asks iOS to refresh at the next peak start / end.
 * Never throws: a peak problem must not break the widget.
 * @param config - App config
 * @param bl - Bluelink instance
 * @param widget - Widget being displayed
 */
export async function runPeakCheckFromWidget(config: Config, bl: Bluelink, widget: ListWidget) {
  if (!getHqPeakConfig(config).enabled) return
  try {
    const result = await runPeakCheck(config, bl, bl.getCachedStatus())
    if (result.nextCheck && (!widget.refreshAfterDate || result.nextCheck < widget.refreshAfterDate)) {
      widget.refreshAfterDate = result.nextCheck
    }
  } catch (_error) {
    // ignore - the peak check is best effort, the widget must still display
  }
}

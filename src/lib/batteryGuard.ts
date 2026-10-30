/**
 * Battery guard for long stationary use: V2L (powering external devices) and camping.
 *
 * While a guard is on, each status read checks the battery: a warning 5 % above the minimum level and an alert at the
 * minimum, so enough range is kept to drive away. The widget asks iOS to refresh every 15 minutes during a guard.
 * V2L is detected from the battery discharge power reported by Bluelink (Canada status, read from the existing
 * response). Bluelink can only run the climate 30 minutes per remote command, so camping relies on the car's own
 * utility mode: the guard watches the battery and reminds the safety rules.
 */

import { Config, getBatteryGuardConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'
import { getVehicleDistanceUnit } from './format'

export type GuardMode = 'v2l' | 'camping'

interface GuardState {
  mode: GuardMode
  minSoc: number
  startedAt: number
  startSoc: number
  /** Alerts already sent: 'warning' (minimum + 5 %), 'minimum' */
  alerts: string[]
}

const WARNING_MARGIN = 5 // percent above the minimum
const WIDGET_REFRESH = 15 * 60 * 1000

function getKey(): string {
  return `egmp-bluelink-battery-guard-${Script.name().replaceAll(' ', '')}`
}

/** @returns The active guard, if any */
export function getActiveGuard(): GuardState | undefined {
  try {
    return Keychain.contains(getKey()) ? (JSON.parse(Keychain.get(getKey())) as GuardState) : undefined
  } catch (_error) {
    return undefined
  }
}

/**
 * Starts a guard.
 * @param config - App config (minimum levels)
 * @param mode - V2L or camping
 * @param status - Current car status
 * @returns The response for Siri / the app
 */
export function startGuard(config: Config, mode: GuardMode, status: Status): string {
  const settings = getBatteryGuardConfig(config)
  const minSoc = mode === 'v2l' ? settings.v2lMinSoc : settings.campingMinSoc
  const state: GuardState = { mode, minSoc, startedAt: Date.now(), startSoc: status.status.soc, alerts: [] }
  Keychain.set(getKey(), JSON.stringify(state))
  const range = getRangeAt(status, minSoc, getVehicleDistanceUnit(config))
  return mode === 'v2l'
    ? t('guard.v2lStarted', { soc: status.status.soc, min: minSoc, range })
    : t('guard.campingStarted', { soc: status.status.soc, min: minSoc, range })
}

/** Stops the active guard */
export function stopGuard(): string {
  if (Keychain.contains(getKey())) Keychain.remove(getKey())
  return t('guard.stopped')
}

/**
 * @param status - Car status (range and percent)
 * @param soc - Battery level
 * @param unit - Distance unit (km or mi)
 * @returns Estimated range at that level, with its unit
 */
function getRangeAt(status: Status, soc: number, unit: string): string {
  const s = status.status
  return `${s.soc > 0 ? Math.round((s.range / s.soc) * soc) : 0} ${unit}`
}

/**
 * Current guard summary (Siri "état du V2L" / "camping"), with the time left before the minimum at the current pace.
 * @param status - Car status
 * @returns The summary
 */
export function describeGuard(status: Status): string {
  const guard = getActiveGuard()
  if (!guard) return t('guard.none')
  const s = status.status
  const hours = (Date.now() - guard.startedAt) / 3600000
  const used = guard.startSoc - s.soc
  const pace = hours > 0.25 && used > 0 ? used / hours : undefined
  const left = pace ? (s.soc - guard.minSoc) / pace : undefined
  return [
    t(guard.mode === 'v2l' ? 'guard.v2lStatus' : 'guard.campingStatus', { soc: s.soc, used: Math.max(used, 0) }),
    ...(s.dischargePowerKw ? [t('guard.power', { power: s.dischargePowerKw.toLocaleString(getLocale()) })] : []),
    left !== undefined
      ? t('guard.timeLeft', {
          hours: Math.max(left, 0).toLocaleString(getLocale(), { maximumFractionDigits: 1 }),
          min: guard.minSoc,
        })
      : t('guard.noPaceYet'),
  ].join(' ')
}

async function notify(body: string) {
  const notification = new Notification()
  notification.identifier = 'egmp-bluelink-battery-guard'
  notification.threadIdentifier = 'egmp-bluelink-battery-guard'
  notification.title = t('guard.title')
  notification.body = body
  notification.sound = 'alert'
  notification.scriptName = Script.name()
  await notification.schedule()
}

/**
 * Checks the battery on each status read: starts the V2L guard when a discharge is detected (when enabled), warns
 * near the minimum and alerts at the minimum. Never throws.
 * @param config - App config
 * @param status - Latest car status
 * @returns Next refresh wanted by the guard (widget), if a guard is active
 */
export async function checkBatteryGuard(config: Config, status: Status): Promise<Date | undefined> {
  try {
    const s = status.status
    let guard = getActiveGuard()
    if (!guard && getBatteryGuardConfig(config).v2lAutoDetect && (s.dischargePowerKw || 0) > 0 && !s.isCharging) {
      await notify(startGuard(config, 'v2l', status))
      guard = getActiveGuard()
    }
    if (!guard) return undefined
    if (s.isCharging) {
      stopGuard() // plugged back in: nothing to guard any more
      return undefined
    }
    const range = getRangeAt(status, s.soc, getVehicleDistanceUnit(config))
    if (s.soc <= guard.minSoc && !guard.alerts.includes('minimum')) {
      await notify(t(guard.mode === 'v2l' ? 'guard.v2lMinimum' : 'guard.campingMinimum', { soc: s.soc, range }))
      guard.alerts.push('minimum')
    } else if (s.soc <= guard.minSoc + WARNING_MARGIN && !guard.alerts.includes('warning')) {
      await notify(t('guard.warning', { soc: s.soc, min: guard.minSoc, range }))
      guard.alerts.push('warning')
    }
    Keychain.set(getKey(), JSON.stringify(guard))
    return new Date(Date.now() + WIDGET_REFRESH)
  } catch (_error) {
    return undefined
  }
}

/**
 * Runs the guard from a widget refresh, and asks iOS to refresh again soon while a guard is active.
 * @param config - App config
 * @param status - Cached car status
 * @param widget - Widget being displayed
 */
export async function runBatteryGuardFromWidget(config: Config, status: Status, widget: ListWidget) {
  const next = await checkBatteryGuard(config, status)
  if (next && (!widget.refreshAfterDate || next < widget.refreshAfterDate)) widget.refreshAfterDate = next
}

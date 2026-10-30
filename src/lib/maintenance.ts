/**
 * Maintenance reminders from the real odometer, plus the Québec winter tire dates.
 *
 * Each item has a distance interval (and optionally a time interval). "Mark as done" saves the odometer and date, and
 * one notification is sent when an item becomes due. Winter tires: mandatory in Québec from December 1 to March 15
 * (Code de la sécurité routière, since 2019); the government recommends waiting a few weeks after March 15 before
 * putting summer tires back on.
 */

import { Config, getMaintenanceConfig, getMaintenanceIntervals, MaintenanceItemKey, MAINTENANCE_ITEMS } from '../config'
import type { Status } from './bluelink-regions/base'
import { t, TranslationKey, getLocale } from './i18n'
import { getVehicleDistanceUnit } from './format'
import { estimateMaintenanceDate, isFreshStatus, OdometerSample } from './practicalEstimates'

export interface MaintenanceRecord {
  odometer: number
  /** Epoch milliseconds */
  date: number
}

interface MaintenanceState {
  /** Last time each item was done */
  done: Partial<Record<MaintenanceItemKey, MaintenanceRecord>>
  /** Due reminders already notified (item + odometer of the last service) */
  notified: string[]
  /** Highest odometer seen */
  odometer?: number
  historyVehicle?: string
  history?: OdometerSample[]
}

export interface MaintenanceStatus {
  key: MaintenanceItemKey
  label: string
  /** Distance left before it is due (negative when overdue), undefined before the first "mark as done" */
  remainingDistance?: number
  /** Months left before it is due (negative when overdue), for items with a time interval */
  remainingMonths?: number
  due: boolean
  last?: MaintenanceRecord
  vehicleId?: string
}

// Winter tire reminders (Québec): [id, month (0-11), first day, last day of the reminder window]
const WINTER_TIRE_REMINDERS: [string, number, number, number][] = [
  ['install', 10, 1, 30], // November 1-30: install before December 1
  ['installSoon', 10, 24, 30], // November 24-30: last week
  ['remove', 3, 15, 30], // April 15-30: a few weeks after March 15
]
const MONTH = 30.44 * 24 * 60 * 60 * 1000

function getStateKey(): string {
  return `egmp-bluelink-maintenance-${Script.name().replaceAll(' ', '')}`
}

function readState(): MaintenanceState {
  const key = getStateKey()
  if (!Keychain.contains(key)) return { done: {}, notified: [] }
  try {
    const saved = JSON.parse(Keychain.get(key)) as Partial<MaintenanceState>
    return {
      done: saved.done || {},
      notified: saved.notified || [],
      odometer: saved.odometer,
      historyVehicle: saved.historyVehicle,
      history: Array.isArray(saved.history) ? saved.history : [],
    }
  } catch (_error) {
    return { done: {}, notified: [] }
  }
}

function writeState(state: MaintenanceState) {
  Keychain.set(getStateKey(), JSON.stringify({ ...state, notified: state.notified.slice(-50) }))
}

/**
 * @param status - Car status
 * @returns The best odometer value of the status (the status and car values can differ by region)
 */
function getOdometer(status: Status): number {
  return Math.max(status.status.odometer || 0, status.car?.odometer || 0)
}

/**
 * Current state of every maintenance item.
 * @param config - App config (intervals)
 * @param odometer - Current odometer (defaults to the highest one seen)
 * @returns One entry per item, in display order
 */
export function getMaintenanceStatus(config: Config, odometer?: number, vehicleId?: string): MaintenanceStatus[] {
  const intervals = getMaintenanceIntervals(config)
  const state = readState()
  const currentOdometer = odometer || state.odometer || 0
  return MAINTENANCE_ITEMS.map((key) => {
    const interval = intervals[key]
    const last = state.done[key]
    const remainingDistance = last ? last.odometer + interval.distance - currentOdometer : undefined
    const remainingMonths = last && interval.months ? interval.months - (Date.now() - last.date) / MONTH : undefined
    return {
      key,
      label: t(`maintenance.item.${key}` as TranslationKey),
      remainingDistance,
      remainingMonths,
      due:
        (remainingDistance !== undefined && remainingDistance <= 0) ||
        (remainingMonths !== undefined && remainingMonths <= 0),
      last,
      vehicleId,
    }
  })
}

/**
 * "Mark as done": saves the current odometer and today's date for an item.
 * @param key - Maintenance item
 * @param odometer - Current odometer
 */
export function markMaintenanceDone(key: MaintenanceItemKey, odometer: number) {
  const state = readState()
  state.done[key] = { odometer, date: Date.now() }
  writeState(state)
}

/**
 * One line describing an item (ex: "Permutation des pneus : dans 3 200 km").
 * @param config - App config (distance unit)
 * @param item - Item status
 * @returns The description
 */
export function describeMaintenanceItem(config: Config, item: MaintenanceStatus): string {
  const unit = getVehicleDistanceUnit(config)
  const number = (value: number) => Math.round(value).toLocaleString(getLocale())
  if (!item.last) return t('maintenance.neverDone', { item: item.label })
  if (item.due) {
    const overdue = item.remainingDistance !== undefined && item.remainingDistance <= 0
    return overdue
      ? t('maintenance.overdueDistance', {
          item: item.label,
          distance: `${number(-(item.remainingDistance as number))} ${unit}`,
        })
      : t('maintenance.overdueTime', { item: item.label })
  }
  const description = t('maintenance.dueIn', {
    item: item.label,
    distance: `${number(item.remainingDistance as number)} ${unit}`,
  })
  const state = readState()
  const expectedOdometer =
    item.last.odometer + getMaintenanceIntervals(config)[item.key].distance - (item.remainingDistance as number)
  const estimate =
    item.vehicleId && state.historyVehicle === item.vehicleId
      ? estimateMaintenanceDate(state.history || [], expectedOdometer, item.remainingDistance as number, Date.now())
      : undefined
  const timeDeadline =
    item.remainingMonths !== undefined
      ? item.last.date + getMaintenanceIntervals(config)[item.key].months! * MONTH
      : undefined
  const next = estimate && timeDeadline ? Math.min(estimate, timeDeadline) : estimate || timeDeadline
  if (!next || !Number.isFinite(next) || next > 8640000000000000)
    return `${description}\n${t('maintenance.predictionUnavailable')}`
  return `${description}\n${t(estimate && next === estimate ? 'maintenance.predictedDistance' : 'maintenance.predictedTime', { date: new Date(next).toLocaleDateString(getLocale()) })}${!estimate ? ` ${t('maintenance.predictionUnavailable')}` : ''}`
}

async function notify(identifier: string, title: string, body: string) {
  const notification = new Notification()
  notification.identifier = identifier
  notification.threadIdentifier = 'egmp-bluelink-maintenance'
  notification.title = title
  notification.body = body
  notification.scriptName = Script.name()
  await notification.schedule()
}

/**
 * Updates the odometer and sends the due maintenance / winter tire reminders (once each). Never throws.
 * @param config - App config
 * @param status - Latest car status
 */
export async function updateMaintenance(config: Config, status: Status) {
  try {
    const maintenanceConfig = getMaintenanceConfig(config)
    if (!maintenanceConfig.enabled) return
    const state = readState()
    const odometer = getOdometer(status)
    if (odometer > (state.odometer || 0)) state.odometer = odometer
    const now = Date.now()
    const vehicle = status.car?.id || status.car?.vin
    const readingTime = status.status.lastRemoteStatusCheck
    if (vehicle && isFreshStatus(readingTime, now) && Number.isFinite(odometer) && odometer > 0) {
      if (state.historyVehicle !== vehicle) {
        state.historyVehicle = vehicle
        state.history = []
      }
      const history = (state.history || []).filter((sample) => sample.time >= now - 90 * 86400000 && sample.time <= now)
      const last = history[history.length - 1]
      if (!last || (readingTime > last.time && odometer >= last.odometer)) {
        if (last && Math.floor(readingTime / 86400000) === Math.floor(last.time / 86400000)) history.pop()
        history.push({ time: readingTime, odometer })
      }
      state.history = history.slice(-100)
    }
    writeState(state)

    for (const item of getMaintenanceStatus(config, state.odometer, vehicle)) {
      if (!item.due || !item.last) continue
      const id = `${item.key}-${item.last.odometer}`
      if (state.notified.includes(id)) continue
      await notify(
        `egmp-bluelink-maintenance-${item.key}`,
        t('maintenance.dueTitle'),
        describeMaintenanceItem(config, item),
      )
      state.notified.push(id)
    }

    if (maintenanceConfig.winterTiresQuebec) {
      const now = new Date()
      for (const [id, month, firstDay, lastDay] of WINTER_TIRE_REMINDERS) {
        if (now.getMonth() !== month || now.getDate() < firstDay || now.getDate() > lastDay) continue
        const yearId = `tires-${id}-${now.getFullYear()}`
        if (state.notified.includes(yearId)) continue
        await notify(
          `egmp-bluelink-winter-tires-${id}`,
          t('maintenance.winterTiresTitle'),
          t(`maintenance.winterTires.${id}` as TranslationKey),
        )
        state.notified.push(yearId)
      }
    }
    writeState(state)
  } catch (_error) {
    // reminders are best effort - never break the widget / app / Siri
  }
}

/**
 * Summary for Siri ("entretien", "maintenance").
 * @param config - App config
 * @param status - Car status (odometer)
 * @returns The summary
 */
export function getMaintenanceSummary(config: Config, status: Status): string {
  const items = getMaintenanceStatus(
    config,
    Math.max(getOdometer(status), readState().odometer || 0),
    status.car?.id || status.car?.vin,
  )
  const lines = items.map((item) => describeMaintenanceItem(config, item))
  const month = new Date().getMonth()
  // December 1 to March 15: winter tires are mandatory in Québec
  if (
    getMaintenanceConfig(config).winterTiresQuebec &&
    (month === 11 || month <= 1 || (month === 2 && new Date().getDate() <= 15))
  ) {
    lines.push(t('maintenance.winterTiresMandatory'))
  }
  return lines.join('\n')
}

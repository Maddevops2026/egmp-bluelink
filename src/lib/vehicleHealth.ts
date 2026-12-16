/**
 * Vehicle health: 12V battery level and the warnings reported by Bluelink.
 *
 * What the Canadian Bluelink status actually provides (see exampleData/): the 12V battery as a percentage (not a
 * voltage), a single tire pressure warning light (no pressure per tire), washer fluid, brake fluid, smart key battery
 * and exterior light failure warnings, plus open doors / trunk / hood / windows. Other regions do not map these
 * warnings yet (BluelinkStatus.warnings is undefined).
 *
 * Each status read updates the last reading (kept by the Bluelink cache, with its date) and, when enabled, sends one
 * notification per new maintenance warning - again only after it cleared and came back.
 */

import { Config, getHealthConfig } from 'config'
import type { Status, VehicleWarnings } from './bluelink-regions/base'
import { t, getLocale, TranslationKey } from './i18n'
import { assessZeroStrand, readZeroStrandSamples } from './zeroStrand'

export type HealthIssueKey = keyof VehicleWarnings | 'twelveVolt'

export interface HealthIssue {
  key: HealthIssueKey
  label: string
  /** Maintenance warnings are notified - open doors / windows are only listed */
  notify: boolean
}

// Maintenance warnings, in display order
const MAINTENANCE_WARNINGS: (keyof VehicleWarnings)[] = [
  'tirePressure',
  'brakeFluid',
  'washerFluid',
  'lampFailure',
  'smartKeyBattery',
]
// Open state, listed but not notified (see the sentinel feature for security alerts)
const OPEN_WARNINGS: (keyof VehicleWarnings)[] = ['doorOpen', 'trunkOpen', 'hoodOpen', 'windowOpen']

function getNotifiedKey(): string {
  return `egmp-bluelink-health-notified-${Script.name().replaceAll(' ', '')}`
}

function readNotified(): HealthIssueKey[] {
  const key = getNotifiedKey()
  if (!Keychain.contains(key)) return []
  try {
    return JSON.parse(Keychain.get(key)) as HealthIssueKey[]
  } catch (_error) {
    return []
  }
}

/**
 * Lists the current issues of the car.
 * @param config - App config (12V threshold)
 * @param status - Car status
 * @returns The issues, maintenance warnings first
 */
export function getHealthIssues(config: Config, status: Status): HealthIssue[] {
  const issues: HealthIssue[] = []
  const twelveSoc = status.status.twelveSoc
  if (twelveSoc > 0 && twelveSoc < getHealthConfig(config).twelveVoltThreshold) {
    issues.push({ key: 'twelveVolt', label: t('health.issue.twelveVolt', { percent: twelveSoc }), notify: true })
  }
  const warnings = status.status.warnings
  if (!warnings) return issues
  for (const key of MAINTENANCE_WARNINGS) {
    if (warnings[key]) issues.push({ key, label: t(`health.issue.${key}` as TranslationKey), notify: true })
  }
  for (const key of OPEN_WARNINGS) {
    if (warnings[key]) issues.push({ key, label: t(`health.issue.${key}` as TranslationKey), notify: false })
  }
  return issues
}

/**
 * @param since - Reading time (epoch milliseconds)
 * @returns How old the reading is, in the current language (ex: "il y a 3 h")
 */
function formatAge(since: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - since) / 60000))
  if (minutes < 60) return t('health.age.minutes', { n: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 48) return t('health.age.hours', { n: hours })
  return t('health.age.days', { n: Math.round(hours / 24) })
}

/**
 * Health summary sentence for the app details and Siri, with the date and age of the reading.
 * @param config - App config
 * @param status - Car status (the last reading)
 * @returns The summary
 */
export function getHealthSummary(config: Config, status: Status): string {
  const issues = getHealthIssues(config, status)
  const reading = new Date(status.status.lastRemoteStatusCheck)
  const lines = [issues.length > 0 ? issues.map((issue) => `• ${issue.label}`).join('\n') : t('health.noIssue')]
  if (status.status.twelveSoc > 0) lines.push(t('app.twelveVolt', { percent: status.status.twelveSoc }))
  const risk = assessZeroStrand(readZeroStrandSamples(), Date.now())
  lines.push(t(`zeroStrand.level.${risk.level}` as TranslationKey, { score: risk.score, count: risk.sampleCount }))
  if (!status.status.warnings) {
    lines.push(t('health.notAvailable'))
  } else if (!status.status.warnings.tirePressure) {
    lines.push(t('health.tiresOk'))
  }
  lines.push(t('health.tiresNote'))
  lines.push(
    t('health.reading', {
      date: reading.toLocaleString(getLocale(), {
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
      }),
      age: formatAge(reading.getTime()),
    }),
  )
  return lines.join('\n')
}

/**
 * Notifies new maintenance warnings (once each, until they clear). Never throws.
 * @param config - App config (health settings)
 * @param status - Latest car status
 */
export async function updateVehicleHealth(config: Config, status: Status) {
  try {
    if (!getHealthConfig(config).alertsEnabled) return
    // the 12V level is unknown (0) on some reads: keep its previous notified state in that case
    const current = getHealthIssues(config, status).filter((issue) => issue.notify)
    const previouslyNotified = readNotified()
    const stillNotified = previouslyNotified.filter(
      (key) => current.some((issue) => issue.key === key) || (key === 'twelveVolt' && status.status.twelveSoc === 0),
    )
    const newIssues = current.filter((issue) => !previouslyNotified.includes(issue.key))
    for (const issue of newIssues) {
      const notification = new Notification()
      notification.identifier = `egmp-bluelink-health-${issue.key}`
      notification.threadIdentifier = 'egmp-bluelink-health'
      notification.title = t('health.notificationTitle')
      notification.body = issue.label
      notification.scriptName = Script.name()
      await notification.schedule()
    }
    Keychain.set(getNotifiedKey(), JSON.stringify(stillNotified.concat(newIssues.map((issue) => issue.key))))
  } catch (_error) {
    // health alerts are best effort - never break the widget / app / Siri
  }
}

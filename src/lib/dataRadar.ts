import { t } from './i18n'
import { inspectStatus } from './resilienceAudit'

export function statusRadar(status: Parameters<typeof inspectStatus>[0], capacity: number, now: number): string {
  const report = inspectStatus(status, capacity, now)
  const timestamp =
    report.timeState === 'fresh' ? 'radar.fresh' : report.timeState === 'stale' ? 'radar.stale' : 'radar.missing'
  return [
    t(timestamp, { age: report.ageMinutes ?? 0 }),
    t(report.socValid ? 'radar.socValid' : 'radar.socInvalid'),
    t(report.rangeValid ? 'radar.rangeValid' : 'radar.rangeInvalid'),
    t(report.capacityValid ? 'radar.capacityValid' : 'radar.capacityInvalid'),
    t('radar.warning'),
  ].join('\n')
}

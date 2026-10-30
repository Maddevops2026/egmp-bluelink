export interface ForecastRecord {
  profile: string
  createdAt: number
  baseline: number
  predicted: number
  observed?: number
}

export function validProfile(profile: string): boolean {
  return /^[\p{L}\p{N} _-]{1,40}$/u.test(profile)
}

export function validConsumption(value: number): boolean {
  return Number.isFinite(value) && value >= 5 && value <= 100
}

export function correctionFor(records: ForecastRecord[], profile: string, now: number) {
  const samples = records.filter(
    (record) =>
      record.profile === profile &&
      Number.isFinite(record.createdAt) &&
      record.createdAt > 0 &&
      record.createdAt <= now &&
      now - record.createdAt <= 180 * 86400000 &&
      validConsumption(record.baseline) &&
      validConsumption(record.predicted) &&
      record.observed !== undefined &&
      validConsumption(record.observed),
  )
  if (samples.length < 3) return undefined
  const factor = samples.reduce((sum, record) => sum + record.observed! / record.baseline, 0) / samples.length
  const error = samples.reduce((sum, record) => sum + Math.abs(record.observed! - record.predicted), 0) / samples.length
  return { factor: Math.max(0.5, Math.min(2, factor)), error, count: samples.length }
}

export function readForecastRecords(value: unknown): ForecastRecord[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is ForecastRecord => {
      if (!item || typeof item !== 'object') return false
      const record = item as ForecastRecord
      return (
        typeof record.profile === 'string' &&
        validProfile(record.profile) &&
        typeof record.createdAt === 'number' &&
        Number.isFinite(record.createdAt) &&
        record.createdAt > 0 &&
        validConsumption(record.baseline) &&
        validConsumption(record.predicted) &&
        (record.observed === undefined || validConsumption(record.observed))
      )
    })
    .slice(-100)
}

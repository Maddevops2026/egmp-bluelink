import { describe, expect, it } from 'vitest'
import { correctionFor, readForecastRecords, validConsumption, validProfile } from '../src/lib/learningLab'

const now = Date.UTC(2026, 9, 30)
const record = { profile: 'auto hiver', baseline: 20, predicted: 20, observed: 30, createdAt: now - 1 }

describe('forecast correction', () => {
  it('uses only comparable completed recent records and reports past prediction error', () => {
    expect(correctionFor([record, record], 'auto hiver', now)).toBeUndefined()
    expect(correctionFor([record, record, record], 'auto hiver', now)).toEqual({ factor: 1.5, error: 10, count: 3 })
    expect(correctionFor([record, record, { ...record, profile: 'auto été' }], 'auto hiver', now)).toBeUndefined()
    expect(correctionFor([record, record, { ...record, createdAt: now + 1 }], 'auto hiver', now)).toBeUndefined()
    expect(
      correctionFor([record, record, { ...record, createdAt: now - 181 * 86400000 }], 'auto hiver', now),
    ).toBeUndefined()
    expect(correctionFor([record, record, { ...record, observed: undefined }], 'auto hiver', now)).toBeUndefined()
    expect(correctionFor([record, record, { ...record, observed: NaN }], 'auto hiver', now)).toBeUndefined()
  })
  it('limits extreme corrections and validates saved data', () => {
    const extreme = { ...record, baseline: 5, observed: 100 }
    expect(correctionFor([extreme, extreme, extreme], 'auto hiver', now)?.factor).toBe(2)
    expect(readForecastRecords([record, null, { ...record, observed: '20' }, { ...record, profile: 'a\nb' }])).toEqual([
      record,
    ])
    expect(validConsumption(Infinity)).toBe(false)
    expect(validProfile('')).toBe(false)
    expect(validProfile('auto été')).toBe(true)
  })
})

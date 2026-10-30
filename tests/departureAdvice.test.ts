import { describe, expect, it } from 'vitest'
import { calculateDepartureAdvice, type DepartureAdviceInput } from '../src/lib/departureAdviceCalculations'

const now = Date.UTC(2026, 9, 30, 12)
const input: DepartureAdviceInput = {
  now,
  departure: now + 8 * 60 * 60 * 1000,
  statusTime: now - 10 * 60 * 1000,
  soc: 50,
  range: 300,
  distance: 200,
  target: 80,
  batteryCapacityKwh: 75,
  chargerKw: 7.2,
}

describe('calculateDepartureAdvice', () => {
  it('uses a 20% margin and estimates charging from now', () => {
    const result = calculateDepartureAdvice(input)
    expect(result.statusFresh).toBe(true)
    expect(result.rangeAssessment).toBe('sufficient')
    expect(result.charge).toBe('possible')
    expect(result.chargeFinish).toBeCloseTo(now + (22.5 / 6.48) * 3600000, 0)
    expect(result.latestStart).toBeCloseTo(input.departure - 30 * 60000 - (22.5 / 6.48) * 3600000, 0)
  })

  it('warns when the distance exceeds the displayed range less its margin', () => {
    expect(calculateDepartureAdvice({ ...input, distance: 241 }).rangeAssessment).toBe('insufficient')
    expect(calculateDepartureAdvice({ ...input, distance: 240 }).rangeAssessment).toBe('sufficient')
  })

  it('does not assess a missing distance or range', () => {
    expect(calculateDepartureAdvice({ ...input, distance: undefined }).rangeAssessment).toBe('unknown')
    expect(calculateDepartureAdvice({ ...input, range: 0 }).rangeAssessment).toBe('unknown')
  })

  it('does not assess old, missing or future vehicle data', () => {
    for (const statusTime of [0, now + 1, now - 60 * 60 * 1000 - 1]) {
      expect(calculateDepartureAdvice({ ...input, statusTime })).toMatchObject({
        statusFresh: false,
        rangeAssessment: 'unknown',
        charge: 'unknown',
      })
    }
  })

  it('reports the charge target as late when the safety margin cannot be met', () => {
    expect(calculateDepartureAdvice({ ...input, departure: now + 60 * 60 * 1000 }).charge).toBe('late')
  })

  it('recognizes the target or reports insufficient inputs', () => {
    expect(calculateDepartureAdvice({ ...input, soc: 80 }).charge).toBe('atTarget')
    expect(calculateDepartureAdvice({ ...input, target: undefined }).charge).toBe('unknown')
    expect(calculateDepartureAdvice({ ...input, chargerKw: 0 }).charge).toBe('unknown')
    expect(calculateDepartureAdvice({ ...input, chargerKw: Number.MIN_VALUE }).charge).toBe('unknown')
    expect(calculateDepartureAdvice({ ...input, soc: NaN }).charge).toBe('unknown')
    expect(calculateDepartureAdvice({ ...input, departure: now }).charge).toBe('unknown')
  })
})

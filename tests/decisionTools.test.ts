import { describe, expect, it } from 'vitest'
import { createDecisionTrace, replayDecisionTrace } from '../src/lib/decisionTrace'
import { parseSharedCars, planSharedCharging } from '../src/lib/sharedCharging'

const now = Date.UTC(2026, 9, 30)
const input = {
  now,
  departure: now + 8 * 3600000,
  statusTime: now - 1000,
  soc: 40,
  range: 200,
  distance: 100,
  target: 80,
  batteryCapacityKwh: 75,
  chargerKw: 7.2,
  vin: 'SECRET',
  location: 'SECRET',
}

describe('decision trace', () => {
  it('whitelists data, saves the actual result and replays the original inputs without live services', () => {
    const trace = createDecisionTrace(input, 'km')!
    expect(JSON.stringify(trace)).not.toContain('SECRET')
    expect(replayDecisionTrace(JSON.parse(JSON.stringify(trace)))?.matches).toBe(true)
    expect(trace.result.rangeAssessment).toBe('sufficient')
    expect(replayDecisionTrace({ ...trace, result: { ...trace.result, charge: 'late' } })?.matches).toBe(false)
  })
  it('rejects invalid and unsupported records', () => {
    expect(createDecisionTrace({ ...input, now: NaN }, 'km')).toBeUndefined()
    expect(replayDecisionTrace({ version: 2 })).toBeUndefined()
    const trace = createDecisionTrace(input, 'km')!
    expect(replayDecisionTrace({ ...trace, result: { ...trace.result, charge: 'invented' } })).toBeUndefined()
    expect(replayDecisionTrace({ ...trace, algorithm: 'other' })).toBeUndefined()
  })
})

describe('shared charging schedule', () => {
  it('orders by departure and computes sequential charging with the lesser power and losses', () => {
    const cars = parseSharedCars('B/60/50/80/10/12;A/75/40/80/5/8')!
    const plan = planSharedCharging(cars, 7.2)!
    expect(plan.map((slot) => slot.name)).toEqual(['A', 'B'])
    expect(plan[0]?.endHours).toBeCloseTo(30 / 4.5)
    expect(plan[1]?.startHours).toBeCloseTo(plan[0]!.endHours)
    expect(plan[1]?.endHours).toBeCloseTo(30 / 4.5 + 18 / 6.48)
    expect(plan.every((slot) => slot.onTime)).toBe(true)
  })
  it('marks missed deadlines without claiming infeasibility and does not delay a car already at target', () => {
    const cars = parseSharedCars('A/100/0/100/1/1;B/60/80/80/5/2')!
    const plan = planSharedCharging(cars, 1)!
    expect(plan[0]?.onTime).toBe(false)
    expect(plan[1]).toMatchObject({ startHours: 0, endHours: 0, onTime: true })
  })
  it('rejects invalid bounds and malformed input', () => {
    expect(parseSharedCars('A/1/2')).toBeUndefined()
    expect(parseSharedCars('A/75/40/80/7/8;')).toBeUndefined()
    expect(planSharedCharging(parseSharedCars('A/75/80/40/7/8')!, 7)).toBeUndefined()
    expect(planSharedCharging(parseSharedCars('A/75/40/80/7/8')!, 0)).toBeUndefined()
    expect(planSharedCharging([], 7)).toBeUndefined()
  })
})

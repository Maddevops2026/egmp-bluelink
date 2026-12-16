import { describe, expect, it } from 'vitest'
import { createEnergyPlan, type EnergyPlanInput } from '../src/lib/energyPlan'

const HOUR = 3600000
const now = Date.UTC(2026, 11, 16, 21)
const base: EnergyPlanInput = {
  now,
  observedAt: now - 5 * 60000,
  departure: now + 10 * HOUR,
  socPercent: 40,
  targetPercent: 70,
  capacityKwh: 77.4,
  chargerKw: 7.2,
  isPluggedIn: true,
  needsFastCharge: false,
}

describe('createEnergyPlan', () => {
  it('builds a read-only just-in-time charging decision', () => {
    const plan = createEnergyPlan(base)!
    expect(plan).toMatchObject({ action: 'charge', confidence: 'high', targetPercent: 70, readOnly: true })
    expect(plan.energyNeededKwh).toBeCloseTo(23.22)
    expect(plan.chargeMinutes).toBe(215)
    expect(plan.startAt).toBe(base.departure - 215 * 60000)
  })

  it('asks to plug in without pretending it can execute a command', () => {
    expect(createEnergyPlan({ ...base, isPluggedIn: false })).toMatchObject({
      action: 'plugIn',
      reasons: ['notPluggedIn'],
      readOnly: true,
    })
  })

  it('prioritizes stale data and lowers confidence', () => {
    expect(createEnergyPlan({ ...base, observedAt: now - 2 * HOUR })).toMatchObject({
      action: 'refreshData',
      confidence: 'low',
      reasons: ['staleStatus'],
    })
  })

  it('detects an impossible single-charge day', () => {
    expect(createEnergyPlan({ ...base, needsFastCharge: true })).toMatchObject({
      action: 'fastCharge',
      reasons: ['dayExceedsBattery'],
    })
  })

  it('reports limited time and estimation confidence', () => {
    const plan = createEnergyPlan({
      ...base,
      departure: now + HOUR,
      usedRouteFallback: true,
      usedConsumptionFallback: true,
    })!
    expect(plan.confidence).toBe('low')
    expect(plan.reasons).toEqual(['chargeRequired', 'notEnoughTime', 'routeEstimated', 'consumptionEstimated'])
  })

  it('rejects invalid or out-of-horizon inputs', () => {
    expect(createEnergyPlan({ ...base, departure: now + 25 * HOUR })).toBeUndefined()
    expect(createEnergyPlan({ ...base, socPercent: 101 })).toBeUndefined()
    expect(createEnergyPlan({ ...base, observedAt: now + 1 })).toBeUndefined()
  })
})

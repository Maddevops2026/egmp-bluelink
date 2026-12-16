import { describe, expect, it } from 'vitest'
import {
  analyzeChargeShield,
  assessMobilityContinuity,
  calculateGridFlex,
  createFleetMindSignal,
} from '../src/lib/madInnovations'
import type { ChargingSession } from '../src/lib/chargingLog'

const session = (overrides: Partial<ChargingSession> = {}): ChargingSession => ({
  start: 1000,
  end: 5000,
  lastSeen: 4000,
  startSoc: 20,
  endSoc: 80,
  maxPowerKw: 150,
  fast: true,
  open: false,
  ...overrides,
})

describe('MAD innovation engines', () => {
  it('scores suspicious charging sessions', () => {
    expect(analyzeChargeShield([session()])).toMatchObject({ score: 100, level: 'good' })
    expect(
      analyzeChargeShield([session({ maxPowerKw: 20, endSoc: 23, expectedEnd: 2000000, end: 5000 })]),
    ).toMatchObject({ score: 65, level: 'watch', reasons: ['lowPower', 'smallGain', 'earlyStop'] })
  })

  it('finds movable charging energy and the latest start', () => {
    const plan = calculateGridFlex({
      now: 0,
      departure: 10 * 3600000,
      socPercent: 40,
      targetPercent: 70,
      capacityKwh: 75,
      chargerKw: 7.5,
    })!
    expect(plan.energyKwh).toBe(22.5)
    expect(plan.chargeHours).toBeCloseTo(3.33)
    expect(plan.slackHours).toBeCloseTo(6.67)
    expect(plan.shiftableKwh).toBe(22.5)
  })

  it('triggers a mobility plan B from range or vehicle risk', () => {
    expect(
      assessMobilityContinuity({ range: 100, tripDistance: 100, zeroStrandScore: 0, statusAgeMinutes: 5 }),
    ).toMatchObject({ level: 'planB', reasons: ['range'] })
    expect(
      assessMobilityContinuity({ range: 300, tripDistance: 100, zeroStrandScore: 80, statusAgeMinutes: 5 }),
    ).toMatchObject({ level: 'planB', reasons: ['vehicleRisk'] })
  })

  it('creates a coarse anonymous FleetMind signal', () => {
    const signal = createFleetMindSignal({
      generatedAt: Date.UTC(2026, 11, 16),
      vehicleYear: 2024,
      twelveVoltRisk: 37,
      chargingQuality: 87,
      batteryHealthPercent: 94,
      observationCount: 27,
    })!
    expect(signal).toContain('mad-fleetmind-signal-v1')
    expect(signal).toContain('"twelveVoltRiskBand": 20')
    expect(signal).not.toMatch(/vin|latitude|longitude|odometer/i)
  })
})

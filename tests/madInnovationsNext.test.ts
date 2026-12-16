import { describe, expect, it } from 'vitest'
import {
  assessWinterSafe,
  batteryFutureFromSessions,
  batteryFutureStress,
  calculateHomeEnergyBridge,
  matchRecallGuard,
  parseRecallGuard,
} from '../src/lib/madInnovationsNext'
import type { ChargingSession } from '../src/lib/chargingLog'

describe('next MAD innovations', () => {
  it('rejects a winter corridor without enough cold range or backup', () => {
    const result = assessWinterSafe({
      totalDistance: 250,
      displayedRange: 300,
      coldLossPercent: 30,
      reservePercent: 20,
      longestSegment: 180,
      backupChargers: 0,
    })!
    expect(result.safeRange).toBe(168)
    expect(result.safe).toBe(false)
    expect(result.reasons).toEqual(['totalRange', 'segmentRange', 'noBackup'])
  })

  it('compares battery strategies with a transparent relative stress index', () => {
    expect(batteryFutureStress({ limitPercent: 80, dcSharePercent: 0, hotChargePercent: 0 })).toBe(100)
    expect(batteryFutureStress({ limitPercent: 100, dcSharePercent: 50, hotChargePercent: 20 })).toBe(153)
    const session = { open: false, fast: true, tempC: 35 } as ChargingSession
    expect(batteryFutureFromSessions([session])).toMatchObject({
      sessions: 1,
      dcSharePercent: 100,
      hotChargePercent: 100,
    })
  })

  it('protects the home panel and identifies grid import', () => {
    expect(
      calculateHomeEnergyBridge({
        solarKw: 6,
        homeLoadKw: 2,
        panelLimitKw: 10,
        chargerLimitKw: 7.2,
        energyNeededKwh: 20,
        availableHours: 5,
      }),
    ).toMatchObject({ recommendedKw: 4, solarChargingKw: 4, gridImportKw: 0 })
  })

  it('validates and matches recall notices without a VIN', () => {
    const notices = parseRecallGuard(
      JSON.stringify({
        schema: 'mad-recall-guard-v1',
        notices: [
          {
            id: 'R1',
            source: 'Authority',
            official: true,
            kind: 'recall',
            region: 'canada',
            models: ['IONIQ 5'],
            years: [2024],
            title: 'Example',
            url: 'https://example.test/r1',
          },
        ],
      }),
    )!
    expect(matchRecallGuard(notices, 'Hyundai IONIQ 5', 2024, 'canada')).toHaveLength(1)
    expect(matchRecallGuard(notices, 'Hyundai IONIQ 5', 2023, 'canada')).toHaveLength(0)
    expect(parseRecallGuard('{"schema":"wrong"}')).toBeUndefined()
  })
})

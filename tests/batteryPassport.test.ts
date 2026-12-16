import { describe, expect, it } from 'vitest'
import {
  appendPassportObservation,
  createBatteryPassport,
  exportBatteryPassport,
  verifyBatteryPassport,
} from '../src/lib/batteryPassport'

const first = { observedAt: 1000, odometer: 10000, socPercent: 80, range: 350, estimatedSoh: 0.96 }

describe('battery passport', () => {
  it('builds and verifies a chained history', () => {
    const one = appendPassportObservation(createBatteryPassport(), first)!
    const two = appendPassportObservation(one, {
      observedAt: 2000,
      odometer: 10025,
      socPercent: 65,
      range: 270,
      estimatedSoh: 0.95,
    })!
    expect(two.entries[1]?.previousHash).toBe(two.entries[0]?.hash)
    expect(verifyBatteryPassport(two)).toMatchObject({ valid: true, count: 2, headHash: two.entries[1]?.hash })
  })

  it('detects a modified historical observation', () => {
    const passport = appendPassportObservation(createBatteryPassport(), first)!
    passport.entries[0]!.socPercent = 99
    expect(verifyBatteryPassport(passport)).toMatchObject({ valid: false, brokenAt: 1 })
    expect(exportBatteryPassport(passport)).toBeUndefined()
  })

  it('rejects time reversal, odometer rollback and invalid values', () => {
    const passport = appendPassportObservation(createBatteryPassport(), first)!
    expect(appendPassportObservation(passport, { ...first, observedAt: 1000 })).toBeUndefined()
    expect(appendPassportObservation(passport, { ...first, observedAt: 2000, odometer: 9999 })).toBeUndefined()
    expect(appendPassportObservation(createBatteryPassport(), { ...first, socPercent: 101 })).toBeUndefined()
  })

  it('exports no vehicle identity or location fields', () => {
    const passport = appendPassportObservation(createBatteryPassport(), first)!
    const exported = exportBatteryPassport(passport)!
    expect(exported).toContain('mad-battery-passport-v1')
    expect(exported).toContain('SHA-256')
    expect(exported).not.toMatch(/vin|latitude|longitude|accountId/i)
  })
})

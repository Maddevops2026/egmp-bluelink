import { describe, expect, it } from 'vitest'
import {
  analyzeShadowDrive,
  applyPrivacyFirewall,
  decideWakeBudget,
  forecastRouteDna,
} from '../src/lib/madInnovationsThird'

describe('third MAD innovation set', () => {
  it('detects opposite automation commands in five minutes', () => {
    const result = analyzeShadowDrive([
      { time: 1000, action: 'startCharge', source: 'grid' },
      { time: 2000, action: 'stopCharge', source: 'peak' },
    ])
    expect(result).toMatchObject({ safe: false, decisions: 2, readOnly: true })
    expect(result.conflicts).toHaveLength(1)
  })

  it('rounds or blocks sensitive fields', () => {
    expect(
      applyPrivacyFirewall(
        { latitude: 45.51234, longitude: -73.61234, batteryPercent: 70, calendarTitle: 'Doctor' },
        { position: 'rounded', battery: 'include', calendar: 'blocked' },
      ),
    ).toMatchObject({ output: { latitude: 45.5, longitude: -73.6, batteryPercent: 70 }, blocked: ['calendar'] })
  })

  it('protects the remote refresh budget but allows critical risk', () => {
    const base = {
      now: 10000000,
      lastRemoteCheck: 1000000,
      refreshesToday: 10,
      dailyBudget: 10,
      isCharging: false,
      departureWithinHour: false,
    }
    expect(decideWakeBudget({ ...base, criticalRisk: false })?.decision).toBe('wait')
    expect(decideWakeBudget({ ...base, criticalRisk: true })?.decision).toBe('refresh')
  })

  it('learns a recurring route after three comparable samples', () => {
    const now = Date.UTC(2026, 11, 16)
    const samples = [18, 20, 22].map((consumption, index) => ({
      profile: 'travail',
      time: now - index * 86400000,
      distance: 30,
      consumption,
      temperature: -5,
    }))
    expect(forecastRouteDna(samples, 'travail', -4, now)).toMatchObject({ count: 3, min: 18, max: 22, mean: 20 })
    expect(forecastRouteDna(samples.slice(0, 2), 'travail', -4, now)).toBeUndefined()
  })
})

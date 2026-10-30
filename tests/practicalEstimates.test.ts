import { describe, expect, it } from 'vitest'
import { estimateMaintenanceDate, estimateV2lHours, isFreshStatus } from '../src/lib/practicalEstimates'

const day = 86400000
const now = Date.UTC(2026, 9, 30)

describe('V2L outage estimate', () => {
  it('uses the reserve, total appliance load and 90% efficiency', () => {
    expect(estimateV2lHours(80, 30, 75, [500, 100])).toBeCloseTo(56.25)
    expect(estimateV2lHours(25, 30, 75, [500])).toBe(0)
  })

  it('refuses missing, invalid and non-finite inputs', () => {
    expect(estimateV2lHours(50, -1, 75, [500])).toBeUndefined()
    expect(estimateV2lHours(101, 30, 75, [500])).toBeUndefined()
    expect(estimateV2lHours(50, 30, 0, [500])).toBeUndefined()
    expect(estimateV2lHours(50, 30, 75, [])).toBeUndefined()
    expect(estimateV2lHours(50, 30, 75, [Infinity])).toBeUndefined()
  })
})

describe('odometer forecast', () => {
  const samples = [
    { time: now - 10 * day, odometer: 10000 },
    { time: now, odometer: 10500 },
  ]
  it('projects from recent observed driving', () => {
    expect(estimateMaintenanceDate(samples, 10500, 1000, now)).toBe(now + 20 * day)
  })
  it('refuses too little history, old or inconsistent readings and zero movement', () => {
    expect(estimateMaintenanceDate(samples, 10500, 1000, now + 3 * day)).toBeUndefined()
    expect(estimateMaintenanceDate(samples, 10501, 1000, now)).toBeUndefined()
    expect(
      estimateMaintenanceDate(
        [
          { time: now - day, odometer: 100 },
          { time: now, odometer: 200 },
        ],
        200,
        100,
        now,
      ),
    ).toBeUndefined()
    expect(
      estimateMaintenanceDate(
        [
          { time: now - 10 * day, odometer: 100 },
          { time: now, odometer: 100 },
        ],
        100,
        100,
        now,
      ),
    ).toBeUndefined()
    expect(estimateMaintenanceDate([...samples, { time: now - day, odometer: 11000 }], 10500, 100, now)).toBeUndefined()
  })
})

describe('freshness', () => {
  it('rejects future, stale and missing timestamps', () => {
    expect(isFreshStatus(now - 3600000, now)).toBe(true)
    expect(isFreshStatus(now - 3600001, now)).toBe(false)
    expect(isFreshStatus(now + 1, now)).toBe(false)
    expect(isFreshStatus(0, now)).toBe(false)
  })
})

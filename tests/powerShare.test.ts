import { describe, expect, it } from 'vitest'
import { calculatePowerShare } from '../src/lib/powerShare'

const base = {
  socPercent: 80,
  reservePercent: 30,
  capacityKwh: 75,
  loadWatts: 1000,
  requestedHours: 4,
  returnDistance: 50,
  consumptionPer100: 20,
}

describe('calculatePowerShare', () => {
  it('protects both the battery reserve and return trip', () => {
    const plan = calculatePowerShare(base)!
    expect(plan.returnEnergyKwh).toBe(10)
    expect(plan.shareableKwh).toBeCloseTo(24.75)
    expect(plan.maximumHours).toBeCloseTo(24.75)
    expect(plan.minimumBatteryPercent).toBeCloseTo(43.33)
    expect(plan).toMatchObject({ feasible: true, requestedKwh: 4, readOnly: true })
  })

  it('refuses a request larger than the safe share', () => {
    expect(calculatePowerShare({ ...base, requestedHours: 30 })).toMatchObject({ feasible: false })
  })

  it('offers nothing when the return and reserve consume the available energy', () => {
    expect(calculatePowerShare({ ...base, socPercent: 40 })).toMatchObject({
      feasible: false,
      shareableKwh: 0,
      maximumHours: 0,
    })
  })

  it('rejects unsafe or unrealistic inputs', () => {
    expect(calculatePowerShare({ ...base, loadWatts: 0 })).toBeUndefined()
    expect(calculatePowerShare({ ...base, consumptionPer100: 101 })).toBeUndefined()
    expect(calculatePowerShare({ ...base, returnDistance: -1 })).toBeUndefined()
    expect(calculatePowerShare({ ...base, requestedHours: Infinity })).toBeUndefined()
  })
})

import { describe, expect, it, vi } from 'vitest'
import type { Config } from '../src/config'
import type { Status } from '../src/lib/bluelink-regions/base'
import { computeChargePlan } from '../src/lib/smartCharge'

vi.mock('config', () => ({
  getSmartChargeConfig: () => ({ departureHour: 7, homeChargerKw: 7.2, autoDelay: false }),
  getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }),
  getHqPeakConfig: () => ({ enabled: false }),
}))
vi.mock('../src/lib/i18n', () => ({ t: (key: string) => key, getLocale: () => 'fr-CA' }))
vi.mock('../src/lib/climate', () => ({ sendCommandAndWait: async () => true }))
vi.mock('../src/lib/precondition', () => ({ getNextCalendarDeparture: async () => undefined }))
vi.mock('../src/lib/hqPeak', () => ({ getPeakEvents: async () => [] }))
vi.mock('../src/lib/chargeAlerts', () => ({ getChargeTarget: () => 80 }))

const status = { status: { soc: 50, chargeLimit: { acPercent: 80, dcPercent: 80 } } } as unknown as Status

describe('computeChargePlan', () => {
  it('plans for the car target by default', async () => {
    expect((await computeChargePlan({} as Config, status))?.target).toBe(80)
  })
  it('plans for a given target', async () => {
    const plan = await computeChargePlan({} as Config, status, 85)
    expect(plan?.target).toBe(85)
    expect(plan?.hours).toBeCloseTo((0.35 * 75) / (7.2 * 0.9), 0)
  })
})

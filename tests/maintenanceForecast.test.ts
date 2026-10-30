import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  describeMaintenanceItem,
  getMaintenanceStatus,
  markMaintenanceDone,
  updateMaintenance,
} from '../src/lib/maintenance'
import type { Config } from '../src/config'
import type { Status } from '../src/lib/bluelink-regions/base'

vi.mock('../src/config', () => ({
  MAINTENANCE_ITEMS: ['tireRotation'],
  getMaintenanceConfig: () => ({ enabled: true, winterTiresQuebec: false }),
  getMaintenanceIntervals: () => ({ tireRotation: { distance: 5000 } }),
}))
vi.mock('../src/lib/format', () => ({ getVehicleDistanceUnit: () => 'km' }))
vi.mock('../src/lib/i18n', () => ({ getLocale: () => 'en-CA', t: (key: string) => key }))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('local maintenance forecast', () => {
  it('records fresh readings, coalesces daily updates and isolates vehicle history', async () => {
    const day = 86400000
    const now = Date.UTC(2026, 9, 30)
    const store = new Map<string, string>()
    vi.useFakeTimers()
    vi.setSystemTime(now - 8 * day)
    vi.stubGlobal('Script', { name: () => 'test' })
    vi.stubGlobal('Keychain', {
      contains: (key: string) => store.has(key),
      get: (key: string) => store.get(key),
      set: (key: string, value: string) => store.set(key, value),
    })
    const config = {} as Config
    const status = (id: string, odometer: number, time: number) =>
      ({ car: { id }, status: { odometer, lastRemoteStatusCheck: time } }) as Status
    markMaintenanceDone('tireRotation', 10000)
    await updateMaintenance(config, status('car-a', 10000, now - 8 * day))
    vi.setSystemTime(now)
    await updateMaintenance(config, status('car-a', 10400, now))
    const item = getMaintenanceStatus(config, 10400, 'car-a')[0]!
    expect(describeMaintenanceItem(config, item)).toContain('maintenance.predictedDistance')
    expect(describeMaintenanceItem(config, { ...item, vehicleId: 'car-b' })).toContain(
      'maintenance.predictionUnavailable',
    )
    await updateMaintenance(config, status('car-a', 10500, now - 3600001))
    const state = JSON.parse([...store.values()][0]!)
    expect(state.history).toHaveLength(2)
    expect(state.history[1].odometer).toBe(10400)
    await updateMaintenance(config, status('car-b', 11000, now))
    expect(describeMaintenanceItem(config, item)).toContain('maintenance.predictionUnavailable')
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildFamilyCard, shareFamilyCard, showV2lSimulation } from '../src/practicalView'
import type { Status } from '../src/lib/bluelink-regions/base'

vi.mock('../src/config', () => ({
  getConfig: () => ({}),
  getBatteryGuardConfig: () => ({ v2lMinSoc: 30 }),
  getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }),
}))
vi.mock('../src/lib/format', () => ({ getVehicleDistanceUnit: () => 'km' }))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn() }))
vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'en-CA',
  t: (key: string, values?: object) => `${key} ${JSON.stringify(values || {})}`,
}))
import { OK, quickOptions } from '../src/lib/scriptable-utils'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('V2L simulation', () => {
  it('refuses a reading that becomes stale while the prompt is open', async () => {
    const now = Date.UTC(2026, 9, 30)
    vi.useFakeTimers()
    vi.setSystemTime(now)
    vi.stubGlobal(
      'Alert',
      class {
        addTextField() {}
        addAction() {}
        addCancelAction() {}
        async presentAlert() {
          vi.setSystemTime(now + 3600001)
          return 0
        }
      },
    )
    const bl = { getCachedStatus: () => ({ status: { lastRemoteStatusCheck: now, soc: 75 } }) } as Parameters<
      typeof showV2lSimulation
    >[0]
    await showV2lSimulation(bl)
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('practical.stale')
  })
})

describe('family departure card', () => {
  const now = Date.UTC(2026, 9, 30)
  const status = {
    car: { vin: 'SECRET-VIN', id: 'SECRET-ID', nickName: 'SECRET-NAME' },
    status: { lastRemoteStatusCheck: now, soc: 75, range: 300, location: { latitude: 45, longitude: -73 } },
  } as Status
  it('shares only selected fields and a validated time', () => {
    const card = buildFamilyCard(status, 'km', '09:30', now)
    expect(card).toContain('09:30')
    expect(card).toContain('75')
    expect(card).not.toContain('SECRET')
    expect(card).not.toContain('latitude')
    expect(buildFamilyCard(status, 'km', 'SECRET', now)).not.toContain('SECRET')
  })
  it('suppresses stale and invalid status values', () => {
    expect(buildFamilyCard(status, 'km', '', now + 3600001)).toContain('practical.familyUnknown')
    expect(buildFamilyCard({ ...status, status: { ...status.status, soc: 101 } }, 'km', '', now)).toContain(
      'practical.familyUnknown',
    )
  })
  it('only opens the share sheet after an explicit preview choice', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(now)
    vi.stubGlobal(
      'Alert',
      class {
        addTextField() {}
        addAction() {}
        addCancelAction() {}
        async presentAlert() {
          return 0
        }
        textFieldValue() {
          return '09:30'
        }
      },
    )
    const present = vi.fn()
    vi.stubGlobal('ShareSheet', { present })
    const bl = { getCachedStatus: () => status } as Parameters<typeof shareFamilyCard>[0]
    vi.mocked(quickOptions).mockResolvedValueOnce(null).mockResolvedValueOnce('share')
    await shareFamilyCard(bl)
    expect(present).not.toHaveBeenCalled()
    await shareFamilyCard(bl)
    expect(present).toHaveBeenCalledOnce()
    expect(String(present.mock.calls[0]?.[0])).not.toContain('SECRET')
  })
})

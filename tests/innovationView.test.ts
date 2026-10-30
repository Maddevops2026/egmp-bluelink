import { afterEach, describe, expect, it, vi } from 'vitest'
import { showCommunityReports, showHomeSnapshot, showPersonalRange } from '../src/innovationView'
import { OK, quickOptions, textInput } from '../src/lib/scriptable-utils'
import { getTripConsumptions } from '../src/lib/ecoCoach'

vi.mock('../src/config', () => ({ getConfig: () => ({}), getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }) }))
vi.mock('../src/lib/chargingLog', () => ({ readChargingSessions: () => [] }))
vi.mock('../src/lib/ecoCoach', () => ({ getTripConsumptions: vi.fn(() => []) }))
vi.mock('../src/lib/format', () => ({ getVehicleDistanceUnit: () => 'km' }))
vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'en-CA',
  t: (key: string, values?: object) => `${key} ${JSON.stringify(values || {})}`,
}))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn(), textInput: vi.fn() }))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('local innovation workflows', () => {
  it('does not save imports unless the user approves the preview', async () => {
    const now = Date.UTC(2026, 9, 30)
    vi.useFakeTimers()
    vi.setSystemTime(now)
    const values = new Map<string, string>()
    const set = vi.fn((key: string, value: string) => values.set(key, value))
    vi.stubGlobal('Script', { name: () => 'test' })
    vi.stubGlobal('Keychain', {
      contains: (key: string) => values.has(key),
      get: (key: string) => values.get(key),
      set,
    })
    vi.mocked(textInput).mockResolvedValue(
      JSON.stringify({ version: 1, reports: [{ site: 'Station X', status: 'broken', observedAt: now }] }),
    )
    vi.mocked(quickOptions).mockResolvedValueOnce('import').mockResolvedValueOnce(null)
    await showCommunityReports()
    expect(set).not.toHaveBeenCalled()
    vi.mocked(quickOptions).mockResolvedValueOnce('import').mockResolvedValueOnce('confirm')
    await showCommunityReports()
    expect(set).toHaveBeenCalledOnce()
    expect([...values.values()][0]).toContain('Station X')
  })
  it('shares only after explicit approval and without vehicle identifiers', async () => {
    const now = Date.UTC(2026, 9, 30)
    vi.useFakeTimers()
    vi.setSystemTime(now)
    const present = vi.fn()
    vi.stubGlobal('ShareSheet', { present })
    const bl = {
      getCachedStatus: () => ({
        car: { vin: 'SECRET' },
        status: { lastRemoteStatusCheck: now, soc: 50, range: 200, isCharging: false, isPluggedIn: true },
      }),
    } as Parameters<typeof showHomeSnapshot>[0]
    vi.mocked(quickOptions).mockResolvedValueOnce(null).mockResolvedValueOnce('share')
    await showHomeSnapshot(bl)
    expect(present).not.toHaveBeenCalled()
    await showHomeSnapshot(bl)
    expect(present).toHaveBeenCalledOnce()
    expect(String(present.mock.calls[0]?.[0])).not.toContain('SECRET')
  })
  it('does not estimate with stale vehicle data', async () => {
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
          return 0
        }
        textFieldValue(index: number) {
          return index === 0 ? '0' : '20'
        }
      },
    )
    const bl = { getCachedStatus: () => ({ status: { lastRemoteStatusCheck: now - 3600001 } }) } as Parameters<
      typeof showPersonalRange
    >[0]
    await showPersonalRange(bl)
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('innovation.stale')
  })

  it('displays the sample-based range without calling the vehicle network', async () => {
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
          return 0
        }
        textFieldValue(index: number) {
          return index === 0 ? '0' : '20'
        }
      },
    )
    vi.mocked(getTripConsumptions).mockReturnValue([
      { date: now - 1, distance: 100, consumption: 20, tempC: 0 },
      { date: now - 2, distance: 100, consumption: 25, tempC: 0 },
      { date: now - 3, distance: 100, consumption: 30, tempC: 0 },
    ])
    const getStatus = vi.fn()
    const bl = {
      getCachedStatus: () => ({ status: { lastRemoteStatusCheck: now, soc: 80 } }),
      getStatus,
    } as unknown as Parameters<typeof showPersonalRange>[0]
    await showPersonalRange(bl)
    const message = vi.mocked(OK).mock.calls[0]?.[1]?.message
    expect(message).toContain('innovation.twinResult')
    expect(message).toContain('"count":3')
    expect(message).toContain('innovation.twinWarning')
    expect(getStatus).not.toHaveBeenCalled()
  })
})

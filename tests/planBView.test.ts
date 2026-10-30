import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadTripPlanner } from '../src/tripView'
import { OK, quickOptions, textInput } from '../src/lib/scriptable-utils'
import { planTripAlternatives } from '../src/lib/tripPlanner'

vi.mock('../src/config', () => ({ getConfig: () => ({}), getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }) }))
vi.mock('../src/lib/i18n', () => ({ getLocale: () => 'en-CA', t: (key: string) => key }))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn(), textInput: vi.fn() }))
vi.mock('../src/lib/tripPlanner', () => ({
  geocodeDestination: vi.fn(async () => ({ name: 'Destination', latitude: 1, longitude: 2 })),
  planTripAlternatives: vi.fn(),
  describeTripPlan: () => 'plan details',
  describeTripComparison: () => 'comparison',
  getMapsUrl: () => 'https://example.com',
  scheduleBatteryPreconditionReminders: vi.fn(),
  estimateChargingMinutes: () => 10,
  canEstimateTripCharging: () => true,
}))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('backup charger scenario', () => {
  it('excludes the selected site and displays alternatives without navigation or vehicle commands', async () => {
    const site = { name: 'A', city: 'City', latitude: 1, longitude: 1 }
    const plan = { stops: [{ site }], incomplete: false, statusFresh: true }
    vi.mocked(textInput).mockResolvedValue('Destination')
    vi.mocked(quickOptions).mockResolvedValueOnce('planB').mockResolvedValueOnce(0)
    vi.mocked(planTripAlternatives)
      .mockResolvedValueOnce([plan] as never)
      .mockResolvedValueOnce([plan] as never)
    const getStatus = vi.fn()
    const open = vi.fn()
    vi.stubGlobal('Safari', { open })
    const bl = { getCachedStatus: () => ({ status: {} }), getStatus } as unknown as Parameters<
      typeof loadTripPlanner
    >[0]
    await loadTripPlanner(bl)
    expect(vi.mocked(planTripAlternatives).mock.calls[1]?.[3]).toEqual([site])
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('planB.warning')
    expect(getStatus).not.toHaveBeenCalled()
    expect(open).not.toHaveBeenCalled()
  })
})

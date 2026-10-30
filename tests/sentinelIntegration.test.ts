import { afterEach, describe, expect, it, vi } from 'vitest'
import { runSentinel } from '../src/lib/sentinel'
import type { Config } from '../src/config'
import type { Status } from '../src/lib/bluelink-regions/base'

vi.mock('../src/config', () => ({ getGeofenceConfig: () => ({ sentinelEnabled: true, distanceMeters: 100 }) }))
vi.mock('../src/lib/i18n', () => ({ t: (key: string) => key }))
vi.mock('../src/lib/location', () => ({
  getPhonePosition: async () => ({ latitude: 45, longitude: -73 }),
  distanceInMetres: () => 500,
}))
vi.mock('../src/lib/geofence', () => ({ getParkedPosition: () => undefined }))
vi.mock('../src/lib/format', () => ({ formatDistance: () => '', getVehicleDistanceUnit: () => 'km' }))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('sentinel door integration', () => {
  it('alerts once per vehicle and ignores stale or missing warning data', async () => {
    const now = 1_000_000_000
    vi.useFakeTimers()
    vi.setSystemTime(now)
    const values = new Map<string, string>()
    const alerts: string[] = []
    vi.stubGlobal('Script', { name: () => 'test' })
    vi.stubGlobal('Keychain', {
      contains: (key: string) => values.has(key),
      get: (key: string) => values.get(key),
      set: (key: string, value: string) => values.set(key, value),
    })
    vi.stubGlobal(
      'Notification',
      class {
        body = ''
        async schedule() {
          alerts.push(this.body)
        }
      },
    )
    const status = (id: string, time: number, warnings: unknown) =>
      ({
        car: { id },
        status: {
          lastRemoteStatusCheck: time,
          locked: true,
          odometer: 0,
          location: { latitude: 45, longitude: -73 },
          warnings,
        },
      }) as Status
    const config = {} as Config
    await runSentinel(config, status('car-a', now, { doorOpen: true }))
    await runSentinel(config, status('car-a', now, { doorOpen: true }))
    await runSentinel(config, status('car-b', now, { doorOpen: true }))
    await runSentinel(config, status('car-c', now - 3600001, { doorOpen: true }))
    await runSentinel(config, status('car-d', now, undefined))
    expect(alerts).toEqual(['sentinel.doorOpen', 'sentinel.doorOpen'])
  })
})

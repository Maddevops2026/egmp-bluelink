import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  canEstimateTripCharging,
  describeTripComparison,
  describeTripPlan,
  planTripAlternatives,
  type TripPlan,
} from '../src/lib/tripPlanner'
import type { Config } from '../src/config'
import type { Status } from '../src/lib/bluelink-regions/base'
import { getFastChargers } from '../src/lib/chargers'
import { distanceInMetres } from '../src/lib/location'

vi.mock('../src/config', () => ({
  getWinterConfig: () => ({ coldThresholdC: -5 }),
  getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }),
}))
vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'en-CA',
  getLanguage: () => 'en',
  t: (key: string, params?: Record<string, unknown>) => `${key}${params ? JSON.stringify(params) : ''}`,
}))
vi.mock('../src/lib/chargers', () => ({ getFastChargers: vi.fn().mockResolvedValue([]) }))
vi.mock('../src/lib/location', () => ({ distanceInMetres: vi.fn(() => 1000), getPhonePosition: vi.fn() }))
vi.mock('../src/lib/weather', () => ({ getWeather: vi.fn().mockResolvedValue(undefined) }))
vi.mock('../src/lib/format', () => ({ getVehicleDistanceUnit: () => 'km' }))

afterEach(() => vi.unstubAllGlobals())

describe('trip alternatives', () => {
  it('compares supplied alternatives and does not claim an incomplete plan needs no charging', async () => {
    const urls: string[] = []
    vi.stubGlobal(
      'Request',
      class {
        timeoutInterval = 0
        constructor(url: string) {
          urls.push(url)
        }
        async loadJSON() {
          return {
            routes: [50000, 250000].map((distance) => ({
              distance,
              duration: 3600,
              geometry: {
                coordinates: [
                  [-73, 45],
                  [-72, 46],
                ],
              },
            })),
          }
        }
      },
    )
    const config = { distanceUnit: 'km' } as Config
    const status = { status: { soc: 50, range: 100, location: { latitude: 45, longitude: -73 } } } as unknown as Status
    const plans = await planTripAlternatives(config, status, { name: 'Destination', latitude: 46, longitude: -72 })
    expect(urls[0]).toContain('alternatives=true')
    expect(plans).toHaveLength(2)
    expect(plans[0]?.incomplete).toBe(false)
    expect(plans[1]?.incomplete).toBe(true)
    const description = describeTripPlan(config, plans[1]!)
    expect(description).toContain('trip.incomplete')
    expect(description).not.toContain('trip.noStop')
    expect(description).not.toContain('trip.arrival')
    const comparison = describeTripComparison(config, plans)
    expect(comparison).toContain('trip.weatherUnknown')
    expect(comparison).toContain('trip.compareDisclaimer')
  })

  it('displays published prices without inventing charging time for missing power', () => {
    const config = { distanceUnit: 'km' } as Config
    const plan: TripPlan = {
      destination: { name: 'Destination', latitude: 46, longitude: -72 },
      distanceKm: 200,
      durationMinutes: 120,
      stops: [
        {
          site: {
            name: 'Station',
            city: 'City',
            address: '',
            latitude: 45,
            longitude: -73,
            maxPowerKw: 0,
            chargers: 1,
            pricing: 'variable rate',
          },
          distanceKm: 100,
          minutesFromStart: 60,
          arrivalSoc: 20,
        },
      ],
      arrivalSoc: 30,
      incomplete: false,
      coldReserve: false,
      statusFresh: true,
      weatherAvailable: true,
    }
    expect(canEstimateTripCharging(plan, 75)).toBe(false)
    expect(describeTripComparison(config, [plan])).toContain('Station: variable rate')
    expect(describeTripComparison(config, [plan])).toContain('trip.timeUnknown')
    plan.stops[0]!.site.maxPowerKw = 100
    expect(canEstimateTripCharging(plan, 75)).toBe(true)
  })

  it('replans with the chosen station excluded and can report an incomplete scenario', async () => {
    vi.stubGlobal(
      'Request',
      class {
        timeoutInterval = 0
        async loadJSON() {
          return {
            routes: [
              {
                distance: 120000,
                duration: 7200,
                geometry: { coordinates: [0, 15, 30, 45, 60, 75, 90, 105, 120].map((longitude) => [longitude, 0]) },
              },
            ],
          }
        }
      },
    )
    vi.mocked(distanceInMetres).mockImplementation(
      (first, second) => Math.abs(first.longitude - second.longitude) * 1000,
    )
    const site = (name: string, longitude: number, maxPowerKw: number) => ({
      name,
      city: 'City',
      address: '',
      latitude: 0,
      longitude,
      maxPowerKw,
      chargers: 1,
      pricing: '',
    })
    const first = site('A', 30, 150)
    const second = site('B', 31, 100)
    const later = site('C', 90, 100)
    vi.mocked(getFastChargers).mockResolvedValue([first, second, later])
    const config = {} as Config
    const status = {
      status: { soc: 70, range: 70, lastRemoteStatusCheck: Date.now(), location: { latitude: 0, longitude: 0 } },
    } as unknown as Status
    const destination = { name: 'Destination', latitude: 0, longitude: 120 }
    const original = (await planTripAlternatives(config, status, destination))[0]!
    expect(original.stops[0]?.site.name).toBe('A')
    const backup = (await planTripAlternatives(config, status, destination, [first]))[0]!
    expect(backup.stops[0]?.site.name).toBe('B')
    expect(backup.stops.some((stop) => stop.site.name === 'A')).toBe(false)
    expect(backup.incomplete).toBe(false)
    const noBackup = (await planTripAlternatives(config, status, destination, [first, second]))[0]!
    expect(noBackup.incomplete).toBe(true)
  })
})

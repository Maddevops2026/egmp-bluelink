import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Config } from '../src/config'
import { collectDayPlanData, geocodeCached, getDayEvents } from '../src/lib/tomorrowPlan'
import { geocodeDestination, getRoutes } from '../src/lib/tripPlanner'
import { straightLineKm } from '../src/lib/tomorrowPlanCalculations'

vi.mock('../src/config', () => ({
  getPreconditionConfig: () => ({ calendars: [] }),
}))
vi.mock('../src/lib/chargingLog', () => ({ readChargingSessions: () => [] }))
vi.mock('../src/lib/ecoCoach', () => ({ getTripConsumptions: () => [] }))
vi.mock('../src/lib/smartCharge', () => ({ computeChargePlan: async () => undefined }))
vi.mock('../src/lib/weather', () => ({}))
vi.mock('../src/lib/i18n', () => ({ t: (key: string) => key, getLocale: () => 'fr-CA' }))
vi.mock('../src/lib/tripPlanner', () => ({
  geocodeDestination: vi.fn(),
  getRoutes: vi.fn(),
}))

const DAY = 86400000
const now = new Date(2026, 11, 16, 21, 0).getTime()
const config = {} as Config
const home = { latitude: 45.5, longitude: -73.6 }
const places: Record<string, { latitude: number; longitude: number }> = {
  'Bureau, Laval': { latitude: 45.6, longitude: -73.75 },
  Longueuil: { latitude: 45.53, longitude: -73.5 },
}

let storage: Map<string, string>

function stubCalendar(events: { title: string; start: number; location?: string; isAllDay?: boolean }[]) {
  vi.stubGlobal('Calendar', { forEvents: async () => [{ title: 'Travail' }] })
  vi.stubGlobal('CalendarEvent', {
    between: async () =>
      events.map((event) => ({
        title: event.title,
        startDate: new Date(event.start),
        location: event.location,
        isAllDay: event.isAllDay || false,
      })),
  })
}

beforeEach(() => {
  storage = new Map()
  vi.stubGlobal('Keychain', {
    contains: (key: string) => storage.has(key),
    get: (key: string) => storage.get(key),
    set: (key: string, value: string) => storage.set(key, value),
    remove: (key: string) => storage.delete(key),
  })
  vi.mocked(geocodeDestination).mockImplementation(async (query: string) =>
    places[query] ? { name: query, ...places[query]! } : undefined,
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('geocodeCached', () => {
  it('geocodes a place once', async () => {
    await geocodeCached('Longueuil', now)
    await geocodeCached('Longueuil', now + 1000)
    expect(geocodeDestination).toHaveBeenCalledTimes(1)
  })
  it('geocodes again after 90 days', async () => {
    await geocodeCached('Longueuil', now - 91 * DAY)
    await geocodeCached('Longueuil', now)
    expect(geocodeDestination).toHaveBeenCalledTimes(2)
  })
  it('keeps 50 places, the oldest is evicted', async () => {
    vi.mocked(geocodeDestination).mockImplementation(async (query: string) => ({
      name: query,
      latitude: 45,
      longitude: -73,
    }))
    for (let index = 0; index < 51; index++) await geocodeCached(`place ${index}`, now + index)
    const cache = JSON.parse(storage.get('egmp-bluelink-tomorrow-geocache')!)
    expect(Object.keys(cache)).toHaveLength(50)
    expect(cache['place 0']).toBeUndefined()
    expect(cache['place 50']).toBeDefined()
  })
})

describe('getDayEvents', () => {
  it('returns nothing when the calendar cannot be read', async () => {
    vi.stubGlobal('Calendar', {
      forEvents: async () => {
        throw new Error('denied')
      },
    })
    await expect(getDayEvents(config, now)).resolves.toEqual([])
  })
  it('keeps the timed events with a location of the first day that has some', async () => {
    const tomorrow = new Date(2026, 11, 17, 8, 0).getTime()
    stubCalendar([
      { title: 'Vacances', start: tomorrow, location: 'Québec', isAllDay: true },
      { title: 'Appel', start: tomorrow + 3600000 },
      { title: 'Réunion', start: tomorrow + 7200000, location: 'Bureau\nLaval' },
      { title: 'Plus tard', start: new Date(2026, 11, 18, 7, 0).getTime(), location: 'Longueuil' },
    ])
    const events = await getDayEvents(config, now)
    expect(events).toEqual([{ title: 'Réunion', start: tomorrow + 7200000, location: 'Bureau, Laval' }])
  })
})

describe('collectDayPlanData', () => {
  const tomorrow = new Date(2026, 11, 17, 8, 0).getTime()
  it('adds up the road distance of each leg', async () => {
    stubCalendar([
      { title: 'A', start: tomorrow, location: 'Bureau\nLaval' },
      { title: 'B', start: tomorrow + 4 * 3600000, location: 'Longueuil' },
    ])
    vi.mocked(getRoutes)
      .mockResolvedValueOnce([{ distanceKm: 20, durationMinutes: 20, points: [] }])
      .mockResolvedValueOnce([{ distanceKm: 25, durationMinutes: 25, points: [] }])
      .mockResolvedValueOnce([{ distanceKm: 10, durationMinutes: 12, points: [] }])
    const data = await collectDayPlanData(config, home, now)
    expect(data.legsKm).toEqual([20, 25, 10])
    expect(data.totalKm).toBe(55)
    expect(data.usedFallback).toBe(false)
    expect(data.firstDeparture).toBe(tomorrow)
  })
  it('falls back to a straight line when no route can be computed', async () => {
    stubCalendar([{ title: 'A', start: tomorrow, location: 'Longueuil' }])
    vi.mocked(getRoutes).mockRejectedValue(new Error('offline'))
    const data = await collectDayPlanData(config, home, now)
    expect(data.usedFallback).toBe(true)
    expect(data.totalKm).toBeCloseTo(straightLineKm(home, places['Longueuil']!) * 1.3 * 2)
  })
  it('lists the locations it cannot find', async () => {
    stubCalendar([
      { title: 'A', start: tomorrow, location: 'Nulle part' },
      { title: 'B', start: tomorrow + 3600000, location: 'Longueuil' },
    ])
    vi.mocked(getRoutes).mockResolvedValue([{ distanceKm: 12, durationMinutes: 15, points: [] }])
    const data = await collectDayPlanData(config, home, now)
    expect(data.unrecognized).toEqual(['Nulle part'])
    expect(data.events.map((event) => event.title)).toEqual(['B'])
    expect(data.legsKm).toHaveLength(2)
  })
})

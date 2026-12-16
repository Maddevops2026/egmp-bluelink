import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Config } from '../src/config'
import type { Status } from '../src/lib/bluelink-regions/base'
import { getTomorrowPlanConfig } from '../src/config'
import { getTripConsumptions } from '../src/lib/ecoCoach'
import { computeChargePlan } from '../src/lib/smartCharge'
import { computeTomorrowPlan, runTomorrowPlanCheck } from '../src/lib/tomorrowPlan'
import { geocodeDestination, getRoutes } from '../src/lib/tripPlanner'

vi.mock('../src/config', () => ({
  getPreconditionConfig: () => ({ calendars: [] }),
  getSmartChargeConfig: () => ({ home: { latitude: 45.5, longitude: -73.6 }, homeChargerKw: 7.2 }),
  getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }),
  getTomorrowPlanConfig: vi.fn(),
}))
vi.mock('../src/lib/format', () => ({ getVehicleDistanceUnit: () => 'km' }))
vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'fr-CA',
  t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key),
}))
vi.mock('../src/lib/chargingLog', () => ({ readChargingSessions: () => [] }))
vi.mock('../src/lib/ecoCoach', () => ({ getTripConsumptions: vi.fn() }))
vi.mock('../src/lib/smartCharge', () => ({ computeChargePlan: vi.fn() }))
vi.mock('../src/lib/weather', () => ({
  getWeather: async () => ({ currentC: -12, hourly: [], fetchedAt: 0, latitude: 0, longitude: 0 }),
  getTemperatureAt: () => -12,
  formatTemperature: () => '-12 °C',
}))
vi.mock('../src/lib/tripPlanner', () => ({ geocodeDestination: vi.fn(), getRoutes: vi.fn() }))

const DAY = 86400000
const now = new Date(2026, 11, 16, 21, 30).getTime()
const tomorrow = new Date(2026, 11, 17, 8, 0).getTime()
const config = { tempType: 'C' } as Config
const status = {
  status: {
    lastRemoteStatusCheck: now - 10 * 60000,
    soc: 50,
    range: 200,
    chargeLimit: { acPercent: 80, dcPercent: 80 },
  },
} as unknown as Status
const settings = { enabled: true, mode: 'notify', reservePercent: 15, summaryHour: 21 }
const history = [-11, -12, -13].map((tempC) => ({ date: now - 5 * DAY, distance: 60, consumption: 25, tempC }))

let storage: Map<string, string>
let scheduled: { title: string; body: string }[]

function stubCalendar(events: { title: string; start: number; location: string }[]) {
  vi.stubGlobal('Calendar', { forEvents: async () => [{ title: 'Travail' }] })
  vi.stubGlobal('CalendarEvent', {
    between: async () =>
      events.map((event) => ({ ...event, startDate: new Date(event.start), isAllDay: false, start: undefined })),
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now)
  storage = new Map()
  scheduled = []
  vi.stubGlobal('Keychain', {
    contains: (key: string) => storage.has(key),
    get: (key: string) => storage.get(key),
    set: (key: string, value: string) => storage.set(key, value),
    remove: (key: string) => storage.delete(key),
  })
  vi.stubGlobal('Script', { name: () => 'egmp bluelink' })
  vi.stubGlobal(
    'Notification',
    class {
      title = ''
      body = ''
      threadIdentifier = ''
      scriptName = ''
      async schedule() {
        scheduled.push({ title: this.title, body: this.body })
      }
    },
  )
  vi.mocked(getTomorrowPlanConfig).mockReturnValue(settings as ReturnType<typeof getTomorrowPlanConfig>)
  vi.mocked(geocodeDestination).mockImplementation(async (query: string) =>
    query === 'Nulle part' ? undefined : { name: query, latitude: 45.6, longitude: -73.7 },
  )
  vi.mocked(getRoutes)
    .mockResolvedValueOnce([{ distanceKm: 50, durationMinutes: 40, points: [] }])
    .mockResolvedValueOnce([{ distanceKm: 42, durationMinutes: 35, points: [] }])
    .mockResolvedValue([{ distanceKm: 50, durationMinutes: 40, points: [] }])
  vi.mocked(getTripConsumptions).mockReturnValue(history)
  vi.mocked(computeChargePlan).mockResolvedValue({
    start: new Date(now + 2 * 3600000),
    finish: new Date(now + 4 * 3600000),
    departure: new Date(tomorrow),
    target: 65,
    hours: 2,
  })
  stubCalendar([
    { title: 'A', start: tomorrow, location: 'Laval' },
    { title: 'B', start: tomorrow + 4 * 3600000, location: 'Longueuil' },
  ])
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  vi.mocked(getRoutes).mockReset()
})

describe('computeTomorrowPlan', () => {
  it('recommends a target for the day', async () => {
    const result = await computeTomorrowPlan(config, status, now)
    expect(result).toMatchObject({ target: 65, verdict: 'ok', departure: tomorrow, usualLimit: 80 })
    expect(result.message).toContain('"distance":142')
    expect(result.message).toContain('tomorrow.alreadyOk')
    expect(result.message).toContain('tomorrow.finish')
    expect(result.message).toContain('tomorrow.disclaimer')
    expect(computeChargePlan).toHaveBeenCalledWith(config, status, 65)
  })
  it('gives no target without history and with old car data', async () => {
    vi.mocked(getTripConsumptions).mockReturnValue([])
    const old = { status: { ...status.status, lastRemoteStatusCheck: now - 2 * 3600000 } } as Status
    const result = await computeTomorrowPlan(config, old, now)
    expect(result.target).toBeUndefined()
    expect(result.message).toContain('tomorrow.unknown')
  })
  it('gives no target when the state of charge is not usable', async () => {
    vi.mocked(getTripConsumptions).mockReturnValue([])
    const broken = { status: { ...status.status, soc: NaN } } as Status
    const result = await computeTomorrowPlan(config, broken, now)
    expect(result.target).toBeUndefined()
    expect(result.message).toContain('tomorrow.unknown')
  })
  it('says when there is no trip', async () => {
    stubCalendar([])
    const result = await computeTomorrowPlan(config, status, now)
    expect(result.target).toBeUndefined()
    expect(result.message).toContain('tomorrow.noTrips')
  })
  it('lists the locations it cannot find', async () => {
    stubCalendar([
      { title: 'A', start: tomorrow, location: 'Nulle part' },
      { title: 'B', start: tomorrow + 3600000, location: 'Longueuil' },
    ])
    const result = await computeTomorrowPlan(config, status, now)
    expect(result.message).toContain('tomorrow.unrecognized')
    expect(result.message).toContain('Nulle part')
  })
  it('says when a distance is a straight line', async () => {
    vi.mocked(getRoutes).mockReset().mockResolvedValue([])
    const result = await computeTomorrowPlan(config, status, now)
    expect(result.message).toContain('tomorrow.fallback')
  })
  it('asks for a fast charge when one charge is not enough', async () => {
    vi.mocked(getRoutes)
      .mockReset()
      .mockResolvedValue([{ distanceKm: 200, durationMinutes: 120, points: [] }])
    const result = await computeTomorrowPlan(config, status, now)
    expect(result.verdict).toBe('needsFastCharge')
    expect(result.message).toContain('tomorrow.needsFastCharge')
  })
})

describe('runTomorrowPlanCheck', () => {
  it('does nothing when it is off', async () => {
    vi.mocked(getTomorrowPlanConfig).mockReturnValue({ ...settings, enabled: false } as never)
    expect(await runTomorrowPlanCheck(config, status, false)).toBe('')
    expect(scheduled).toHaveLength(0)
  })
  it('waits for the summary hour', async () => {
    vi.mocked(getTomorrowPlanConfig).mockReturnValue({ ...settings, summaryHour: 23 } as never)
    expect(await runTomorrowPlanCheck(config, status, false)).toBe('')
    expect(scheduled).toHaveLength(0)
  })
  it('sends one notification a day', async () => {
    expect(await runTomorrowPlanCheck(config, status, false)).toContain('tomorrow.summary')
    expect(await runTomorrowPlanCheck(config, status, false)).toBe('')
    expect(scheduled).toHaveLength(1)
    expect(scheduled[0]!.title).toBe('tomorrow.title')
  })
  it('always answers when asked, without a notification', async () => {
    vi.mocked(getTomorrowPlanConfig).mockReturnValue({ ...settings, enabled: false } as never)
    expect(await runTomorrowPlanCheck(config, status, true)).toContain('tomorrow.summary')
    expect(scheduled).toHaveLength(0)
  })
})

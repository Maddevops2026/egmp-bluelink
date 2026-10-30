import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDepartureAdvice } from '../src/lib/departureAdvice'
import type { Config } from '../src/config'
import type { Status } from '../src/lib/bluelink-regions/base'
import { getNextCalendarDeparture } from '../src/lib/precondition'
import { getWeather } from '../src/lib/weather'

vi.mock('../src/config', () => ({
  getSmartChargeConfig: () => ({ departureHour: 7, homeChargerKw: 7.2 }),
  getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }),
}))
vi.mock('../src/lib/format', () => ({ getVehicleDistanceUnit: () => 'km' }))
vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'en-CA',
  t: (key: string) => key,
}))
vi.mock('../src/lib/precondition', () => ({
  getNextCalendarDeparture: vi.fn(),
  getPreconditionLead: () => ({ mode: 'warm', leadMinutes: 20 }),
}))
vi.mock('../src/lib/weather', () => ({
  getWeather: vi.fn(),
  formatTemperature: () => '-10 °C',
}))

const now = Date.UTC(2026, 9, 30, 12)
const config = { tempType: 'C' } as Config
const status = {
  status: { lastRemoteStatusCheck: now, soc: 50, range: 300, chargeLimit: { acPercent: 80 } },
} as Status

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('getDepartureAdvice', () => {
  it('combines a calendar departure, forecast and estimates without a vehicle client', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(now)
    const departure = now + 4 * 60 * 60 * 1000
    vi.mocked(getNextCalendarDeparture).mockResolvedValue({
      key: 'event',
      title: '',
      start: new Date(departure),
      manual: false,
    })
    vi.mocked(getWeather).mockResolvedValue({
      currentC: -10,
      hourly: [{ time: departure, tempC: -10 }],
      fetchedAt: now,
      latitude: 0,
      longitude: 0,
    })
    const result = await getDepartureAdvice(config, status, 200)
    expect(result).toContain('departureAdvice.calendar')
    expect(result).toContain('radar.fresh')
    expect(result).toContain('departureAdvice.rangeEnough')
    expect(result).toContain('departureAdvice.chargePossible')
    expect(result).toContain('departureAdvice.warm')
    expect(result).toContain('departureAdvice.disclaimer')
  })

  it('falls back safely when the calendar is unavailable and weather and status are old', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(now)
    vi.mocked(getNextCalendarDeparture).mockRejectedValue(new Error('calendar unavailable'))
    vi.mocked(getWeather).mockResolvedValue({
      currentC: -10,
      hourly: [{ time: now, tempC: -10 }],
      fetchedAt: now - 4 * 60 * 60 * 1000,
      latitude: 0,
      longitude: 0,
    })
    const result = await getDepartureAdvice(
      config,
      {
        ...status,
        status: { ...status.status, lastRemoteStatusCheck: now - 2 * 60 * 60 * 1000 },
      },
      200,
    )
    expect(result).toContain('departureAdvice.fixed')
    expect(result).toContain('departureAdvice.stale')
    expect(result).toContain('radar.stale')
    expect(result).toContain('departureAdvice.rangeUnknown')
    expect(result).toContain('departureAdvice.chargeUnknown')
    expect(result).toContain('departureAdvice.weatherUnknown')
    expect(result).not.toContain('departureAdvice.rangeEnough')
  })
})

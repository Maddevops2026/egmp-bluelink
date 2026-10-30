import { describe, expect, it } from 'vitest'
import {
  createHomeSnapshot,
  estimatePersonalRange,
  mergeChargerReports,
  isHomeSnapshotRequest,
  parseChargerReports,
  type DrivingSample,
} from '../src/lib/innovation'

const now = Date.UTC(2026, 9, 30)
const day = 86400000

describe('personal range twin', () => {
  const samples: DrivingSample[] = [
    { date: now - day, distance: 100, consumption: 20, tempC: 0 },
    { date: now - 2 * day, distance: 100, consumption: 25, tempC: 3 },
    { date: now - 3 * day, distance: 100, consumption: 30, tempC: -4 },
  ]
  it('uses the observed extrema and current battery reserve', () => {
    expect(estimatePersonalRange(samples, 0, 80, 20, 75, now)).toEqual({ min: 150, max: 225, count: 3 })
    expect(estimatePersonalRange(samples, 0, 20, 30, 75, now)).toEqual({ min: 0, max: 0, count: 3 })
  })
  it('rejects insufficient, old, missing-temperature, future and invalid data', () => {
    expect(estimatePersonalRange(samples.slice(1), 0, 80, 20, 75, now)).toBeUndefined()
    for (const sample of [
      { ...samples[0]!, date: now - 181 * day },
      { ...samples[0]!, date: now + 1 },
      { ...samples[0]!, tempC: undefined },
      { ...samples[0]!, tempC: 6 },
      { ...samples[0]!, consumption: Infinity },
    ]) {
      expect(estimatePersonalRange([sample, ...samples.slice(1)], 0, 80, 20, 75, now)).toBeUndefined()
    }
    expect(estimatePersonalRange(samples, 0, NaN, 20, 75, now)).toBeUndefined()
    expect(estimatePersonalRange(samples, 0, 80, 20, 0, now)).toBeUndefined()
  })
})

describe('peer charger report format', () => {
  const report = { site: 'Public station, Montréal', status: 'occupied', observedAt: now - 1000 }
  it('validates, removes unknown fields and deduplicates explicitly imported reports', () => {
    const parsed = parseChargerReports(JSON.stringify({ version: 1, reports: [{ ...report, vin: 'SECRET' }] }), now)!
    expect(parsed).toEqual([report])
    expect(mergeChargerReports(parsed, parsed, now)).toEqual([report])
  })
  it('rejects bad versions, unsafe timestamps, malformed names and mixed invalid batches', () => {
    for (const payload of [
      { version: 2, reports: [report] },
      { version: 1, reports: [{ ...report, observedAt: now + 1 }] },
      { version: 1, reports: [{ ...report, observedAt: now - 31 * day }] },
      { version: 1, reports: [{ ...report, site: 'a\nb' }] },
      { version: 1, reports: [report, { ...report, status: 'unknown' }] },
    ])
      expect(parseChargerReports(JSON.stringify(payload), now)).toBeUndefined()
    expect(parseChargerReports('broken', now)).toBeUndefined()
  })
})

describe('home automation snapshot', () => {
  const status = {
    lastRemoteStatusCheck: now,
    soc: 70,
    range: 300,
    isCharging: true,
    isPluggedIn: true,
    vin: 'SECRET',
    location: 'SECRET-LOCATION',
  }
  it('whitelists data with explicit freshness and omits identifiers', () => {
    const payload = createHomeSnapshot(status, 'km', now)
    expect(payload).toMatchObject({
      schema: 'egmp-status-v1',
      stale: false,
      batteryPercent: 70,
      range: 300,
      charging: true,
      distanceUnit: 'km',
    })
    expect(JSON.stringify(payload)).not.toContain('SECRET')
  })
  it('only accepts the two exact snapshot shortcut parameters', () => {
    expect(isHomeSnapshotRequest('domotique json')).toBe(true)
    expect(isHomeSnapshotRequest('home assistant json')).toBe(true)
    expect(isHomeSnapshotRequest('domotique json unlock')).toBe(false)
  })
  it('removes stale or invalid values instead of presenting them as current', () => {
    expect(createHomeSnapshot(status, 'km', now + 3600001)).toMatchObject({
      stale: true,
      batteryPercent: null,
      range: null,
      charging: null,
      pluggedIn: null,
    })
    expect(createHomeSnapshot({ ...status, lastRemoteStatusCheck: now + 1 }, 'km', now)).toMatchObject({
      stale: true,
      observedAt: null,
      batteryPercent: null,
    })
    expect(createHomeSnapshot({ ...status, soc: 101, range: NaN }, 'km', now)).toMatchObject({
      stale: false,
      batteryPercent: null,
      range: null,
    })
  })
})

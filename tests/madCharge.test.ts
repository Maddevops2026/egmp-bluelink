import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getFastChargers,
  getMadChargeCatalog,
  nearbyChargers,
  parseAfDcCatalog,
  parseFastChargers,
} from '../src/lib/chargers'

const ccs = { port_count: 1, power_kw: 150 }
const nacs = { port_count: 1, power_kw: 250 }
const fake = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  country: 'CA',
  state: 'QC',
  status_code: 'E',
  access_code: 'public',
  restricted_access: false,
  ev_dc_fast_num: 1,
  latitude: 45.5 + id / 100,
  longitude: -73.5,
  station_name: 'Site ' + id,
  ev_network: 'FLO',
  ev_charging_units: [{ charging_level: 'dc_fast', connectors: { J1772COMBO: ccs } }],
  ...extra,
})
const raw = (...fuel_stations: unknown[]) => ({ total_results: fuel_stations.length, fuel_stations })
const fallbackCsv =
  'Nom du parc,Adresse,Ville,Province,Niveau de recharge,Latitude,Longitude,Coût,Mode de tarification,Puissance (kW)\nTest,100 rue Test,Test,QC,BRCC,45.5,-73.5,13,par heure,100'
let storage: Map<string, string>
let response: unknown
let fail = false
let requests: string[]

beforeEach(() => {
  storage = new Map()
  response = raw(fake(1))
  requests = []
  fail = false
  vi.stubGlobal('FileManager', {
    local: () => ({
      libraryDirectory: () => '/library',
      joinPath: (a: string, b: string) => a + '/' + b,
      fileExists: (p: string) => storage.has(p),
      readString: (p: string) => storage.get(p),
      writeString: (p: string, v: string) => storage.set(p, v),
    }),
  })
  vi.stubGlobal(
    'Request',
    class {
      timeoutInterval = 0
      constructor(url: string) {
        requests.push(url)
      }
      async loadJSON() {
        if (fail) throw Error('offline')
        return response
      }
      async loadString() {
        return fallbackCsv
      }
    },
  )
})

describe('MADCharge catalogue', () => {
  it('rejects incomplete, restricted, out-of-province, AC and invalid records; separates compatible power', () => {
    const mixed = fake(2, {
      ev_charging_units: [{ charging_level: 'dc_fast', connectors: { J1772COMBO: ccs, TESLA: nacs } }],
    })
    const tesla = fake(3, { ev_charging_units: [{ charging_level: 'dc_fast', connectors: { TESLA: nacs } }] })
    const ac = fake(4, { ev_charging_units: [{ charging_level: '2', connectors: { TESLA: nacs } }] })
    const sites = parseAfDcCatalog(
      raw(
        fake(1),
        mixed,
        tesla,
        ac,
        fake(5, { restricted_access: true }),
        fake(6, { state: 'ON' }),
        fake(7, { latitude: null }),
        fake(1),
      ),
    )
    expect(sites.map((s) => s.id)).toEqual(['1', '2', '3'])
    expect(sites[1]?.maxPowerKw).toBe(150)
    expect(sites[1]?.connectorPowerKw).toEqual({ CCS: 150, NACS: 250 })
    expect(parseAfDcCatalog({ total_results: 2, fuel_stations: [fake(1)] })).toEqual([])
    const catalog = { sites, source: 'afdc' as const, stale: false }
    expect(nearbyChargers(catalog, { latitude: 45.5, longitude: -73.5 }, 'CCS').map((s) => s.site.id)).toEqual([
      '1',
      '2',
    ])
    expect(nearbyChargers(catalog, { latitude: 45.5, longitude: -73.5 }, 'NACS', 250).map((s) => s.site.id)).toEqual([
      '2',
      '3',
    ])
  })
  it('does not invent unknown power and excludes it from power filters', () => {
    const sites = parseAfDcCatalog(
      raw(
        fake(1, {
          ev_charging_units: [
            { charging_level: 'dc_fast', connectors: { J1772COMBO: { port_count: 1, power_kw: null } } },
          ],
        }),
      ),
    )
    const c = { sites, source: 'afdc' as const, stale: false }
    expect(sites[0]?.maxPowerKw).toBe(0)
    expect(nearbyChargers(c, { latitude: 45.5, longitude: -73.5 }, 'CCS', 50)).toHaveLength(0)
  })
  it('uses one province-only download, caches it, and automatic routing excludes NACS-only', async () => {
    response = raw(
      fake(1),
      fake(2, { ev_charging_units: [{ charging_level: 'dc_fast', connectors: { TESLA: nacs } }] }),
    )
    expect((await getMadChargeCatalog()).sites).toHaveLength(2)
    expect((await getFastChargers()).map((s) => s.id)).toEqual(['1'])
    expect(requests).toHaveLength(1)
    expect(requests[0]).toContain('country=CA&state=QC')
    expect(requests[0]).not.toMatch(/latitude|longitude|vin|token/i)
  })
  it('retains a valid stale AFDC cache when the network or quota fails', async () => {
    await getMadChargeCatalog()
    for (const [path, json] of storage) {
      const c = JSON.parse(json)
      c.fetchedAt = Date.now() - 8 * 86400000
      storage.set(path, JSON.stringify(c))
    }
    fail = true
    const c = await getMadChargeCatalog()
    expect(c.source).toBe('afdc')
    expect(c.stale).toBe(true)
    expect(c.sites).toHaveLength(1)
  })
  it('uses labelled legacy CSV fallback only if no AFDC data is usable', async () => {
    fail = true
    const c = await getMadChargeCatalog()
    expect(c.source).toBe('circuit')
    expect(c.stale).toBe(true)
    expect(c.sites[0]?.network).toBe('Circuit électrique')
    expect(c.sites[0]?.connectorPowerKw).toBeUndefined()
    expect(await getFastChargers()).toEqual([])
    expect(nearbyChargers(c, { latitude: 45.5, longitude: -73.5 }, 'NACS')).toEqual([])
    expect(parseFastChargers(fallbackCsv.replace(',QC,', ',ON,'))).toEqual([])
  })
})

it('does not trust a corrupted cached CCS power', async () => {
  await getMadChargeCatalog()
  for (const [path, json] of storage) {
    const c = JSON.parse(json)
    c.sites[0].maxPowerKw = 99999
    storage.set(path, JSON.stringify(c))
  }
  fail = true
  expect(await getFastChargers()).toEqual([])
})

it('rejects a malformed cached city before a local search', async () => {
  await getMadChargeCatalog()
  for (const [path, json] of storage) {
    const c = JSON.parse(json)
    c.sites[0].city = null
    storage.set(path, JSON.stringify(c))
  }
  fail = true
  const catalog = await getMadChargeCatalog()
  expect(catalog.source).toBe('circuit')
})

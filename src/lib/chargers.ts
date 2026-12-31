/**
 * Public DC fast chargers from the Circuit électrique open data (Québec's largest public network).
 *
 * Source: https://data.lecircuitelectrique.com/stations/export_sites_fr.csv (listed on Données Québec, no key).
 * Only DC fast chargers ("BRCC") are kept, grouped per site, and cached a week in a local file.
 * MADCharge adds the AFDC/NLR Québec catalogue; the CSV remains a labelled fallback.
 */

import { distanceInMetres } from './location'

const CIRCUIT_ELECTRIQUE_CSV = 'https://data.lecircuitelectrique.com/stations/export_sites_fr.csv'
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000 // 1 week
const REQUEST_TIMEOUT_SECONDS = 20

export interface FastChargerSite {
  name: string
  address: string
  city: string
  latitude: number
  longitude: number
  /** Highest power of the site's chargers (kW) */
  maxPowerKw: number
  /** Number of fast chargers at the site */
  chargers: number
  /** Pricing as published (ex: "par palier (à partir de) 13.8") */
  pricing: string
  /** Optional provenance, absent in older callers and fixtures. */
  network?: string
  source?: 'afdc' | 'circuit'
  connectorPowerKw?: { CCS?: number; NACS?: number }
  id?: string
  catalogStale?: boolean
}

function getCachePath(): string {
  const fm = FileManager.local()
  return fm.joinPath(fm.libraryDirectory(), 'egmp-bluelink-fast-chargers-qc-v2.json')
}

/**
 * Parses one CSV line (comma separated, double quoted values, "" for a quote inside a value).
 * @param line - CSV line
 * @returns The values
 */
export function parseCsvLine(line: string): string[] {
  const values: string[] = []
  let current = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        quoted = !quoted
      }
    } else if (char === ',' && !quoted) {
      values.push(current)
      current = ''
    } else {
      current += char
    }
  }
  values.push(current)
  return values
}

/**
 * Builds the fast charger sites from the Circuit électrique CSV export.
 * @param csv - CSV text
 * @returns One entry per site with at least one DC fast charger
 */
export function parseFastChargers(csv: string): FastChargerSite[] {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim().length > 0)
  const header = parseCsvLine(lines[0] || '')
  const column = (name: string) => header.indexOf(name)
  const iSite = column('Nom du parc')
  const iAddress = column('Adresse')
  const iCity = column('Ville')
  const iProvince = column('Province')
  const iLevel = column('Niveau de recharge')
  const iLat = column('Latitude')
  const iLon = column('Longitude')
  const iCost = column('Coût')
  const iMode = column('Mode de tarification')
  const iPower = column('Puissance (kW)')
  const sites: Record<string, FastChargerSite> = {}
  for (const line of lines.slice(1)) {
    const row = parseCsvLine(line)
    if (row[iLevel] !== 'BRCC' || row[iProvince] !== 'QC') continue // BRCC = borne de recharge rapide (DC)
    const latitude = Number(row[iLat])
    const longitude = Number(row[iLon])
    if (!row[iLat]?.trim() || !row[iLon]?.trim() || !validPosition(latitude, longitude)) continue
    const key = `${row[iSite]}|${latitude.toFixed(4)},${longitude.toFixed(4)}`
    const power = Number(row[iPower]) || 0
    const site = sites[key]
    if (site) {
      site.chargers++
      site.maxPowerKw = Math.max(site.maxPowerKw, power)
    } else {
      sites[key] = {
        name: row[iSite] || '',
        address: row[iAddress] || '',
        city: row[iCity] || '',
        latitude,
        longitude,
        maxPowerKw: power,
        chargers: 1,
        pricing: [row[iMode], row[iCost]].filter(Boolean).join(' '),
      }
    }
  }
  return Object.values(sites)
}

/**
 * Fast charger sites, downloaded at most once a week. Never throws.
 * @returns The sites - the cached list (possibly old) when the download fails, or an empty list
 */
async function getCircuitFastChargers(): Promise<FastChargerSite[]> {
  const fm = FileManager.local()
  const path = getCachePath()
  let cache: { fetchedAt: number; sites: FastChargerSite[] } | undefined
  try {
    if (fm.fileExists(path)) cache = JSON.parse(fm.readString(path))
  } catch (_error) {
    cache = undefined
  }
  if (cache && cache.fetchedAt + CACHE_TTL > Date.now()) return cache.sites
  try {
    const request = new Request(CIRCUIT_ELECTRIQUE_CSV)
    request.timeoutInterval = REQUEST_TIMEOUT_SECONDS
    const sites = parseFastChargers(await request.loadString())
    if (sites.length === 0) return cache ? cache.sites : []
    fm.writeString(path, JSON.stringify({ fetchedAt: Date.now(), sites }))
    return sites
  } catch (_error) {
    return cache ? cache.sites : []
  }
}

// Public, province-wide request. No VIN, user location, status or Bluelink token leaves the device.
const AFDC_URL =
  'https://developer.nlr.gov/api/alt-fuel-stations/v1.json?api_key=DEMO_KEY&country=CA&state=QC&fuel_type=ELEC&ev_charging_level=dc_fast&access=public&status=E&limit=all'
const AFDC_CACHE_VERSION = 1
type Connector = 'CCS' | 'NACS'
type AfDcConnector = { port_count?: number; power_kw?: number | null }
interface AfDcStation {
  id?: number
  country?: string
  state?: string
  status_code?: string
  access_code?: string
  restricted_access?: boolean
  ev_dc_fast_num?: number
  latitude?: number
  longitude?: number
  station_name?: string
  street_address?: string
  city?: string
  ev_network?: string
  ev_pricing?: string
  ev_pricing_fr?: string
  ev_charging_units?: { charging_level?: string; connectors?: Record<string, AfDcConnector> }[]
}

export interface MadChargeCatalog {
  sites: FastChargerSite[]
  source: 'afdc' | 'circuit'
  stale: boolean
}

function validPosition(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  )
}

/** Normalizes complete public QC DC catalogue. NACS AC and unknown connector types are not inferred. */
export function parseAfDcCatalog(payload: unknown): FastChargerSite[] {
  if (!payload || typeof payload !== 'object') return []
  const data = payload as { total_results?: number; fuel_stations?: AfDcStation[] }
  if (!Array.isArray(data.fuel_stations) || data.total_results !== data.fuel_stations.length) return []
  const sites: FastChargerSite[] = []
  const ids = new Set<number>()
  for (const s of data.fuel_stations) {
    if (
      !s ||
      s.country !== 'CA' ||
      s.state !== 'QC' ||
      s.status_code !== 'E' ||
      s.access_code !== 'public' ||
      s.restricted_access !== false ||
      typeof s.id !== 'number' ||
      !Number.isInteger(s.id) ||
      ids.has(s.id) ||
      typeof s.ev_dc_fast_num !== 'number' ||
      !Number.isInteger(s.ev_dc_fast_num) ||
      s.ev_dc_fast_num <= 0 ||
      !validPosition(s.latitude, s.longitude) ||
      typeof s.station_name !== 'string' ||
      !s.station_name.trim() ||
      !Array.isArray(s.ev_charging_units)
    )
      continue
    const connectorPowerKw: { CCS?: number; NACS?: number } = {}
    for (const unit of s.ev_charging_units) {
      if (unit?.charging_level !== 'dc_fast') continue
      for (const [label, code] of [
        ['CCS', 'J1772COMBO'],
        ['NACS', 'TESLA'],
      ] as const) {
        const c = unit.connectors?.[code]
        if (!c || typeof c.port_count !== 'number' || !Number.isFinite(c.port_count) || c.port_count <= 0) continue
        const power = typeof c.power_kw === 'number' && Number.isFinite(c.power_kw) && c.power_kw > 0 ? c.power_kw : 0
        connectorPowerKw[label] = Math.max(connectorPowerKw[label] ?? 0, power)
      }
    }
    if (connectorPowerKw.CCS === undefined && connectorPowerKw.NACS === undefined) continue
    ids.add(s.id)
    sites.push({
      id: String(s.id),
      source: 'afdc',
      name: s.station_name,
      address: typeof s.street_address === 'string' ? s.street_address : '',
      city: typeof s.city === 'string' ? s.city : '',
      latitude: s.latitude!,
      longitude: s.longitude!,
      network: typeof s.ev_network === 'string' ? s.ev_network : undefined,
      maxPowerKw: connectorPowerKw.CCS ?? 0,
      connectorPowerKw,
      chargers: s.ev_dc_fast_num,
      pricing:
        typeof s.ev_pricing_fr === 'string' ? s.ev_pricing_fr : typeof s.ev_pricing === 'string' ? s.ev_pricing : '',
    })
  }
  return sites
}

interface AfDcCache {
  version: number
  fetchedAt: number
  sites: FastChargerSite[]
}

function isAfDcCache(value: unknown): value is AfDcCache {
  if (!value || typeof value !== 'object') return false
  const c = value as AfDcCache
  return (
    c.version === AFDC_CACHE_VERSION &&
    Number.isFinite(c.fetchedAt) &&
    c.fetchedAt <= Date.now() &&
    Array.isArray(c.sites) &&
    c.sites.length > 0 &&
    c.sites.every(
      (s) =>
        s?.source === 'afdc' &&
        validPosition(s.latitude, s.longitude) &&
        typeof s.name === 'string' &&
        typeof s.city === 'string' &&
        typeof s.address === 'string' &&
        (s.network === undefined || typeof s.network === 'string') &&
        typeof s.id === 'string' &&
        typeof s.pricing === 'string' &&
        Number.isInteger(s.chargers) &&
        s.chargers > 0 &&
        !!s.connectorPowerKw &&
        s.maxPowerKw === (s.connectorPowerKw.CCS ?? 0) &&
        [s.connectorPowerKw.CCS, s.connectorPowerKw.NACS].every(
          (p) => p === undefined || (typeof p === 'number' && Number.isFinite(p) && p >= 0),
        ) &&
        (s.connectorPowerKw.CCS !== undefined || s.connectorPowerKw.NACS !== undefined),
    )
  )
}

/** Fresh full-province catalogue, then stale catalogue, then legacy Circuit électrique (connector unverified). */
export async function getMadChargeCatalog(): Promise<MadChargeCatalog> {
  let cache: AfDcCache | undefined
  try {
    const fm = FileManager.local()
    const path = fm.joinPath(fm.libraryDirectory(), 'egmp-bluelink-madcharge-afdc-v1.json')
    try {
      if (fm.fileExists(path)) {
        const candidate: unknown = JSON.parse(fm.readString(path))
        if (isAfDcCache(candidate)) cache = candidate
      }
    } catch (_error) {
      // Invalid cache is ignored.
    }
    if (cache && Date.now() - cache.fetchedAt < CACHE_TTL) return { sites: cache.sites, source: 'afdc', stale: false }
    try {
      const request = new Request(AFDC_URL)
      request.timeoutInterval = REQUEST_TIMEOUT_SECONDS
      const sites = parseAfDcCatalog(await request.loadJSON())
      if (sites.length > 0) {
        try {
          fm.writeString(path, JSON.stringify({ version: AFDC_CACHE_VERSION, fetchedAt: Date.now(), sites }))
        } catch (_error) {
          // A storage error must not discard valid downloaded data.
        }
        return { sites, source: 'afdc', stale: false }
      }
    } catch (_error) {
      // Public DEMO_KEY quota or network outage: preserve the last valid catalogue.
    }
  } catch (_error) {
    // FileManager unavailable.
  }
  if (cache) return { sites: cache.sites, source: 'afdc', stale: true }
  try {
    const sites = (await getCircuitFastChargers())
      .filter((s) => validPosition(s.latitude, s.longitude))
      .map((s) => ({ ...s, source: 'circuit' as const, network: 'Circuit électrique' }))
    return { sites, source: 'circuit', stale: true }
  } catch (_error) {
    return { sites: [], source: 'circuit', stale: true }
  }
}

/** Automatic routing is confirmed CCS only; legacy CSV remains available in the manual finder. */
export async function getFastChargers(): Promise<FastChargerSite[]> {
  const catalog = await getMadChargeCatalog()
  return catalog.sites
    .filter((s) => s.source === 'afdc' && s.connectorPowerKw?.CCS !== undefined)
    .map((s) => ({ ...s, catalogStale: catalog.stale }))
}

export interface MadChargeMatch {
  site: FastChargerSite
  powerKw: number
}

export interface NearbyCharger extends MadChargeMatch {
  distanceKm: number
}

/** The same connector and power filters are used by GPS and text lookup. */
function matchingSites(catalog: MadChargeCatalog, connector: Connector, minPowerKw: number): MadChargeMatch[] {
  return catalog.sites
    .filter(
      (site) =>
        validPosition(site.latitude, site.longitude) &&
        (site.connectorPowerKw?.[connector] !== undefined || (connector === 'CCS' && site.source === 'circuit')),
    )
    .map((site) => ({ site, powerKw: site.connectorPowerKw?.[connector] ?? site.maxPowerKw }))
    .filter((s) => Number.isFinite(s.powerKw) && s.powerKw >= minPowerKw)
}

function normalizeSearch(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr-CA')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Offline text search over the downloaded catalogue; no geocoding or invented distance. */
export function searchMadChargeCatalog(
  catalog: MadChargeCatalog,
  query: string,
  connector: Connector = 'CCS',
  minPowerKw = 0,
): MadChargeMatch[] {
  const text = normalizeSearch(query)
  if (!text) return []
  const terms = text.split(' ')
  return matchingSites(catalog, connector, minPowerKw)
    .filter(({ site }) => {
      const haystack = normalizeSearch([site.city, site.address, site.name, site.network || ''].join(' '))
      return terms.every((term) => haystack.includes(term))
    })
    .sort(
      (a, b) =>
        Number(normalizeSearch(b.site.city) === text) - Number(normalizeSearch(a.site.city) === text) ||
        b.powerKw - a.powerKw ||
        normalizeSearch(a.site.name).localeCompare(normalizeSearch(b.site.name)),
    )
}

/** All sorting/filtering runs locally. NACS is an opt-in list, never an automatic route suggestion. */
export function nearbyChargers(
  catalog: MadChargeCatalog,
  position: { latitude: number; longitude: number },
  connector: Connector = 'CCS',
  minPowerKw = 0,
): NearbyCharger[] {
  if (!validPosition(position.latitude, position.longitude)) return []
  return matchingSites(catalog, connector, minPowerKw)
    .map((match) => ({ ...match, distanceKm: distanceInMetres(position, match.site) / 1000 }))
    .filter((s) => Number.isFinite(s.distanceKm))
    .sort((a, b) => a.distanceKm - b.distanceKm)
}

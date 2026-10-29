/**
 * Public DC fast chargers from the Circuit électrique open data (Québec's largest public network).
 *
 * Source: https://data.lecircuitelectrique.com/stations/export_sites_fr.csv (listed on Données Québec, no key).
 * Only DC fast chargers ("BRCC") are kept, grouped per site, and cached a week in a local file.
 * FLO and other networks do not publish open data (their stations need an API key from NREL or Open Charge Map).
 */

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
}

function getCachePath(): string {
  const fm = FileManager.local()
  return fm.joinPath(fm.libraryDirectory(), 'egmp-bluelink-fast-chargers.json')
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
  const iLevel = column('Niveau de recharge')
  const iLat = column('Latitude')
  const iLon = column('Longitude')
  const iCost = column('Coût')
  const iMode = column('Mode de tarification')
  const iPower = column('Puissance (kW)')
  const sites: Record<string, FastChargerSite> = {}
  for (const line of lines.slice(1)) {
    const row = parseCsvLine(line)
    if (row[iLevel] !== 'BRCC') continue // BRCC = borne de recharge rapide (DC)
    const latitude = Number(row[iLat])
    const longitude = Number(row[iLon])
    if (isNaN(latitude) || isNaN(longitude)) continue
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
export async function getFastChargers(): Promise<FastChargerSite[]> {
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

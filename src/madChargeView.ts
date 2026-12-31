import {
  getMadChargeCatalog,
  nearbyChargers,
  searchMadChargeCatalog,
  type NearbyCharger,
  type MadChargeMatch,
  type MadChargeCatalog,
} from './lib/chargers'
import { getPhonePosition } from './lib/location'
import type { Bluelink } from './lib/bluelink-regions/base'
import { t } from './lib/i18n'
import { quickOptions, OK, textInput } from './lib/scriptable-utils'

type Position = { latitude: number; longitude: number }
type SearchOrigin = { position: Position; warning: string } | { query: string; warning: string }

function readPosition(value?: { latitude?: unknown; longitude?: unknown } | null): Position | undefined {
  if (!value) return undefined
  for (const coordinate of [value.latitude, value.longitude]) {
    if ((typeof coordinate !== 'number' && typeof coordinate !== 'string') || String(coordinate).trim() === '')
      return undefined
  }
  const latitude = Number(value.latitude)
  const longitude = Number(value.longitude)
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180)
    return undefined
  return { latitude, longitude }
}

function describe(charger: MadChargeMatch | NearbyCharger): string {
  const { site, powerKw } = charger
  const fields = {
    name: site.name,
    network: site.network || t('madCharge.unknown'),
    power: powerKw > 0 ? String(powerKw) : t('madCharge.unknown'),
  }
  return 'distanceKm' in charger
    ? t('madCharge.result', { ...fields, distance: charger.distanceKm.toFixed(1) })
    : t('madCharge.textResult', { ...fields, city: site.city })
}

/** The user explicitly chooses the origin; vehicle coordinates are only read from the existing cache. */
async function chooseOrigin(bl: Bluelink): Promise<SearchOrigin | undefined> {
  const vehicle = { label: t('madCharge.vehicleOrigin'), value: 'car' as const }
  const city = { label: t('madCharge.cityOrigin'), value: 'city' as const }
  let chosen = await quickOptions([{ label: t('madCharge.phoneOrigin'), value: 'phone' as const }, vehicle, city], {
    title: t('madCharge.origin'),
  })
  if (chosen === 'phone') {
    // Less demanding accuracy and a longer timeout for the optional interactive GPS lookup.
    const position = readPosition(await getPhonePosition({ approximate: true, timeoutMs: 12000 }))
    if (position) return { position, warning: t('madCharge.phonePosition') }
    chosen = await quickOptions([vehicle, city], { title: t('madCharge.origin'), message: t('madCharge.noPosition') })
  }
  if (chosen === 'car') {
    let position: Position | undefined
    try {
      position = readPosition(bl.getCachedStatus().status.location)
    } catch (_error) {
      /* cache absent */
    }
    if (position) return { position, warning: t('madCharge.carPosition') }
    const choice = await quickOptions([city], { title: t('madCharge.origin'), message: t('madCharge.noCarPosition') })
    if (choice !== 'city') return undefined
    chosen = 'city'
  }
  if (chosen !== 'city') return undefined
  const query = (await textInput(t('madCharge.cityPrompt'), { placeholder: t('madCharge.cityPlaceholder') }))?.trim()
  if (!query) return undefined
  return { query, warning: t('madCharge.textWarning') }
}

/** Read-only finder; works with GPS, cached car position or text search. */
export async function loadMadChargeScreen(bl: Bluelink): Promise<void> {
  const origin = await chooseOrigin(bl)
  if (!origin) return
  const connector = await quickOptions(
    [
      { label: 'CCS', value: 'CCS' as const },
      { label: t('madCharge.nacs'), value: 'NACS' as const },
    ],
    { title: t('madCharge.title'), message: t('madCharge.connectorWarning') },
  )
  if (connector === null) return
  const min = await quickOptions(
    [0, 50, 100, 150, 250].map((value) => ({ label: value ? `${value}+ kW` : t('madCharge.anyPower'), value })),
    { title: t('madCharge.power') },
  )
  if (min === null) return
  const catalog = await getMadChargeCatalog()
  const sites = (
    'position' in origin
      ? nearbyChargers(catalog, origin.position, connector, min)
      : searchMadChargeCatalog(catalog, origin.query, connector, min)
  ).slice(0, 12)
  const warning = [origin.warning, warnings(catalog)].join(' ')
  if (!sites.length) {
    await OK(t('madCharge.noResults'), { message: warning })
    return
  }
  const index = await quickOptions(
    sites.map((s, i) => ({ label: `${i + 1}. ${describe(s)}`, value: i })),
    {
      title: t('madCharge.title'),
      message: warning,
      presentAsSheet: false,
    },
  )
  if (index === null || !sites[index]) return
  const chosen = sites[index]!
  const action = await quickOptions([{ label: t('trip.openMaps'), value: 'maps' }], {
    title: chosen.site.name,
    message: [
      describe(chosen),
      chosen.site.address,
      chosen.site.city,
      t('madCharge.price', { price: chosen.site.pricing || t('trip.priceUnknown') }),
      warning,
      connector === 'NACS' ? t('madCharge.connectorWarning') : '',
    ]
      .filter(Boolean)
      .join('\n'),
  })
  if (action === 'maps')
    Safari.open(`https://maps.apple.com/?daddr=${chosen.site.latitude},${chosen.site.longitude}&dirflg=d`)
}

function warnings(catalog: MadChargeCatalog): string {
  return [
    catalog.source === 'circuit' ? t('madCharge.fallback') : catalog.stale ? t('madCharge.stale') : '',
    t('madCharge.warning'),
  ]
    .filter(Boolean)
    .join(' ')
}

/** Siri uses the last known car position and a recent status check; position age is not guaranteed. No UI or command. */
export async function nearestMadCharge(bl: Bluelink): Promise<string> {
  const status = bl.getCachedStatus().status
  const time = status.lastRemoteStatusCheck
  const position = readPosition(status.location)
  if (!position || !Number.isFinite(time) || time <= 0 || time > Date.now() || Date.now() - time > 60 * 60 * 1000)
    return t('madCharge.noCarPosition')
  const catalog = await getMadChargeCatalog()
  const nearest = nearbyChargers(catalog, position)[0]
  if (!nearest) return [t('madCharge.noResults'), warnings(catalog)].join(' ')
  return [t('madCharge.carPosition'), describe(nearest), warnings(catalog)].join('. ')
}

import { getMadChargeCatalog, nearbyChargers, type NearbyCharger, type MadChargeCatalog } from './lib/chargers'
import { getPhonePosition } from './lib/location'
import type { Bluelink } from './lib/bluelink-regions/base'
import { t } from './lib/i18n'
import { quickOptions, OK } from './lib/scriptable-utils'

function describe(charger: NearbyCharger): string {
  const { site, distanceKm, powerKw } = charger
  return t('madCharge.result', {
    name: site.name,
    network: site.network || t('madCharge.unknown'),
    distance: distanceKm.toFixed(1),
    power: powerKw > 0 ? String(powerKw) : t('madCharge.unknown'),
  })
}

/** Read-only nearby charger finder, invoked explicitly from the Scriptable app. */
export async function loadMadChargeScreen(): Promise<void> {
  const position = await getPhonePosition()
  if (!position) {
    await OK(t('madCharge.noPosition'))
    return
  }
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
  const sites = nearbyChargers(catalog, position, connector, min).slice(0, 12)
  const warning = warnings(catalog)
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
  const latitude = Number(status.location?.latitude)
  const longitude = Number(status.location?.longitude)
  if (
    !status.location ||
    !Number.isFinite(time) ||
    time <= 0 ||
    time > Date.now() ||
    Date.now() - time > 60 * 60 * 1000 ||
    status.location.latitude == null ||
    status.location.longitude == null ||
    String(status.location.latitude).trim() === '' ||
    String(status.location.longitude).trim() === '' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    return t('madCharge.noCarPosition')
  const catalog = await getMadChargeCatalog()
  const nearest = nearbyChargers(catalog, { latitude, longitude })[0]
  if (!nearest) return [t('madCharge.noResults'), warnings(catalog)].join(' ')
  return [t('madCharge.carPosition'), describe(nearest), warnings(catalog)].join('. ')
}

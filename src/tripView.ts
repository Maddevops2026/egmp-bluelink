import { quickOptions, textInput, OK } from './lib/scriptable-utils'
import { getConfig, getChargingLogConfig, Config } from './config'
import type { Bluelink } from './lib/bluelink-regions/base'
import { t, getLocale } from './lib/i18n'
import {
  geocodeDestination,
  planTripAlternatives,
  describeTripPlan,
  describeTripComparison,
  getMapsUrl,
  scheduleBatteryPreconditionReminders,
  estimateChargingMinutes,
  canEstimateTripCharging,
  TripPlan,
} from './lib/tripPlanner'

/**
 * Arrival time of a trip leaving now: driving time plus the estimated charging time at each stop (and 10 minutes to
 * get in and out of each charger).
 * @param config - App config (battery capacity)
 * @param plan - Trip plan
 * @returns The arrival time
 */
export function getArrivalTime(config: Config, plan: TripPlan): Date {
  const capacity = getChargingLogConfig(config).batteryCapacityKwh
  const charging = plan.stops.reduce((total, stop) => total + estimateChargingMinutes(stop, capacity) + 10, 0)
  return new Date(Date.now() + (plan.durationMinutes + charging) * 60 * 1000)
}

/**
 * Message sharing the arrival time, written as the owner (first person), in the current language.
 * @param config - App config
 * @param plan - Trip plan
 * @returns The message
 */
export function describeArrival(config: Config, plan: TripPlan): string {
  if (plan.incomplete) return t('trip.incomplete')
  if (!plan.statusFresh) return t('trip.statusStale')
  if (!canEstimateTripCharging(plan, getChargingLogConfig(config).batteryCapacityKwh))
    return t('trip.timeUnknownNotice')
  const time = getArrivalTime(config, plan).toLocaleTimeString(getLocale(), { hour: 'numeric', minute: '2-digit' })
  const destination = plan.destination.name.split(',')[0] || plan.destination.name
  if (plan.stops.length === 0) return t('eta.message', { destination, time })
  return plan.stops.length === 1
    ? t('eta.messageOneStop', { destination, time })
    : t('eta.messageStops', { destination, time, stops: plan.stops.length })
}

/**
 * Trip planner from the app: asks for a destination, shows the plan with its charging stops and offers to open
 * Apple Plans.
 * @param bl - Bluelink instance (cached car status)
 */
export async function loadTripPlanner(bl: Bluelink) {
  const query = await textInput(t('trip.askDestination'), { placeholder: t('trip.destinationExample') })
  if (!query || !query.trim()) return
  const destination = await geocodeDestination(query.trim())
  if (!destination) {
    await OK(t('trip.noDestination', { query: query.trim() }))
    return
  }
  const config = getConfig()
  const plans = await planTripAlternatives(config, bl.getCachedStatus(), destination)
  if (plans.length === 0) {
    await OK(t('trip.noRoute'))
    return
  }
  let plan = plans[0]!
  if (plans.length > 1) {
    const selected = await quickOptions(
      plans.map((_plan, index) => ({ label: t('trip.compareOption', { number: index + 1 }), value: index })),
      { title: t('trip.compareTitle'), message: describeTripComparison(config, plans) },
    )
    if (selected === null) return
    plan = plans[selected]!
  }
  const canShareArrival =
    !plan.incomplete &&
    Boolean(plan.statusFresh) &&
    canEstimateTripCharging(plan, getChargingLogConfig(config).batteryCapacityKwh)
  const choice = await quickOptions(
    [
      ...(plan.stops.length > 0 && canShareArrival ? [{ label: t('trip.leaveNow'), value: 'leave' }] : []),
      ...(plan.stops.length > 0 ? [{ label: t('planB.action'), value: 'planB' }] : []),
      { label: t('trip.openMaps'), value: 'maps' },
      ...(canShareArrival ? [{ label: t('eta.share'), value: 'share' }] : []),
    ],
    {
      title: t('trip.title'),
      message: `${plans.length === 1 ? `${describeTripComparison(config, plans)}\n\n` : ''}${describeTripPlan(config, plan)}\n\n${t('trip.mapsRouteDisclaimer')}`,
    },
  )
  if (choice === 'planB') {
    const index = await quickOptions(
      plan.stops.map((stop, index) => ({ label: `${index + 1}. ${stop.site.name} — ${stop.site.city}`, value: index })),
      { title: t('planB.select'), message: t('planB.warning'), presentAsSheet: false },
    )
    if (index === null || !plan.stops[index]) return
    const alternatives = await planTripAlternatives(config, bl.getCachedStatus(), destination, [
      plan.stops[index]!.site,
    ])
    if (!alternatives.length) {
      await OK(t('planB.title'), { message: t('planB.unavailable') })
      return
    }
    const details = alternatives.map(
      (alternative, altIndex) =>
        `${t('trip.compareOption', { number: altIndex + 2 })}\n${describeTripPlan(config, alternative)}`,
    )
    await OK(t('planB.title'), {
      message: `${t('planB.excluded', { site: plan.stops[index]!.site.name })}\n\n${describeTripComparison(config, [plan, ...alternatives])}\n\n${details.join('\n\n')}\n\n${t('planB.warning')}`,
    })
  } else if (choice === 'leave') {
    // reminders before each fast charger, then the directions to the first stop
    const count = await scheduleBatteryPreconditionReminders(plan, getChargingLogConfig(config).batteryCapacityKwh)
    await OK(t('trip.remindersScheduled', { count }))
    Safari.open(getMapsUrl(plan))
  } else if (choice === 'maps') {
    Safari.open(getMapsUrl(plan))
  } else if (choice === 'share') {
    // opens Messages pre-filled: the owner sends it (explicit, every trip)
    const message = new Message()
    if (config.etaContact) message.recipients = [config.etaContact]
    message.body = describeArrival(config, plan)
    await message.send()
  }
}

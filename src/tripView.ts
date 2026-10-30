import { quickOptions, textInput, OK } from 'lib/scriptable-utils'
import { getConfig, getChargingLogConfig, Config } from 'config'
import type { Bluelink } from 'lib/bluelink-regions/base'
import { t, getLocale } from 'lib/i18n'
import {
  geocodeDestination,
  planTrip,
  describeTripPlan,
  getMapsUrl,
  scheduleBatteryPreconditionReminders,
  estimateChargingMinutes,
  TripPlan,
} from 'lib/tripPlanner'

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
  const plan = await planTrip(config, bl.getCachedStatus(), destination)
  if (!plan) {
    await OK(t('trip.noRoute'))
    return
  }
  const choice = await quickOptions(
    [
      ...(plan.stops.length > 0 ? [{ label: t('trip.leaveNow'), value: 'leave' }] : []),
      { label: t('trip.openMaps'), value: 'maps' },
      { label: t('eta.share'), value: 'share' },
    ],
    {
      title: t('trip.title'),
      message: describeTripPlan(config, plan),
    },
  )
  if (choice === 'leave') {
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

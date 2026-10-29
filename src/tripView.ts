import { quickOptions, textInput, OK } from 'lib/scriptable-utils'
import { getConfig, getChargingLogConfig } from 'config'
import type { Bluelink } from 'lib/bluelink-regions/base'
import { t } from 'lib/i18n'
import {
  geocodeDestination,
  planTrip,
  describeTripPlan,
  getMapsUrl,
  scheduleBatteryPreconditionReminders,
} from 'lib/tripPlanner'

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
  }
}

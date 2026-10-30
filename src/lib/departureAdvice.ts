import { Config, getChargingLogConfig, getSmartChargeConfig } from '../config'
import type { Status } from './bluelink-regions/base'
import {
  calculateDepartureAdvice,
  type DepartureAdviceInput,
  type DepartureAdviceCalculation,
} from './departureAdviceCalculations'
import { statusRadar } from './dataRadar'
import { getVehicleDistanceUnit } from './format'
import { getLocale, t } from './i18n'
import { getNextCalendarDeparture, getPreconditionLead } from './precondition'
import { formatTemperature, getWeather } from './weather'

export async function getDepartureAdvice(
  config: Config,
  status: Status,
  distance?: number,
  onCalculation?: (input: DepartureAdviceInput, result: DepartureAdviceCalculation) => void,
): Promise<string> {
  const now = Date.now()
  const smart = getSmartChargeConfig(config)
  let calendarDeparture
  try {
    calendarDeparture = await getNextCalendarDeparture(config, 18 * 60 * 60 * 1000)
  } catch (_error) {
    calendarDeparture = undefined
  }
  const departure = calendarDeparture?.start || new Date(now)
  if (!calendarDeparture) {
    departure.setHours(smart.departureHour, 0, 0, 0)
    if (departure.getTime() <= now) departure.setDate(departure.getDate() + 1)
  }
  const formatDate = (time: number) =>
    new Date(time).toLocaleString(getLocale(), {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  const state = status.status
  const calculationInput: DepartureAdviceInput = {
    now,
    departure: departure.getTime(),
    statusTime: state.lastRemoteStatusCheck,
    soc: state.soc,
    range: state.range,
    distance,
    target: state.chargeLimit?.acPercent,
    batteryCapacityKwh: getChargingLogConfig(config).batteryCapacityKwh,
    chargerKw: smart.homeChargerKw,
  }
  const result = calculateDepartureAdvice(calculationInput)
  onCalculation?.(calculationInput, result)
  const unit = getVehicleDistanceUnit(config)
  const lines = [
    `${t('radar.title')}\n${statusRadar(state, getChargingLogConfig(config).batteryCapacityKwh, now)}\n${t('radar.departureScope')}`,
    t(calendarDeparture ? 'departureAdvice.calendar' : 'departureAdvice.fixed', {
      time: formatDate(departure.getTime()),
    }),
    result.statusFresh &&
    Number.isFinite(state.soc) &&
    state.soc >= 0 &&
    state.soc <= 100 &&
    Number.isFinite(state.range) &&
    state.range >= 0
      ? t('departureAdvice.status', {
          time: formatDate(state.lastRemoteStatusCheck),
          soc: state.soc,
          range: state.range,
          unit,
        })
      : t(result.statusFresh ? 'departureAdvice.invalidStatus' : 'departureAdvice.stale'),
  ]
  if (result.statusFresh && Number.isFinite(state.range) && state.range > 0) {
    if (result.rangeAssessment === 'sufficient')
      lines.push(t('departureAdvice.rangeEnough', { distance: distance!, unit }))
    if (result.rangeAssessment === 'insufficient')
      lines.push(t('departureAdvice.rangeShort', { distance: distance!, unit }))
  }
  if (result.rangeAssessment === 'unknown') lines.push(t('departureAdvice.rangeUnknown'))
  if (result.charge === 'atTarget') lines.push(t('departureAdvice.atTarget'))
  if (result.charge === 'possible' && result.chargeFinish && result.latestStart) {
    lines.push(
      t('departureAdvice.chargePossible', {
        target: state.chargeLimit!.acPercent,
        time: formatDate(result.chargeFinish),
        latest: formatDate(result.latestStart),
        power: smart.homeChargerKw,
      }),
    )
  }
  if (result.charge === 'late' && result.chargeFinish) {
    lines.push(
      t('departureAdvice.chargeLate', {
        target: state.chargeLimit!.acPercent,
        time: formatDate(result.chargeFinish),
        power: smart.homeChargerKw,
      }),
    )
  }
  if (result.charge === 'unknown') lines.push(t('departureAdvice.chargeUnknown'))
  const weather = await getWeather(state.location)
  const forecast =
    weather && now - weather.fetchedAt <= 3 * 60 * 60 * 1000 && weather.fetchedAt <= now
      ? weather.hourly
          .filter((hour) => Number.isFinite(hour.tempC) && Math.abs(hour.time - departure.getTime()) <= 60 * 60 * 1000)
          .sort(
            (first, second) => Math.abs(first.time - departure.getTime()) - Math.abs(second.time - departure.getTime()),
          )[0]
      : undefined
  if (forecast) {
    const lead = getPreconditionLead(forecast.tempC)
    lines.push(t('departureAdvice.weather', { temperature: formatTemperature(forecast.tempC, config.tempType) }))
    if (lead)
      lines.push(
        t(lead.mode === 'warm' ? 'departureAdvice.warm' : 'departureAdvice.cool', { minutes: lead.leadMinutes }),
      )
  } else {
    lines.push(t('departureAdvice.weatherUnknown'))
  }
  lines.push(t('departureAdvice.disclaimer'))
  return lines.join('\n\n')
}

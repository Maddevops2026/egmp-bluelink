/**
 * Long term battery health estimate from the charging log.
 *
 * For home sessions whose energy was measured by the charger (see the session cross-check) and that added at least
 * MIN_SOC_GAIN %, the usable capacity is estimated as: charger kWh x charging efficiency / (percent gained / 100).
 * The state of health (SOH) is that capacity compared with the nominal capacity in the settings.
 * This is an ESTIMATE: the car's percentage, the charger meter and the charging losses each add a few % of error,
 * so only the trend over many sessions is meaningful.
 */

import { Config, getChargingLogConfig } from 'config'
import { readChargingSessions, getMonthKey } from './chargingLog'
import { AC_CHARGING_EFFICIENCY } from './carbonCredits'

// Short sessions give too noisy estimates (the car percentage has no decimals)
const MIN_SOC_GAIN = 20 // percent
// Estimates outside this SOH range are measurement errors (wrong kWh entered, lost status...)
const MIN_SOH = 0.6
const MAX_SOH = 1.15
const YEAR = 365.25 * 24 * 60 * 60 * 1000

export interface CapacityEstimate {
  date: number
  capacityKwh: number
  /** Capacity / nominal capacity */
  soh: number
}

export interface BatteryHealth {
  estimates: CapacityEstimate[]
  /** Average SOH of the last 10 estimates */
  currentSoh?: number
  /** Standard deviation of those estimates (the error margin) */
  spread?: number
  /** SOH change per year (linear trend), when the history covers at least 3 months */
  trendPerYear?: number
  monthly: { month: string; soh: number; samples: number }[]
}

/**
 * @param config - App config (nominal capacity)
 * @returns The battery health estimate from the charging log
 */
export function getBatteryHealth(config: Config): BatteryHealth {
  const nominal = getChargingLogConfig(config).batteryCapacityKwh
  const estimates: CapacityEstimate[] = readChargingSessions()
    .filter((x) => !x.open && !x.fast && x.chargerKwh !== undefined && x.endSoc - x.startSoc >= MIN_SOC_GAIN)
    .map((x) => {
      const capacityKwh = ((x.chargerKwh as number) * AC_CHARGING_EFFICIENCY) / ((x.endSoc - x.startSoc) / 100)
      return { date: x.start, capacityKwh, soh: capacityKwh / nominal }
    })
    .filter((x) => x.soh >= MIN_SOH && x.soh <= MAX_SOH)

  const recent = estimates.slice(-10)
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
  const currentSoh = recent.length > 0 ? mean(recent.map((x) => x.soh)) : undefined
  const spread =
    recent.length > 1 && currentSoh !== undefined
      ? Math.sqrt(mean(recent.map((x) => (x.soh - currentSoh) ** 2)))
      : undefined

  // linear regression of SOH over time (per year)
  let trendPerYear: number | undefined
  const first = estimates[0]
  const last = estimates[estimates.length - 1]
  if (first && last && last.date - first.date >= YEAR / 4 && estimates.length >= 5) {
    const xs = estimates.map((x) => (x.date - first.date) / YEAR)
    const ys = estimates.map((x) => x.soh)
    const mx = mean(xs)
    const my = mean(ys)
    const denominator = xs.reduce((total, x) => total + (x - mx) ** 2, 0)
    if (denominator > 0)
      trendPerYear = xs.reduce((total, x, i) => total + (x - mx) * ((ys[i] as number) - my), 0) / denominator
  }

  const byMonth: Record<string, number[]> = {}
  for (const estimate of estimates)
    (byMonth[getMonthKey(estimate.date)] = byMonth[getMonthKey(estimate.date)] || []).push(estimate.soh)
  const monthly = Object.entries(byMonth)
    .map(([month, values]) => ({ month, soh: mean(values), samples: values.length }))
    .sort((a, b) => a.month.localeCompare(b.month))

  return { estimates, currentSoh, spread, trendPerYear, monthly }
}

/**
 * CSV export of the estimates (warranty file).
 * @param health - Battery health
 * @param header - Localized column names [date, capacity, soh]
 * @returns The CSV text
 */
export function buildBatteryHealthCsv(health: BatteryHealth, header: string[]): string {
  const rows = health.estimates.map((x) =>
    [
      `"${new Date(x.date).toISOString()}"`,
      (Math.round(x.capacityKwh * 10) / 10).toString(),
      (Math.round(x.soh * 1000) / 10).toString(),
    ].join(','),
  )
  return [header.map((x) => `"${x}"`).join(',')].concat(rows).join('\n')
}

/**
 * Bar chart of the monthly SOH (last 12 months with data).
 * @param health - Battery health
 * @param color - Bar color
 * @returns The chart image
 */
export function drawBatteryHealthChart(health: BatteryHealth, color: Color): Image {
  const months = health.monthly.slice(-12)
  const width = 600
  const height = 220
  const context = new DrawContext()
  context.size = new Size(width, height)
  context.opaque = false
  context.respectScreenScale = true
  const minSoh = 0.7
  const barWidth = width / Math.max(months.length, 1)
  months.forEach((month, index) => {
    const ratio = Math.max(0, Math.min(1, (month.soh - minSoh) / (1.05 - minSoh)))
    const barHeight = ratio * (height - 30)
    context.setFillColor(color)
    context.fillRect(new Rect(index * barWidth + 6, height - 20 - barHeight, barWidth - 12, barHeight))
    context.setTextColor(color)
    context.setFont(Font.systemFont(14))
    context.drawText(`${Math.round(month.soh * 100)}`, new Point(index * barWidth + 8, height - 40 - barHeight))
    context.drawText(month.month.slice(5), new Point(index * barWidth + 8, height - 18))
  })
  return context.getImage()
}

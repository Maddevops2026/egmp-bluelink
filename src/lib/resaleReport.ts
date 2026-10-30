/**
 * Resale file: a printable HTML report with the estimated battery health, the maintenance history and the charging
 * history (open it, then share > print > save as PDF - Scriptable has no PDF API). Estimates are labelled as such.
 */

import { Config, getChargingLogConfig } from '../config'
import type { Status } from './bluelink-regions/base'
import { t, getLocale } from './i18n'
import { getBatteryHealth } from './batteryHealth'
import { getMaintenanceStatus } from './maintenance'
import { readChargingSessions, getSessionEnergy, formatMonth } from './chargingLog'
import { getVehicleDistanceUnit } from './format'

function escape(text: string): string {
  return text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c)
}

/**
 * Builds the resale report.
 * @param config - App config
 * @param status - Car status (car, odometer)
 * @returns The HTML document
 */
export function buildResaleReport(config: Config, status: Status, includeVin = true): string {
  const number = (value: number, decimals = 0) => value.toLocaleString(getLocale(), { maximumFractionDigits: decimals })
  const percent = (value: number) => `${number(value * 100, 1)} %`
  const date = (time: number) => new Date(time).toLocaleDateString(getLocale(), { dateStyle: 'medium' })
  const car = status.car
  const odometer = Math.max(status.status.odometer || 0, car?.odometer || 0)
  const unit = getVehicleDistanceUnit(config)

  // battery health (estimate)
  const health = getBatteryHealth(config)
  const healthHtml =
    health.currentSoh === undefined
      ? `<p>${escape(t('resale.noHealth'))}</p>`
      : `<p>${escape(
          t('resale.health', {
            soh: percent(health.currentSoh),
            count: health.estimates.length,
            trend: health.trendPerYear !== undefined ? percent(health.trendPerYear) : '-',
          }),
        )}</p><table><tr><th>${escape(t('resale.month'))}</th><th>${escape(t('resale.soh'))}</th></tr>${health.monthly
          .map((x) => `<tr><td>${escape(formatMonth(x.month))}</td><td>${percent(x.soh)}</td></tr>`)
          .join('')}</table>`

  // maintenance (last service of each item)
  const maintenanceRows = getMaintenanceStatus(config, odometer)
    .map(
      (item) =>
        `<tr><td>${escape(item.label)}</td><td>${
          item.last ? `${escape(date(item.last.date))} · ${number(item.last.odometer)} ${unit}` : '-'
        }</td></tr>`,
    )
    .join('')

  // charging history summary
  const sessions = readChargingSessions().filter((x) => !x.open)
  const energy = sessions.reduce((total, x) => total + getSessionEnergy(config, x), 0)
  const fastEnergy = sessions.filter((x) => x.fast).reduce((total, x) => total + getSessionEnergy(config, x), 0)
  const first = sessions[0]
  const avgEnd = sessions.length > 0 ? sessions.reduce((total, x) => total + x.endSoc, 0) / sessions.length : 0
  const chargingHtml =
    sessions.length === 0
      ? `<p>${escape(t('resale.noCharging'))}</p>`
      : `<p>${escape(
          t('resale.charging', {
            since: date((first as { start: number }).start),
            sessions: sessions.length,
            kwh: number(energy),
            fast: percent(energy > 0 ? fastEnergy / energy : 0),
            avgEnd: number(avgEnd),
          }),
        )}</p>`

  return `<!DOCTYPE html><html lang="${escape(getLocale() || 'fr')}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(t('resale.title'))}</title>
<style>body{font-family:-apple-system,Helvetica,sans-serif;margin:24px;color:#000;background:#fff}
h2{margin-top:28px}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #ccc;padding:6px;text-align:left;font-size:13px}
th{background:#f2f2f2}.note{font-size:12px;color:#444}</style></head><body>
<h1>${escape(t('resale.title'))}</h1>
<p>${escape(
    t('resale.car', {
      car: [car?.modelYear, car?.modelName, car?.modelTrim].filter(Boolean).join(' '),
      vin: includeVin ? car?.vin || '-' : t('resale.vinOmitted'),
      odometer: `${number(odometer)} ${unit}`,
      capacity: getChargingLogConfig(config).batteryCapacityKwh,
      date: date(Date.now()),
    }),
  )}</p>
<h2>${escape(t('resale.healthTitle'))}</h2>${healthHtml}
<h2>${escape(t('resale.maintenanceTitle'))}</h2><table>${maintenanceRows}</table>
<h2>${escape(t('resale.chargingTitle'))}</h2>${chargingHtml}
<p class="note">${escape(t('resale.note'))}</p></body></html>`
}

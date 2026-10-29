/**
 * Carbon credit claim calendar and proof export.
 *
 * Reminders before the claim / conversion date of the chosen program (Roulez Électrique converts points once a year,
 * around September for the previous year), scheduled ahead as local notifications. The home charging history of a
 * year can be exported as CSV, or as a printable HTML report (iOS print > save as PDF: Scriptable has no PDF API).
 */

import { Config, getCarbonConfig, getChargingLogConfig } from 'config'
import { t, getLocale, getLanguage } from './i18n'
import { readChargingSessions, getSessionEnergy, ChargingSession } from './chargingLog'
import { isHomeSession, getChargerEnergy, getSessionCredit } from './carbonCredits'

const REMINDER_BEFORE_ID = 'egmp-bluelink-claim-before'
const REMINDER_DAY_ID = 'egmp-bluelink-claim-day'

/**
 * @param config - App config (claim date)
 * @returns The next claim date (today or later)
 */
export function getNextClaimDate(config: Config): Date {
  const carbon = getCarbonConfig(config)
  const now = new Date()
  const date = new Date(now.getFullYear(), carbon.claimMonth - 1, carbon.claimDay, 9, 0, 0, 0)
  if (date.getTime() < now.getTime() - 24 * 60 * 60 * 1000) date.setFullYear(date.getFullYear() + 1)
  return date
}

/**
 * @param date - Claim date
 * @returns The date in the current language (French: "1er septembre 2027")
 */
export function formatClaimDate(date: Date): string {
  const text = date.toLocaleDateString(getLocale(), { day: 'numeric', month: 'long', year: 'numeric' })
  return getLanguage() === 'fr' ? text.replace(/^1 /, '1er ') : text
}

/**
 * (Re)schedules the claim reminders: some days before, and on the day. Never throws.
 * @param config - App config
 */
export async function scheduleClaimReminders(config: Config) {
  try {
    const carbon = getCarbonConfig(config)
    if (!carbon.enabled || !carbon.claimReminders) {
      await Notification.removePending([REMINDER_BEFORE_ID, REMINDER_DAY_ID])
      return
    }
    const claim = getNextClaimDate(config)
    const date = formatClaimDate(claim)
    const schedule = async (identifier: string, when: Date, body: string) => {
      if (when.getTime() <= Date.now()) return
      const notification = new Notification()
      notification.identifier = identifier
      notification.threadIdentifier = 'egmp-bluelink-claims'
      notification.title = t('claims.title', { program: carbon.program })
      notification.body = body
      notification.scriptName = Script.name()
      notification.setTriggerDate(when)
      await notification.schedule()
    }
    const before = new Date(claim.getTime() - carbon.claimReminderDays * 24 * 60 * 60 * 1000)
    await schedule(REMINDER_BEFORE_ID, before, t('claims.before', { date, days: carbon.claimReminderDays }))
    await schedule(REMINDER_DAY_ID, claim, t('claims.day', { program: carbon.program }))
  } catch (_error) {
    // best effort
  }
}

/** @returns Home sessions that started during a calendar year */
function getYearHomeSessions(config: Config, year: number): ChargingSession[] {
  const from = new Date(year, 0, 1).getTime()
  const to = new Date(year + 1, 0, 1).getTime()
  return readChargingSessions().filter((x) => !x.open && x.start >= from && x.start < to && isHomeSession(config, x))
}

/**
 * Home charging history of a year as CSV (proof for a claim).
 * @param config - App config
 * @param year - Calendar year
 * @returns The CSV text (comma separated, dot decimals)
 */
export function buildClaimCsv(config: Config, year: number): string {
  const round = (value: number) => String(Math.round(value * 100) / 100)
  const header = [
    t('log.csv.start'),
    t('log.csv.end'),
    t('claims.csv.chargerKwh'),
    t('claims.csv.measured'),
    t('claims.csv.batteryKwh'),
    t('log.csv.socStart'),
    t('log.csv.socEnd'),
    t('claims.csv.credit'),
  ]
  const rows = getYearHomeSessions(config, year).map((x) =>
    [
      `"${new Date(x.start).toISOString()}"`,
      x.end ? `"${new Date(x.end).toISOString()}"` : '',
      round(getChargerEnergy(config, x)),
      `"${x.chargerKwh !== undefined ? t('common.yes') : t('common.no')}"`,
      round(getSessionEnergy(config, x)),
      String(x.startSoc),
      String(x.endSoc),
      round(getSessionCredit(config, x)),
    ].join(','),
  )
  return [header.map((x) => `"${x}"`).join(',')].concat(rows).join('\n')
}

/**
 * Printable HTML report of a year's home charging (open, then share > print > save as PDF).
 * @param config - App config
 * @param year - Calendar year
 * @returns The HTML document
 */
export function buildClaimHtml(config: Config, year: number): string {
  const sessions = getYearHomeSessions(config, year)
  const carbon = getCarbonConfig(config)
  const currency = getChargingLogConfig(config).currency
  const number = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 1 })
  const money = (value: number) => value.toLocaleString(getLocale(), { style: 'currency', currency })
  const escape = (text: string) =>
    text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c)
  const totalKwh = sessions.reduce((total, x) => total + getChargerEnergy(config, x), 0)
  const totalCredit = sessions.reduce((total, x) => total + getSessionCredit(config, x), 0)
  const measured = sessions.filter((x) => x.chargerKwh !== undefined).length
  const rows = sessions
    .map(
      (x) =>
        `<tr><td>${escape(new Date(x.start).toLocaleString(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }))}</td>` +
        `<td>${number(getChargerEnergy(config, x))}${x.chargerKwh !== undefined ? '' : ' *'}</td>` +
        `<td>${x.startSoc} → ${x.endSoc} %</td><td>${money(getSessionCredit(config, x))}</td></tr>`,
    )
    .join('')
  return `<!DOCTYPE html><html lang="${getLocale() || 'fr'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(t('claims.reportTitle', { year }))}</title>
<style>body{font-family:-apple-system,Helvetica,sans-serif;margin:24px;color:#000;background:#fff}
table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #ccc;padding:6px;text-align:left;font-size:13px}
th{background:#f2f2f2}</style></head><body>
<h1>${escape(t('claims.reportTitle', { year }))}</h1>
<p>${escape(t('claims.reportSummary', { program: carbon.program, charger: carbon.chargerBrand || '-', sessions: sessions.length, kwh: number(totalKwh), credit: money(totalCredit) }))}</p>
<p>${escape(t('claims.reportMeasured', { measured, total: sessions.length }))}</p>
<table><thead><tr><th>${escape(t('log.csv.start'))}</th><th>${escape(t('claims.csv.chargerKwh'))}</th><th>%</th><th>${escape(t('claims.csv.credit'))}</th></tr></thead>
<tbody>${rows}</tbody></table>
<p>${escape(t('claims.reportNote'))}</p></body></html>`
}

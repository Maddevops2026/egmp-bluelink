/**
 * Cross-check of home charging sessions before a carbon credit claim.
 *
 * Credits are paid from the kWh measured by the charger, not by the car. The charger kWh can be entered per session or
 * imported from the charger app CSV export; each row is matched with the Bluelink session that started closest to it.
 * Then each home session is checked: missing charger kWh, or a charger / battery energy ratio out of the expected range
 * (a charger normally delivers about 10 % more than the battery stores, because of charging losses).
 */

import { Config } from 'config'
import { getLanguage } from './i18n'
import { ChargingSession, readChargingSessions, setSessionChargerKwh, getSessionEnergy } from './chargingLog'
import { isHomeSession } from './carbonCredits'
import { parseCsvLine } from './chargers'

// Expected charger kWh / battery kWh range (losses), outside it the session is flagged
const MIN_RATIO = 0.95
const MAX_RATIO = 1.35
// An imported row matches the session that started within this delay
const MATCH_WINDOW = 3 * 60 * 60 * 1000

export type AuditIssue = 'missing' | 'inconsistent'

export interface AuditEntry {
  session: ChargingSession
  issue?: AuditIssue
  /** Charger kWh / battery kWh */
  ratio?: number
}

/**
 * Checks the home sessions of a period.
 * @param config - App config
 * @param since - Start of the period (epoch milliseconds), January 1 by default
 * @returns One entry per home session, issues first
 */
export function auditHomeSessions(config: Config, since?: number): AuditEntry[] {
  const from = since ?? new Date(new Date().getFullYear(), 0, 1).getTime()
  return readChargingSessions()
    .filter((x) => !x.open && x.start >= from && isHomeSession(config, x))
    .map((session): AuditEntry => {
      if (session.chargerKwh === undefined) return { session, issue: 'missing' }
      const battery = getSessionEnergy(config, session)
      const ratio = battery > 0 ? session.chargerKwh / battery : undefined
      const inconsistent = ratio === undefined || ratio < MIN_RATIO || ratio > MAX_RATIO
      return { session, ratio, issue: inconsistent ? 'inconsistent' : undefined }
    })
    .sort((a, b) => Number(Boolean(b.issue)) - Number(Boolean(a.issue)) || b.session.start - a.session.start)
}

/**
 * Parses a date written by a charger app: ISO ("2026-01-10T23:05"), "2026-01-10 23:05", or "10/01/2026 23:05"
 * (day first in French, month first in English unless the first number is above 12).
 * @param text - Date text
 * @returns Epoch milliseconds, or NaN when it cannot be read
 */
export function parseChargerDate(text: string): number {
  const value = text.trim()
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})/)
  if (iso) {
    if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(value)) return new Date(value).getTime()
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), Number(iso[4]), Number(iso[5])).getTime()
  }
  const slash = value.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})[ ,T]+(\d{1,2}):(\d{2})/)
  if (slash) {
    const a = Number(slash[1])
    const b = Number(slash[2])
    const dayFirst = a > 12 || (b <= 12 && getLanguage() === 'fr')
    const day = dayFirst ? a : b
    const month = dayFirst ? b : a
    return new Date(Number(slash[3]), month - 1, day, Number(slash[4]), Number(slash[5])).getTime()
  }
  return new Date(value).getTime()
}

export interface ImportResult {
  rows: number
  matched: number
  /** Charger rows without a matching Bluelink session (car not seen charging, another car...) */
  unmatched: { date: number; kwh: number }[]
}

/**
 * Imports a charger CSV export: finds the start date and energy (kWh) columns, then matches each row with the closest
 * home session that started within MATCH_WINDOW.
 * @param config - App config
 * @param csv - CSV text (comma or semicolon separated)
 * @returns What was matched
 */
export function importChargerCsv(config: Config, csv: string): ImportResult {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim().length > 0)
  const separator = (lines[0] || '').split(';').length > (lines[0] || '').split(',').length ? ';' : ','
  const split = (line: string) =>
    separator === ',' ? parseCsvLine(line) : line.split(';').map((x) => x.replace(/^"|"$/g, ''))
  const header = split(lines[0] || '').map((x) => x.toLowerCase())
  const dateColumn = header.findIndex((x) => /start|début|debut|date/.test(x))
  const energyColumn = header.findIndex((x) => /kwh|énergie|energie|energy/.test(x))
  const result: ImportResult = { rows: 0, matched: 0, unmatched: [] }
  if (dateColumn < 0 || energyColumn < 0) return result

  const sessions = readChargingSessions().filter((x) => !x.open && isHomeSession(config, x))
  for (const line of lines.slice(1)) {
    const row = split(line)
    const date = parseChargerDate(row[dateColumn] || '')
    const kwh = Number.parseFloat((row[energyColumn] || '').replace(',', '.'))
    if (isNaN(date) || isNaN(kwh)) continue
    result.rows++
    const closest = sessions
      .filter((x) => Math.abs(x.start - date) <= MATCH_WINDOW)
      .sort((a, b) => Math.abs(a.start - date) - Math.abs(b.start - date))[0]
    if (closest) {
      setSessionChargerKwh(closest.start, kwh)
      result.matched++
    } else {
      result.unmatched.push({ date, kwh })
    }
  }
  return result
}

/**
 * Pure calculations of the tomorrow plan (see tomorrowPlan.ts): legs of the day, consumption and charge target.
 * No Scriptable globals here, so everything is unit tested.
 */

import type { TripConsumption } from './ecoCoach'

export interface LatLon {
  latitude: number
  longitude: number
}

export interface TargetInput {
  /** Total distance of the day (car unit) */
  distance: number
  /** kWh per 100 (car unit) */
  consumption: number
  capacityKwh: number
  reservePercent: number
  /** Usual AC charge limit of the car (percent) */
  usualLimit: number
}

export interface TargetResult {
  /** Battery percentage the day needs, without the reserve */
  needPercent: number
  /** Recommended charge target (percent) */
  target: number
  verdict: 'ok' | 'raise' | 'needsFastCharge'
}

const MAX_LOCATION_LENGTH = 200
const SIMILAR_TEMPERATURE = 5 // Celsius
const HISTORY_DAYS = 180
const MIN_SAMPLES = 3
const MIN_TARGET = 30
const TARGET_STEP = 5

/**
 * iOS often stores an event location on several lines ("Office\n123 Main St\nCity").
 * @param raw - Event location
 * @returns The trimmed, non empty lines joined by ", " (200 characters at most), or undefined when empty
 */
export function normalizeEventLocation(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const text = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(', ')
  return text.length > 0 ? text.slice(0, MAX_LOCATION_LENGTH) : undefined
}

/**
 * Legs of the day: origin -> stop 1 -> ... -> stop N -> origin (no return home in between).
 * @param origin - Home (or the car position)
 * @param stops - Event positions, in time order
 * @returns The legs, empty when there is no stop
 */
export function buildLegs(origin: LatLon, stops: LatLon[]): { from: LatLon; to: LatLon }[] {
  if (stops.length === 0) return []
  const points = [origin, ...stops, origin]
  return points.slice(1).map((to, index) => ({ from: points[index]!, to }))
}

/**
 * @returns The great-circle distance in km (haversine)
 */
export function straightLineKm(a: LatLon, b: LatLon): number {
  const EARTH_RADIUS_KM = 6371
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const dLat = toRadians(b.latitude - a.latitude)
  const dLon = toRadians(b.longitude - a.longitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

/**
 * Pessimistic consumption at a temperature: the highest one measured at a similar temperature in the last 180 days.
 * @param samples - Consumption between two charges (charging log)
 * @param tempC - Forecast temperature (Celsius)
 * @param now - Current time
 * @returns kWh per 100 (car unit), or undefined with fewer than 3 matching samples
 */
export function consumptionForTemperature(samples: TripConsumption[], tempC: number, now: number): number | undefined {
  if (!Number.isFinite(tempC) || !Number.isFinite(now)) return undefined
  const values = samples
    .filter(
      (sample) =>
        Number.isFinite(sample.date) &&
        sample.date > 0 &&
        sample.date <= now &&
        now - sample.date <= HISTORY_DAYS * 86400000 &&
        Number.isFinite(sample.distance) &&
        sample.distance >= 10 &&
        Number.isFinite(sample.consumption) &&
        sample.consumption >= 5 &&
        sample.consumption <= 100 &&
        sample.tempC !== undefined &&
        Number.isFinite(sample.tempC) &&
        Math.abs(sample.tempC - tempC) <= SIMILAR_TEMPERATURE,
    )
    .map((sample) => sample.consumption)
  return values.length >= MIN_SAMPLES ? Math.max(...values) : undefined
}

/**
 * Consumption implied by the car estimate (range shown for the current charge), with a cold factor.
 * @param capacityKwh - Usable battery capacity
 * @param soc - State of charge (percent)
 * @param range - Range shown by the car at that charge (car unit)
 * @param tempC - Forecast temperature (Celsius)
 * @returns kWh per 100 (car unit), or undefined when the inputs are not usable
 */
export function fallbackConsumption(
  capacityKwh: number,
  soc: number,
  range: number,
  tempC: number,
): number | undefined {
  if (![capacityKwh, soc, range, tempC].every(Number.isFinite)) return undefined
  if (capacityKwh <= 0 || soc <= 0 || soc > 100 || range <= 0) return undefined
  const rangeAtFull = (range * 100) / soc
  const factor = tempC < 0 ? 1.3 : tempC < 10 ? 1.15 : 1
  return ((capacityKwh * 100) / rangeAtFull) * factor
}

/**
 * Charge target for the day: need + reserve, rounded up to 5 %, at least 30 %.
 * @returns The target and verdict, or undefined when the inputs are not usable
 */
export function requiredTarget(input: TargetInput): TargetResult | undefined {
  const { distance, consumption, capacityKwh, reservePercent, usualLimit } = input
  if (![distance, consumption, capacityKwh, reservePercent, usualLimit].every(Number.isFinite)) return undefined
  if (distance < 0 || consumption <= 0 || capacityKwh <= 0 || reservePercent < 0 || reservePercent > 100)
    return undefined
  const needPercent = ((distance * consumption) / 100 / capacityKwh) * 100
  const raw = needPercent + reservePercent
  if (raw > 100) return { needPercent, target: 100, verdict: 'needsFastCharge' }
  // rounding guard: 62.000000001 should not become 65
  const target = Math.max(MIN_TARGET, Math.ceil(Math.round(raw * 1e6) / 1e6 / TARGET_STEP) * TARGET_STEP)
  return { needPercent, target, verdict: target > usualLimit ? 'raise' : 'ok' }
}

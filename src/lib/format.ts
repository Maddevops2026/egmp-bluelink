/**
 * Formatting helpers shared by several features (only depends on lib/i18n, which has no app imports).
 */

import { getLocale } from './i18n'

/**
 * Formats a distance in the user unit (metres / kilometres, or feet / miles), with the current locale decimals.
 * @param metres - Distance in metres
 * @param distanceUnit - 'km' or 'mi' (config.distanceUnit)
 * @returns The formatted distance (ex: "120 m", "1,4 km", "400 ft")
 */
export function formatDistance(metres: number, distanceUnit: 'km' | 'mi'): string {
  const decimal = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 1 })
  if (distanceUnit === 'mi') {
    const feet = metres * 3.28084
    return feet < 1000 ? `${Math.round(feet)} ft` : `${decimal(feet / 5280)} mi`
  }
  return metres < 1000 ? `${Math.round(metres)} m` : `${decimal(metres / 1000)} km`
}

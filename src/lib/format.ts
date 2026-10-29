/**
 * Formatting helpers shared by several features, kept free of imports so any module can use them.
 */

/**
 * Formats a distance in the user unit (metres / kilometres, or feet / miles).
 * @param metres - Distance in metres
 * @param distanceUnit - 'km' or 'mi' (config.distanceUnit)
 * @returns The formatted distance (ex: "120 m", "1.4 km", "400 ft")
 */
export function formatDistance(metres: number, distanceUnit: 'km' | 'mi'): string {
  if (distanceUnit === 'mi') {
    const feet = metres * 3.28084
    return feet < 1000 ? `${Math.round(feet)} ft` : `${Math.round((feet / 5280) * 10) / 10} mi`
  }
  return metres < 1000 ? `${Math.round(metres)} m` : `${Math.round(metres / 100) / 10} km`
}

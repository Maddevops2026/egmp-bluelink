/**
 * iPhone position and distances, kept free of app imports so any module (config screens included) can use them.
 */

const LOCATION_TIMEOUT = 5000 // milliseconds

/**
 * @returns The iPhone position, or undefined when location is not allowed / not available in time
 */
export async function getPhonePosition(
  options: { approximate?: boolean; timeoutMs?: number } = {},
): Promise<{ latitude: number; longitude: number } | undefined> {
  try {
    if (options.approximate) Location.setAccuracyToHundredMeters()
    else Location.setAccuracyToBest()
    const timeout = new Promise<undefined>((resolve) =>
      Timer.schedule(options.timeoutMs ?? LOCATION_TIMEOUT, false, () => resolve(undefined)),
    )
    const position = await Promise.race([Location.current(), timeout])
    return position ? { latitude: position.latitude, longitude: position.longitude } : undefined
  } catch (_error) {
    return undefined
  }
}

/**
 * Great-circle distance between two positions (haversine formula).
 * @returns The distance in metres
 */
export function distanceInMetres(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const EARTH_RADIUS = 6371000
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const dLat = toRadians(b.latitude - a.latitude)
  const dLon = toRadians(b.longitude - a.longitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(h))
}

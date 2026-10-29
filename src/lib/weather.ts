/**
 * Outdoor temperature and overnight forecast, from the public Open-Meteo API (free, no API key).
 *
 * The Bluelink APIs do not reliably provide the outdoor temperature, so it is read from Open-Meteo for the car
 * location (when known), otherwise the iPhone location. Results are cached in the Keychain to limit network calls,
 * which also keeps widgets fast.
 */

import type { Location } from './bluelink-regions/base'

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'
const WEATHER_CACHE_TTL = 30 * 60 * 1000 // 30 minutes
const REQUEST_TIMEOUT_SECONDS = 5
const LOCATION_TIMEOUT = 3000 // milliseconds
// Coordinates are rounded to 2 decimals (~1 km): enough for a temperature, and more private
const COORDINATE_DECIMALS = 2

export interface WeatherData {
  /** Current outdoor temperature in Celsius */
  currentC: number
  /** Hourly forecast in Celsius, from the fetch time (epoch milliseconds / temperature) */
  hourly: { time: number; tempC: number; snowCm?: number }[]
  /** When the data was fetched (epoch milliseconds) */
  fetchedAt: number
  latitude: number
  longitude: number
}

function getCacheKey(): string {
  return `egmp-bluelink-weather-${Script.name().replaceAll(' ', '')}`
}

function readCache(): WeatherData | undefined {
  const key = getCacheKey()
  if (!Keychain.contains(key)) return undefined
  try {
    return JSON.parse(Keychain.get(key)) as WeatherData
  } catch (_error) {
    return undefined
  }
}

function round(value: number): number {
  const factor = Math.pow(10, COORDINATE_DECIMALS)
  return Math.round(value * factor) / factor
}

/**
 * Picks the location used for the weather: the car (from the Bluelink cache), else the iPhone, else the last one used.
 * @param carLocation - Car location from the cached Bluelink status, if any
 * @returns Rounded coordinates, or undefined when no location is available
 */
async function resolveLocation(carLocation?: Location): Promise<{ latitude: number; longitude: number } | undefined> {
  if (carLocation && carLocation.latitude && carLocation.longitude) {
    const latitude = Number(carLocation.latitude)
    const longitude = Number(carLocation.longitude)
    if (!isNaN(latitude) && !isNaN(longitude)) return { latitude: round(latitude), longitude: round(longitude) }
  }

  try {
    // ~3 km accuracy is plenty for a temperature and is much faster / cheaper on battery
    Location.setAccuracyToThreeKilometers()
    const timeout = new Promise<undefined>((resolve) =>
      Timer.schedule(LOCATION_TIMEOUT, false, () => resolve(undefined)),
    )
    const position = await Promise.race([Location.current(), timeout])
    if (position) return { latitude: round(position.latitude), longitude: round(position.longitude) }
  } catch (_error) {
    // location permission not granted or unavailable - fall back to the last location used
  }

  const cache = readCache()
  return cache ? { latitude: cache.latitude, longitude: cache.longitude } : undefined
}

/**
 * Returns the weather for the car / iPhone location, using the cache when it is recent and for the same place.
 * Never throws: network or location problems return the last cached data (possibly stale) or undefined.
 * @param carLocation - Car location from the cached Bluelink status, if any
 * @returns Weather data, or undefined when it cannot be obtained
 */
export async function getWeather(carLocation?: Location): Promise<WeatherData | undefined> {
  const cache = readCache()
  const location = await resolveLocation(carLocation)
  if (!location) return cache

  const sameLocation = cache && cache.latitude === location.latitude && cache.longitude === location.longitude
  if (cache && sameLocation && cache.fetchedAt + WEATHER_CACHE_TTL > Date.now()) return cache

  try {
    const url =
      `${OPEN_METEO_URL}?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&current=temperature_2m&hourly=temperature_2m,snowfall&forecast_hours=24&timezone=GMT&timeformat=unixtime`
    const request = new Request(url)
    request.timeoutInterval = REQUEST_TIMEOUT_SECONDS
    const json = await request.loadJSON()
    const times: number[] = json?.hourly?.time || []
    const temps: number[] = json?.hourly?.temperature_2m || []
    const snowfall: number[] = json?.hourly?.snowfall || [] // centimetres per hour
    const weather: WeatherData = {
      currentC: Number(json.current.temperature_2m),
      hourly: times.map((time, index) => ({
        time: time * 1000,
        tempC: Number(temps[index]),
        snowCm: Number(snowfall[index] || 0),
      })),
      fetchedAt: Date.now(),
      latitude: location.latitude,
      longitude: location.longitude,
    }
    if (isNaN(weather.currentC)) return cache
    Keychain.set(getCacheKey(), JSON.stringify(weather))
    return weather
  } catch (_error) {
    return cache
  }
}

/**
 * Lowest forecast temperature between now and a given time (ex: the coldest point of the coming night).
 * @param weather - Weather data
 * @param until - End of the period (epoch milliseconds)
 * @returns The minimum temperature in Celsius, or undefined when the forecast does not cover the period
 */
export function getMinimumTemperature(weather: WeatherData, until: number): number | undefined {
  const now = Date.now() - 60 * 60 * 1000 // include the current hour
  const temps = weather.hourly.filter((x) => x.time >= now && x.time <= until && !isNaN(x.tempC)).map((x) => x.tempC)
  return temps.length > 0 ? Math.min(...temps) : undefined
}

/**
 * Total forecast snowfall over a period.
 * @param weather - Weather data (older cached data without snowfall counts as no snow)
 * @param from - Start of the period (epoch milliseconds)
 * @param until - End of the period (epoch milliseconds)
 * @returns Snowfall in centimetres
 */
export function getSnowfallTotal(weather: WeatherData, from: number, until: number): number {
  return weather.hourly
    .filter((x) => x.time >= from && x.time <= until)
    .reduce((total, x) => total + (x.snowCm && !isNaN(x.snowCm) ? x.snowCm : 0), 0)
}

/**
 * Formats a snowfall in the user unit: centimetres, or inches when distances are in miles.
 * @param centimetres - Snowfall in centimetres
 * @param distanceUnit - 'km' or 'mi' (config.distanceUnit)
 * @returns The formatted snowfall (ex: "5 cm", "2 in")
 */
export function formatSnowfall(centimetres: number, distanceUnit: 'km' | 'mi'): string {
  if (distanceUnit === 'mi') return `${Math.round((centimetres / 2.54) * 10) / 10} in`
  return `${Math.round(centimetres)} cm`
}

/**
 * Forecast temperature at a given time (the closest hourly value).
 * @param weather - Weather data
 * @param time - Time of interest (epoch milliseconds)
 * @returns The temperature in Celsius - the current temperature when the forecast does not cover that time
 */
export function getTemperatureAt(weather: WeatherData, time: number): number {
  const ONE_HOUR = 60 * 60 * 1000
  let closest: { time: number; tempC: number } | undefined = undefined
  for (const hour of weather.hourly) {
    if (isNaN(hour.tempC)) continue
    if (!closest || Math.abs(hour.time - time) < Math.abs(closest.time - time)) closest = hour
  }
  return closest && Math.abs(closest.time - time) <= ONE_HOUR ? closest.tempC : weather.currentC
}

/**
 * Converts a Celsius temperature to the user unit.
 * @param celsius - Temperature in Celsius
 * @param unit - 'C' or 'F' (config.tempType)
 * @returns The temperature in the user unit
 */
export function celsiusToUnit(celsius: number, unit: 'C' | 'F'): number {
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius
}

/**
 * Converts a temperature in the user unit to Celsius.
 * @param value - Temperature in the user unit
 * @param unit - 'C' or 'F' (config.tempType)
 * @returns The temperature in Celsius
 */
export function unitToCelsius(value: number, unit: 'C' | 'F'): number {
  return unit === 'F' ? ((value - 32) * 5) / 9 : value
}

/**
 * Formats a Celsius temperature in the user unit, rounded to the degree (ex: "-12 °C").
 * @param celsius - Temperature in Celsius
 * @param unit - 'C' or 'F' (config.tempType)
 * @returns The formatted temperature
 */
export function formatTemperature(celsius: number, unit: 'C' | 'F'): string {
  // Math.round(-0.4) gives -0: normalise it to 0
  const value = Math.round(celsiusToUnit(celsius, unit)) || 0
  return `${value} °${unit}`
}

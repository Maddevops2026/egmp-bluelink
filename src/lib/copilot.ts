/**
 * AI copilot: questions in natural language ("Est-ce que je peux aller à Québec demain avec -20 °C?") answered by
 * Claude with the car context.
 *
 * Calls the Claude Messages API over HTTP with Scriptable's Request (no SDK can run in Scriptable: no fetch / Node).
 * The API key is stored alone in the Keychain. Only car data needed to answer is sent: model, battery, range, charging
 * state, outdoor temperature and forecast, and the owner's consumption by temperature - never the Bluelink
 * credentials, PIN, VIN or GPS coordinates.
 */

import { Config, getChargingLogConfig } from 'config'
import type { Status } from './bluelink-regions/base'
import { t, getLanguage } from './i18n'
import { getWeather, getMinimumTemperature } from './weather'
import { readChargingSessions, getTemperatureBuckets } from './chargingLog'
import { hasCopilotKey, getCopilotKey, getCopilotProviderSettings } from './copilotKey'
import { buildAiRequest, extractAiText } from './aiProvider'
import { getVehicleDistanceUnit } from './format'

export { hasCopilotKey, setCopilotKey } from './copilotKey'

const REQUEST_TIMEOUT_SECONDS = 60

/**
 * Car context sent with the question (no credentials, PIN, VIN or coordinates).
 * @param config - App config (units, battery capacity)
 * @param status - Car status
 * @returns The context, one fact per line
 */
export async function buildCopilotContext(config: Config, status: Status): Promise<string> {
  const s = status.status
  const unit = getVehicleDistanceUnit(config)
  const lines = [
    `Car: ${[status.car.modelYear, status.car.modelName].filter(Boolean).join(' ')}, usable battery about ${getChargingLogConfig(config).batteryCapacityKwh} kWh`,
    `Battery: ${s.soc}%, estimated range ${s.range} ${unit} (Bluelink estimate)`,
    `Plugged in: ${s.isPluggedIn ? 'yes' : 'no'}, charging: ${s.isCharging ? `yes, ${s.chargingPower} kW, about ${s.remainingChargeTimeMins} min left` : 'no'}`,
    ...(s.chargeLimit ? [`Charge limits: AC ${s.chargeLimit.acPercent}%, DC ${s.chargeLimit.dcPercent}%`] : []),
    `Status time: ${new Date(s.lastRemoteStatusCheck).toISOString()}, now: ${new Date().toISOString()}`,
  ]
  const weather = await getWeather(s.location)
  if (weather) {
    const tomorrowMorning = new Date()
    tomorrowMorning.setDate(tomorrowMorning.getDate() + 1)
    tomorrowMorning.setHours(9, 0, 0, 0)
    const low = getMinimumTemperature(weather, tomorrowMorning.getTime())
    lines.push(
      `Outdoor temperature: ${Math.round(weather.currentC)} °C${low !== undefined ? `, low until tomorrow 9 AM: ${Math.round(low)} °C` : ''}`,
    )
  }
  const buckets = getTemperatureBuckets(config, readChargingSessions()).filter((x) => x.samples > 0)
  for (const bucket of buckets) {
    const range = `${bucket.min ?? '-inf'} to ${bucket.max ?? '+inf'} °C`
    const parts = []
    if (bucket.consumption !== undefined) parts.push(`${bucket.consumption.toFixed(1)} kWh/100 ${unit}`)
    if (bucket.rangeAtFull !== undefined) parts.push(`range at 100% ${Math.round(bucket.rangeAtFull)} ${unit}`)
    lines.push(`Owner history at ${range}: ${parts.join(', ')} (${bucket.samples} samples)`)
  }
  return lines.join('\n')
}

/**
 * Asks the copilot a question. Never throws.
 * @param config - App config
 * @param status - Car status
 * @param question - Question in natural language
 * @returns The answer (or an error sentence), in the iPhone / app language
 */
export async function askCopilot(config: Config, status: Status, question: string): Promise<string> {
  const settings = getCopilotProviderSettings()
  if (!hasCopilotKey(settings.provider)) return t('copilot.noKey', { provider: settings.provider })
  try {
    const language = getLanguage() === 'fr' ? 'Québec French' : 'English'
    const system =
      `You are the copilot of an electric car owner. Answer in ${language}, in 2 to 4 short sentences for Siri. ` +
      'Use only the supplied car data, identify estimates, and keep a cold-weather safety margin.'
    const prompt = `Car data:\n${await buildCopilotContext(config, status)}\n\nQuestion: ${question}`
    const spec = buildAiRequest(settings, getCopilotKey(settings.provider), system, prompt)
    if (!spec) return t('copilot.providerInvalid')
    const request = new Request(spec.url)
    request.method = 'POST'
    request.timeoutInterval = REQUEST_TIMEOUT_SECONDS
    request.headers = spec.headers
    request.body = JSON.stringify(spec.body)
    /*request.headers = {
      'x-api-key': getCopilotKey(),
      'anthropic-version': API_VERSION,
      'anthropic-beta': 'server-side-fallback-2026-07-01',
      'content-type': 'application/json',
    }
    request.body = JSON.stringify({
      model: MODEL,
      max_tokens: 2000,
      output_config: { effort: 'low' }, // short spoken answers - keep latency low for Siri
      fallbacks: 'default', // re-run on a fallback model if a safety classifier declines
      system:
        `You are the copilot of an electric car owner (Hyundai / Kia E-GMP, Québec). Answer in ${language}, in 2 to 4 short ` +
        'sentences that will be read aloud by Siri: no markdown, no lists. Base range and charging answers on the car data ' +
        'provided, say clearly when something is an estimate, and keep a safety margin in cold weather (range drops in the cold).',
      messages: [
        {
          role: 'user',
          content: `Car data:\n${await buildCopilotContext(config, status)}\n\nQuestion: ${question}`,
        },
      ],
    })*/
    const json = await request.loadJSON()
    const code = request.response?.statusCode
    if (code === 401) return t('copilot.invalidKey')
    if (code === 429) return t('copilot.rateLimited')
    if (!code || code >= 400) return t('copilot.error', { code: code || '?' })
    if (json?.stop_reason === 'refusal') return t('copilot.refused')
    const text =
      extractAiText(settings.provider, json) ||
      (json?.content || [])
        .filter((block: any) => block.type === 'text')
        .map((block: any) => block.text)
        .join(' ')
        .trim()
    return text || t('copilot.empty')
  } catch (_error) {
    return t('copilot.network')
  }
}

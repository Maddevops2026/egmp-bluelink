export type ShadowAction = 'startCharge' | 'stopCharge' | 'climateOn' | 'climateOff' | 'setChargeTarget'
export interface ShadowDecision {
  time: number
  action: ShadowAction
  source: string
}

export function analyzeShadowDrive(decisions: ShadowDecision[]) {
  const valid = decisions
    .filter(
      (item) =>
        Number.isFinite(item.time) &&
        item.time > 0 &&
        typeof item.source === 'string' &&
        item.source.length <= 100 &&
        ['startCharge', 'stopCharge', 'climateOn', 'climateOff', 'setChargeTarget'].includes(item.action),
    )
    .sort((a, b) => a.time - b.time)
  const conflicts: { first: ShadowDecision; second: ShadowDecision }[] = []
  const opposite = (a: ShadowAction, b: ShadowAction) =>
    (a === 'startCharge' && b === 'stopCharge') ||
    (a === 'stopCharge' && b === 'startCharge') ||
    (a === 'climateOn' && b === 'climateOff') ||
    (a === 'climateOff' && b === 'climateOn')
  for (let index = 1; index < valid.length; index++) {
    const first = valid[index - 1]!
    const second = valid[index]!
    if (second.time - first.time <= 5 * 60000 && opposite(first.action, second.action))
      conflicts.push({ first, second })
  }
  return { decisions: valid.length, conflicts, safe: conflicts.length === 0, readOnly: true }
}

export type PrivacyPrecision = 'exact' | 'rounded' | 'blocked'
export interface PrivacyPolicy {
  position: PrivacyPrecision
  battery: 'include' | 'blocked'
  calendar: 'include' | 'blocked'
}

export function applyPrivacyFirewall(
  input: { latitude?: number; longitude?: number; batteryPercent?: number; calendarTitle?: string },
  policy: PrivacyPolicy,
) {
  const output: Record<string, unknown> = {}
  const disclosed: string[] = []
  if (policy.position !== 'blocked' && Number.isFinite(input.latitude) && Number.isFinite(input.longitude)) {
    const factor = policy.position === 'rounded' ? 10 : 100000
    output.latitude = Math.round(input.latitude! * factor) / factor
    output.longitude = Math.round(input.longitude! * factor) / factor
    disclosed.push(policy.position === 'rounded' ? 'positionRounded' : 'positionExact')
  }
  if (policy.battery === 'include' && Number.isFinite(input.batteryPercent)) {
    output.batteryPercent = input.batteryPercent
    disclosed.push('battery')
  }
  if (policy.calendar === 'include' && input.calendarTitle) {
    output.calendarTitle = input.calendarTitle.slice(0, 100)
    disclosed.push('calendar')
  }
  return {
    output,
    disclosed,
    blocked: ['position', 'battery', 'calendar'].filter((field) => !disclosed.some((x) => x.startsWith(field))),
  }
}

export interface WakeBudgetInput {
  now: number
  lastRemoteCheck: number
  refreshesToday: number
  dailyBudget: number
  isCharging: boolean
  departureWithinHour: boolean
  criticalRisk: boolean
}

export function decideWakeBudget(input: WakeBudgetInput) {
  if (
    ![input.now, input.lastRemoteCheck, input.refreshesToday, input.dailyBudget].every(Number.isFinite) ||
    input.now <= 0 ||
    input.lastRemoteCheck > input.now ||
    input.refreshesToday < 0 ||
    input.dailyBudget < 1
  )
    return undefined
  const ageMinutes = (input.now - input.lastRemoteCheck) / 60000
  if (ageMinutes <= 15) return { decision: 'cache' as const, reason: 'fresh', ageMinutes }
  if (input.refreshesToday >= input.dailyBudget && !input.criticalRisk)
    return { decision: 'wait' as const, reason: 'budget', ageMinutes }
  if (input.criticalRisk || input.departureWithinHour || (input.isCharging && ageMinutes >= 30) || ageMinutes >= 120)
    return { decision: 'refresh' as const, reason: input.criticalRisk ? 'critical' : 'needed', ageMinutes }
  return { decision: 'wait' as const, reason: 'notUrgent', ageMinutes }
}

export interface RouteDnaSample {
  profile: string
  time: number
  distance: number
  consumption: number
  temperature: number
}

export function forecastRouteDna(samples: RouteDnaSample[], profile: string, temperature: number, now: number) {
  if (!Number.isFinite(temperature) || !Number.isFinite(now) || !/^[\p{L}\p{N} _-]{1,40}$/u.test(profile))
    return undefined
  const matched = samples.filter(
    (sample) =>
      sample.profile === profile &&
      Number.isFinite(sample.time) &&
      sample.time <= now &&
      sample.time >= now - 180 * 86400000 &&
      Number.isFinite(sample.distance) &&
      sample.distance >= 5 &&
      Number.isFinite(sample.consumption) &&
      sample.consumption >= 5 &&
      sample.consumption <= 100 &&
      Number.isFinite(sample.temperature) &&
      Math.abs(sample.temperature - temperature) <= 7,
  )
  if (matched.length < 3) return undefined
  const values = matched.map((sample) => sample.consumption).sort((a, b) => a - b)
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  const recent = matched.slice(-3).reduce((sum, sample) => sum + sample.consumption, 0) / Math.min(3, matched.length)
  return {
    count: matched.length,
    min: values[0]!,
    max: values[values.length - 1]!,
    mean,
    driftPercent: ((recent - mean) / mean) * 100,
  }
}

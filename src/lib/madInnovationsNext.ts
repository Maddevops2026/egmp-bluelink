import type { ChargingSession } from './chargingLog'

export interface WinterSafeInput {
  totalDistance: number
  displayedRange: number
  coldLossPercent: number
  reservePercent: number
  longestSegment: number
  backupChargers: number
}

export function assessWinterSafe(input: WinterSafeInput) {
  if (
    !Object.values(input).every(Number.isFinite) ||
    input.totalDistance <= 0 ||
    input.displayedRange <= 0 ||
    input.coldLossPercent < 0 ||
    input.coldLossPercent > 70 ||
    input.reservePercent < 0 ||
    input.reservePercent > 80 ||
    input.longestSegment <= 0 ||
    input.backupChargers < 0 ||
    !Number.isInteger(input.backupChargers)
  )
    return undefined
  const safeRange = input.displayedRange * (1 - input.coldLossPercent / 100) * (1 - input.reservePercent / 100)
  const reasons: ('totalRange' | 'segmentRange' | 'noBackup')[] = []
  if (input.totalDistance > safeRange) reasons.push('totalRange')
  if (input.longestSegment > safeRange) reasons.push('segmentRange')
  if (input.backupChargers < 1) reasons.push('noBackup')
  const score = Math.max(0, 100 - reasons.length * 30 - Math.max(0, input.longestSegment - safeRange))
  return { safe: reasons.length === 0, score: Math.round(score), safeRange, reasons }
}

export interface BatteryFutureScenario {
  limitPercent: number
  dcSharePercent: number
  hotChargePercent: number
}

export function batteryFutureStress(scenario: BatteryFutureScenario): number | undefined {
  if (
    !Object.values(scenario).every(Number.isFinite) ||
    scenario.limitPercent < 50 ||
    scenario.limitPercent > 100 ||
    scenario.dcSharePercent < 0 ||
    scenario.dcSharePercent > 100 ||
    scenario.hotChargePercent < 0 ||
    scenario.hotChargePercent > 100
  )
    return undefined
  return Math.round(
    100 +
      Math.max(0, scenario.limitPercent - 80) * 1.5 +
      scenario.dcSharePercent * 0.35 +
      scenario.hotChargePercent * 0.25,
  )
}

export function batteryFutureFromSessions(sessions: ChargingSession[]) {
  const closed = sessions.filter((session) => !session.open)
  const dcSharePercent = closed.length ? (closed.filter((session) => session.fast).length / closed.length) * 100 : 0
  const hotChargePercent = closed.length
    ? (closed.filter((session) => (session.tempC ?? 0) >= 30).length / closed.length) * 100
    : 0
  const strategies = [80, 90, 100].map((limitPercent) => ({
    limitPercent,
    stress: batteryFutureStress({ limitPercent, dcSharePercent, hotChargePercent })!,
  }))
  return { sessions: closed.length, dcSharePercent, hotChargePercent, strategies }
}

export interface HomeEnergyInput {
  solarKw: number
  homeLoadKw: number
  panelLimitKw: number
  chargerLimitKw: number
  energyNeededKwh: number
  availableHours: number
}

export function calculateHomeEnergyBridge(input: HomeEnergyInput) {
  if (
    !Object.values(input).every(Number.isFinite) ||
    input.solarKw < 0 ||
    input.homeLoadKw < 0 ||
    input.panelLimitKw <= 0 ||
    input.chargerLimitKw <= 0 ||
    input.energyNeededKwh < 0 ||
    input.availableHours <= 0
  )
    return undefined
  const solarSurplusKw = Math.max(0, input.solarKw - input.homeLoadKw)
  const panelHeadroomKw = Math.max(0, input.panelLimitKw - input.homeLoadKw)
  const recommendedKw = Math.min(input.chargerLimitKw, panelHeadroomKw, input.energyNeededKwh / input.availableHours)
  const solarChargingKw = Math.min(recommendedKw, solarSurplusKw)
  const gridImportKw = Math.max(0, recommendedKw - solarChargingKw)
  return {
    feasible: recommendedKw > 0 && recommendedKw * input.availableHours * 0.9 >= input.energyNeededKwh,
    recommendedKw,
    solarChargingKw,
    gridImportKw,
    panelHeadroomKw,
  }
}

export type RecallKind = 'recall' | 'serviceBulletin' | 'communitySignal'
export interface RecallNotice {
  id: string
  source: string
  official: boolean
  kind: RecallKind
  region: string
  models: string[]
  years: number[]
  title: string
  url?: string
}

export function parseRecallGuard(json: string): RecallNotice[] | undefined {
  if (json.length > 100000) return undefined
  try {
    const data: unknown = JSON.parse(json)
    if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined
    const envelope = data as { schema?: unknown; notices?: unknown }
    if (envelope.schema !== 'mad-recall-guard-v1' || !Array.isArray(envelope.notices) || envelope.notices.length > 200)
      return undefined
    const notices = envelope.notices as RecallNotice[]
    if (
      notices.some(
        (notice) =>
          !notice ||
          typeof notice.id !== 'string' ||
          typeof notice.source !== 'string' ||
          typeof notice.official !== 'boolean' ||
          !['recall', 'serviceBulletin', 'communitySignal'].includes(notice.kind) ||
          typeof notice.region !== 'string' ||
          !Array.isArray(notice.models) ||
          !notice.models.every((model) => typeof model === 'string') ||
          !Array.isArray(notice.years) ||
          !notice.years.every(Number.isInteger) ||
          typeof notice.title !== 'string' ||
          notice.title.length > 300 ||
          (notice.url !== undefined && !/^https:\/\//.test(notice.url)),
      )
    )
      return undefined
    return notices
  } catch (_error) {
    return undefined
  }
}

export function matchRecallGuard(notices: RecallNotice[], model: string, year: number, region: string): RecallNotice[] {
  const normalized = model.toLowerCase()
  return notices.filter(
    (notice) =>
      notice.years.includes(year) &&
      notice.region.toLowerCase() === region.toLowerCase() &&
      notice.models.some((candidate) => normalized.includes(candidate.toLowerCase())),
  )
}

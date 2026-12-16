import type { ChargingSession } from './chargingLog'
import { sha256Hex } from './version'

export interface ChargeShieldResult {
  score: number
  level: 'good' | 'watch' | 'poor'
  reasons: ('lowPower' | 'earlyStop' | 'smallGain')[]
  sessions: number
}

export function analyzeChargeShield(sessions: ChargingSession[]): ChargeShieldResult {
  const recent = sessions.filter((session) => !session.open && session.end !== undefined).slice(-10)
  const reasons = new Set<ChargeShieldResult['reasons'][number]>()
  let penalty = 0
  for (const session of recent) {
    const gain = session.endSoc - session.startSoc
    if ((session.fast && session.maxPowerKw < 40) || (!session.fast && session.maxPowerKw < 2)) {
      penalty += 12
      reasons.add('lowPower')
    }
    if (gain < 5) {
      penalty += 8
      reasons.add('smallGain')
    }
    if (session.expectedEnd && session.end! < session.expectedEnd - 15 * 60000 && session.endSoc < 80) {
      penalty += 15
      reasons.add('earlyStop')
    }
  }
  const score = Math.max(0, 100 - Math.min(100, penalty))
  return {
    score,
    level: score >= 80 ? 'good' : score >= 50 ? 'watch' : 'poor',
    reasons: [...reasons],
    sessions: recent.length,
  }
}

export interface GridFlexInput {
  now: number
  departure: number
  socPercent: number
  targetPercent: number
  capacityKwh: number
  chargerKw: number
}

export function calculateGridFlex(input: GridFlexInput) {
  const values = Object.values(input)
  if (
    !values.every(Number.isFinite) ||
    input.departure <= input.now ||
    input.socPercent < 0 ||
    input.targetPercent > 100 ||
    input.targetPercent < input.socPercent ||
    input.capacityKwh <= 0 ||
    input.chargerKw <= 0
  )
    return undefined
  const energyKwh = ((input.targetPercent - input.socPercent) * input.capacityKwh) / 100
  const chargeHours = energyKwh / input.chargerKw / 0.9
  const availableHours = (input.departure - input.now) / 3600000
  const slackHours = Math.max(0, availableHours - chargeHours)
  return {
    feasible: chargeHours <= availableHours,
    energyKwh,
    chargeHours,
    slackHours,
    latestStart: input.departure - chargeHours * 3600000,
    shiftableKwh: slackHours > 0 ? energyKwh : 0,
  }
}

export interface MobilityContinuityInput {
  range: number
  tripDistance: number
  zeroStrandScore: number
  statusAgeMinutes: number
}

export function assessMobilityContinuity(input: MobilityContinuityInput) {
  if (
    !Object.values(input).every(Number.isFinite) ||
    input.range < 0 ||
    input.tripDistance <= 0 ||
    input.zeroStrandScore < 0 ||
    input.zeroStrandScore > 100 ||
    input.statusAgeMinutes < 0
  )
    return undefined
  const reasons: ('range' | 'vehicleRisk' | 'staleData')[] = []
  if (input.range < input.tripDistance * 1.2) reasons.push('range')
  if (input.zeroStrandScore >= 70) reasons.push('vehicleRisk')
  if (input.statusAgeMinutes > 60) reasons.push('staleData')
  const planB = reasons.includes('range') || reasons.includes('vehicleRisk')
  return { level: planB ? 'planB' : reasons.length ? 'watch' : 'ready', planB, reasons }
}

export interface FleetMindInput {
  generatedAt: number
  vehicleYear?: number
  twelveVoltRisk: number
  chargingQuality: number
  batteryHealthPercent?: number
  observationCount: number
}

export function createFleetMindSignal(input: FleetMindInput): string | undefined {
  if (
    !Number.isFinite(input.generatedAt) ||
    input.generatedAt <= 0 ||
    !Number.isFinite(input.twelveVoltRisk) ||
    input.twelveVoltRisk < 0 ||
    input.twelveVoltRisk > 100 ||
    !Number.isFinite(input.chargingQuality) ||
    input.chargingQuality < 0 ||
    input.chargingQuality > 100 ||
    !Number.isInteger(input.observationCount) ||
    input.observationCount < 0
  )
    return undefined
  const signal = {
    schema: 'mad-fleetmind-signal-v1',
    generatedMonth: new Date(input.generatedAt).toISOString().slice(0, 7),
    vehicleYear: input.vehicleYear,
    twelveVoltRiskBand: Math.floor(input.twelveVoltRisk / 20) * 20,
    chargingQualityBand: Math.floor(input.chargingQuality / 20) * 20,
    batteryHealthBand:
      input.batteryHealthPercent === undefined ? undefined : Math.floor(input.batteryHealthPercent / 5) * 5,
    observationBand: Math.floor(input.observationCount / 10) * 10,
  }
  const canonical = JSON.stringify(signal)
  return JSON.stringify({ ...signal, checksum: sha256Hex(canonical), privacy: 'Aggregated bands only.' }, null, 2)
}

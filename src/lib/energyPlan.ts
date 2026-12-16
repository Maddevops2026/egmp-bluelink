/** Read-only 24-hour energy guardian. No Scriptable globals: every safety rule is unit testable. */

export type EnergyAction = 'ready' | 'plugIn' | 'charge' | 'fastCharge' | 'refreshData'
export type EnergyConfidence = 'high' | 'medium' | 'low'

export interface EnergyPlanInput {
  now: number
  observedAt: number
  departure: number
  socPercent: number
  targetPercent: number
  capacityKwh: number
  chargerKw: number
  isPluggedIn: boolean
  needsFastCharge: boolean
  usedRouteFallback?: boolean
  usedConsumptionFallback?: boolean
}

export interface EnergyPlan {
  horizonHours: number
  action: EnergyAction
  confidence: EnergyConfidence
  targetPercent: number
  energyNeededKwh: number
  chargeMinutes: number
  startAt?: number
  reasons: string[]
  readOnly: true
}

const MAX_STATUS_AGE = 60 * 60 * 1000
const CHARGING_EFFICIENCY = 0.9

export function createEnergyPlan(input: EnergyPlanInput): EnergyPlan | undefined {
  const numeric = [
    input.now,
    input.observedAt,
    input.departure,
    input.socPercent,
    input.targetPercent,
    input.capacityKwh,
    input.chargerKw,
  ]
  if (!numeric.every(Number.isFinite)) return undefined
  if (
    input.now <= 0 ||
    input.observedAt <= 0 ||
    input.observedAt > input.now ||
    input.departure <= input.now ||
    input.departure - input.now > 24 * 60 * 60 * 1000 ||
    input.socPercent < 0 ||
    input.socPercent > 100 ||
    input.targetPercent < 0 ||
    input.targetPercent > 100 ||
    input.capacityKwh <= 0 ||
    input.capacityKwh > 200 ||
    input.chargerKw <= 0 ||
    input.chargerKw > 400
  )
    return undefined

  const horizonHours = (input.departure - input.now) / 3600000
  const missingPercent = Math.max(0, input.targetPercent - input.socPercent)
  const energyNeededKwh = (missingPercent * input.capacityKwh) / 100
  const chargeMinutes = Math.ceil((energyNeededKwh / input.chargerKw / CHARGING_EFFICIENCY) * 60)
  const stale = input.now - input.observedAt > MAX_STATUS_AGE
  const reasons: string[] = []
  let action: EnergyAction

  if (stale) {
    action = 'refreshData'
    reasons.push('staleStatus')
  } else if (input.needsFastCharge) {
    action = 'fastCharge'
    reasons.push('dayExceedsBattery')
  } else if (missingPercent === 0) {
    action = 'ready'
    reasons.push('targetAlreadyMet')
  } else if (!input.isPluggedIn) {
    action = 'plugIn'
    reasons.push('notPluggedIn')
  } else {
    action = 'charge'
    reasons.push('chargeRequired')
  }

  if (chargeMinutes * 60000 > input.departure - input.now) reasons.push('notEnoughTime')
  if (input.usedRouteFallback) reasons.push('routeEstimated')
  if (input.usedConsumptionFallback) reasons.push('consumptionEstimated')

  const fallbackCount = Number(Boolean(input.usedRouteFallback)) + Number(Boolean(input.usedConsumptionFallback))
  const confidence: EnergyConfidence = stale || fallbackCount > 1 ? 'low' : fallbackCount === 1 ? 'medium' : 'high'
  const startAt = action === 'charge' ? Math.max(input.now, input.departure - chargeMinutes * 60000) : undefined

  return {
    horizonHours,
    action,
    confidence,
    targetPercent: input.targetPercent,
    energyNeededKwh,
    chargeMinutes,
    startAt,
    reasons,
    readOnly: true,
  }
}

export interface DepartureAdviceInput {
  now: number
  departure: number
  statusTime: number
  soc: number
  range: number
  distance?: number
  target?: number
  batteryCapacityKwh: number
  chargerKw: number
}

export interface DepartureAdviceCalculation {
  statusFresh: boolean
  rangeAssessment: 'unknown' | 'sufficient' | 'insufficient'
  charge: 'unknown' | 'atTarget' | 'possible' | 'late'
  chargeFinish?: number
  latestStart?: number
}

export function calculateDepartureAdvice(input: DepartureAdviceInput): DepartureAdviceCalculation {
  const statusFresh =
    Number.isFinite(input.statusTime) &&
    input.statusTime > 0 &&
    input.statusTime <= input.now &&
    input.now - input.statusTime <= 60 * 60 * 1000
  const validRange = Number.isFinite(input.range) && input.range > 0
  const validDistance = input.distance !== undefined && Number.isFinite(input.distance) && input.distance > 0
  const rangeAssessment =
    statusFresh && validRange && validDistance
      ? input.range * 0.8 >= input.distance!
        ? 'sufficient'
        : 'insufficient'
      : 'unknown'
  const result: DepartureAdviceCalculation = { statusFresh, rangeAssessment, charge: 'unknown' }
  if (
    !statusFresh ||
    !Number.isFinite(input.soc) ||
    input.soc < 0 ||
    input.soc > 100 ||
    input.target === undefined ||
    !Number.isFinite(input.target) ||
    input.target <= 0 ||
    input.target > 100 ||
    !Number.isFinite(input.departure) ||
    input.departure <= input.now
  )
    return result
  if (input.soc >= input.target) return { ...result, charge: 'atTarget' }
  if (
    !Number.isFinite(input.batteryCapacityKwh) ||
    input.batteryCapacityKwh <= 0 ||
    !Number.isFinite(input.chargerKw) ||
    input.chargerKw <= 0
  )
    return result
  const hours = (((input.target - input.soc) / 100) * input.batteryCapacityKwh) / (input.chargerKw * 0.9)
  const chargeFinish = input.now + hours * 60 * 60 * 1000
  const latestStart = input.departure - 30 * 60 * 1000 - hours * 60 * 60 * 1000
  if (!Number.isFinite(chargeFinish) || !Number.isFinite(latestStart)) return result
  return {
    ...result,
    charge: chargeFinish <= input.departure - 30 * 60 * 1000 ? 'possible' : 'late',
    chargeFinish,
    latestStart,
  }
}

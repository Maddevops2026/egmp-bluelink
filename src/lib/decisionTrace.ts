import {
  calculateDepartureAdvice,
  type DepartureAdviceCalculation,
  type DepartureAdviceInput,
} from './departureAdviceCalculations'

export interface DecisionTrace {
  version: 1
  algorithm: 'departure-v1'
  unit: 'km' | 'mi'
  input: DepartureAdviceInput
  result: DepartureAdviceCalculation
}

function safeResult(value: DepartureAdviceCalculation): DepartureAdviceCalculation | undefined {
  if (
    !value ||
    typeof value !== 'object' ||
    typeof value.statusFresh !== 'boolean' ||
    !['unknown', 'sufficient', 'insufficient'].includes(value.rangeAssessment) ||
    !['unknown', 'atTarget', 'possible', 'late'].includes(value.charge) ||
    (value.chargeFinish !== undefined && !Number.isFinite(value.chargeFinish)) ||
    (value.latestStart !== undefined && !Number.isFinite(value.latestStart))
  )
    return undefined
  return {
    statusFresh: value.statusFresh,
    rangeAssessment: value.rangeAssessment,
    charge: value.charge,
    ...(value.chargeFinish !== undefined ? { chargeFinish: value.chargeFinish } : {}),
    ...(value.latestStart !== undefined ? { latestStart: value.latestStart } : {}),
  }
}

export function createDecisionTrace(
  input: DepartureAdviceInput,
  unit: 'km' | 'mi',
  original?: DepartureAdviceCalculation,
): DecisionTrace | undefined {
  const required = [
    input.now,
    input.departure,
    input.statusTime,
    input.soc,
    input.range,
    input.batteryCapacityKwh,
    input.chargerKw,
  ]
  if (
    required.some((value) => !Number.isFinite(value)) ||
    input.now <= 0 ||
    input.now > 8640000000000000 ||
    (unit !== 'km' && unit !== 'mi')
  )
    return undefined
  const safe: DepartureAdviceInput = {
    now: input.now,
    departure: input.departure,
    statusTime: input.statusTime,
    soc: input.soc,
    range: input.range,
    batteryCapacityKwh: input.batteryCapacityKwh,
    chargerKw: input.chargerKw,
    ...(input.distance !== undefined && Number.isFinite(input.distance) ? { distance: input.distance } : {}),
    ...(input.target !== undefined && Number.isFinite(input.target) ? { target: input.target } : {}),
  }
  const result = safeResult(original ?? calculateDepartureAdvice(safe))
  if (!result) return undefined
  return { version: 1, algorithm: 'departure-v1', unit, input: safe, result }
}

export function replayDecisionTrace(
  value: unknown,
): { trace: DecisionTrace; replay: DepartureAdviceCalculation; matches: boolean } | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const raw = value as DecisionTrace
  if (
    raw.version !== 1 ||
    raw.algorithm !== 'departure-v1' ||
    !raw.input ||
    typeof raw.input !== 'object' ||
    !raw.result ||
    typeof raw.result !== 'object'
  )
    return undefined
  const trace = createDecisionTrace(raw.input, raw.unit)
  if (!trace) return undefined
  const stored = safeResult(raw.result)
  if (!stored) return undefined
  const replay = trace.result
  const matches =
    stored.statusFresh === replay.statusFresh &&
    stored.rangeAssessment === replay.rangeAssessment &&
    stored.charge === replay.charge &&
    stored.chargeFinish === replay.chargeFinish &&
    stored.latestStart === replay.latestStart
  return { trace: { ...trace, result: stored }, replay, matches }
}

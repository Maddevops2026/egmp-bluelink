/** Manual, metric-only observations. This module never reads or commands a vehicle. */
export interface WinterExperiment {
  vehicle: string
  route: string
  capacityKwh: number
  distanceKm: number
  cabinC: number
  preheatA: number
  preheatB: number
}

export interface WinterStart {
  routine: 'A' | 'B'
  startedAt: number
  temperatureC: number
  soc: number
  odometerKm: number
  plugged: boolean
}

export interface WinterTrial extends WinterStart {
  endedAt: number
  endSoc: number
  endOdometerKm: number
  gridKwh: number
  drivingMinutes: number
  comfort: number
}

export interface WinterState {
  schema: 1
  experiment: WinterExperiment
  trials: WinterTrial[]
  pending?: WinterStart
}

export const MAX_WINTER_TRIALS = 60
const DAY = 86400000
const inRange = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max
const label = (s: unknown): s is string => typeof s === 'string' && /^[\p{L}\p{N} _-]{1,40}$/u.test(s)

export function winterNumber(value: string): number {
  const text = value.trim().replace(',', '.')
  return /^-?\d+(?:\.\d+)?$/.test(text) ? Number(text) : NaN
}

export function validWinterExperiment(e: WinterExperiment): boolean {
  return (
    label(e.vehicle) &&
    label(e.route) &&
    inRange(e.capacityKwh, 10, 200) &&
    inRange(e.distanceKm, 5, 300) &&
    inRange(e.cabinC, 16, 26) &&
    inRange(e.preheatA, 0, 30) &&
    inRange(e.preheatB, 0, 30) &&
    Number.isInteger(e.preheatA) &&
    Number.isInteger(e.preheatB) &&
    e.preheatA !== e.preheatB
  )
}

export function validWinterStart(s: WinterStart, now: number): boolean {
  return (
    (s.routine === 'A' || s.routine === 'B') &&
    inRange(s.startedAt, 1, now) &&
    inRange(s.temperatureC, -40, 15) &&
    inRange(s.soc, 0, 100) &&
    inRange(s.odometerKm, 0, 2000000) &&
    typeof s.plugged === 'boolean'
  )
}

export function winterEnergy(e: WinterExperiment, trial: WinterTrial): number {
  // Includes preheating and charging losses only if grid input covers the WHOLE observation.
  return ((trial.soc - trial.endSoc) * e.capacityKwh) / 100 + trial.gridKwh
}

export function validWinterTrial(e: WinterExperiment, trial: WinterTrial, now: number): boolean {
  const distance = trial.endOdometerKm - trial.odometerKm
  const elapsed = (trial.endedAt - trial.startedAt) / 60000
  const preheat = trial.routine === 'A' ? e.preheatA : e.preheatB
  const energy = winterEnergy(e, trial)
  return (
    validWinterExperiment(e) &&
    validWinterStart(trial, now) &&
    inRange(trial.endedAt, trial.startedAt + 1, now) &&
    elapsed <= 12 * 60 &&
    inRange(trial.endSoc, 0, 100) &&
    inRange(trial.endOdometerKm, 0, 2000000) &&
    inRange(distance, e.distanceKm * 0.9, e.distanceKm * 1.1) &&
    inRange(trial.gridKwh, 0, 200) &&
    (trial.plugged || trial.gridKwh === 0) &&
    inRange(trial.drivingMinutes, 1, 600) &&
    trial.drivingMinutes + preheat <= elapsed &&
    inRange(trial.comfort, 1, 5) &&
    Number.isInteger(trial.comfort) &&
    energy > 0 &&
    (energy * 100) / distance <= 150
  )
}

/** Reject corrupt histories rather than silently replacing or partially merging them. */
export function readWinterState(input: unknown, now: number): WinterState {
  if (!input || typeof input !== 'object') throw new Error('Invalid winter history')
  const state = input as WinterState
  if (
    state.schema !== 1 ||
    !state.experiment ||
    !validWinterExperiment(state.experiment) ||
    !Array.isArray(state.trials) ||
    state.trials.length > MAX_WINTER_TRIALS ||
    state.trials.some((trial) => !trial || !validWinterTrial(state.experiment, trial, now)) ||
    new Set(state.trials.map((trial) => trial.startedAt)).size !== state.trials.length ||
    (state.pending !== undefined &&
      (!state.pending ||
        !validWinterStart(state.pending, now) ||
        state.trials.some((trial) => trial.endedAt > state.pending!.startedAt)))
  )
    throw new Error('Invalid winter history')
  const ordered = [...state.trials].sort((a, b) => a.startedAt - b.startedAt)
  if (ordered.some((trial, index) => index > 0 && ordered[index - 1]!.endedAt > trial.startedAt)) {
    throw new Error('Overlapping winter observations')
  }
  return state
}

export function compareWinterTrials(state: WinterState, now: number) {
  const recent = state.trials
    .filter((trial) => validWinterTrial(state.experiment, trial, now) && now - trial.startedAt <= 180 * DAY)
    .sort((a, b) => a.startedAt - b.startedAt)
  const availableB = recent.filter((trial) => trial.routine === 'B')
  const pairs: { a: WinterTrial; b: WinterTrial; delta: number; uncertainty: number }[] = []
  for (const a of recent.filter((trial) => trial.routine === 'A')) {
    const candidates = availableB
      .filter(
        (b) =>
          a.plugged === b.plugged &&
          Math.abs(a.temperatureC - b.temperatureC) <= 3 &&
          Math.abs(a.startedAt - b.startedAt) <= 14 * DAY &&
          Math.max(a.drivingMinutes, b.drivingMinutes) / Math.min(a.drivingMinutes, b.drivingMinutes) <= 1.2,
      )
      .sort(
        (b, c) =>
          Math.abs(a.temperatureC - b.temperatureC) - Math.abs(a.temperatureC - c.temperatureC) ||
          b.startedAt - c.startedAt,
      )
    const b = candidates[0]
    if (!b) continue
    availableB.splice(availableB.indexOf(b), 1)
    const aDistance = a.endOdometerKm - a.odometerKm
    const bDistance = b.endOdometerKm - b.odometerKm
    pairs.push({
      a,
      b,
      // Positive means A consumed less. Whole-cycle energy, normalized by actual distance.
      delta:
        (winterEnergy(state.experiment, b) * 100) / bDistance - (winterEnergy(state.experiment, a) * 100) / aDistance,
      // Assumed +/- 1 percentage point on each SOC reading: +/- 2 points per trial.
      // Other errors (capacity, meter, weather, odometer) remain unquantified.
      uncertainty: state.experiment.capacityKwh * 0.02 * 100 * (1 / aDistance + 1 / bDistance),
    })
  }
  const mean = (values: number[]) => values.reduce((sum, n) => sum + n, 0) / values.length
  const lower = pairs.length ? Math.min(...pairs.map((pair) => pair.delta - pair.uncertainty)) : 0
  const upper = pairs.length ? Math.max(...pairs.map((pair) => pair.delta + pair.uncertainty)) : 0
  return {
    pairs: pairs.length,
    unpaired: state.trials.length - 2 * pairs.length,
    meanDelta: pairs.length ? mean(pairs.map((pair) => pair.delta)) : 0,
    lower,
    upper,
    comfortA: pairs.length ? mean(pairs.map((pair) => pair.a.comfort)) : 0,
    comfortB: pairs.length ? mean(pairs.map((pair) => pair.b.comfort)) : 0,
    signal: pairs.length < 3 ? 'insufficient' : lower > 0 ? 'A' : upper < 0 ? 'B' : 'inconclusive',
  }
}

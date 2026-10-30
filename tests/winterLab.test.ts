import { describe, expect, it } from 'vitest'
import {
  compareWinterTrials,
  readWinterState,
  validWinterExperiment,
  validWinterTrial,
  winterEnergy,
  winterNumber,
  type WinterExperiment,
  type WinterState,
  type WinterTrial,
} from '../src/lib/winterLab'

const day = 86400000
const now = Date.UTC(2026, 9, 30, 18)
const experiment: WinterExperiment = {
  vehicle: 'Ioniq hiver',
  route: 'Travail',
  capacityKwh: 75,
  distanceKm: 50,
  cabinC: 21,
  preheatA: 0,
  preheatB: 15,
}
function trial(routine: 'A' | 'B', daysAgo: number, override: Partial<WinterTrial> = {}): WinterTrial {
  const startedAt = now - daysAgo * day
  return {
    routine,
    startedAt,
    endedAt: startedAt + 60 * 60000,
    temperatureC: -10,
    soc: 80,
    endSoc: routine === 'A' ? 70 : 68,
    odometerKm: 10000,
    endOdometerKm: 10050,
    gridKwh: 0,
    plugged: false,
    drivingMinutes: 40,
    comfort: routine === 'A' ? 3 : 5,
    ...override,
  }
}
function state(trials: WinterTrial[]): WinterState {
  return { schema: 1, experiment, trials }
}
const sixTrials = () => [trial('A', 6), trial('B', 5), trial('A', 4), trial('B', 3), trial('A', 2), trial('B', 1)]

describe('winter energy accounting', () => {
  it('counts charger input and battery changes, including a battery gain', () => {
    expect(winterEnergy(experiment, trial('A', 1))).toBe(7.5)
    const charged = trial('B', 1, { plugged: true, soc: 70, endSoc: 75, gridKwh: 12 })
    expect(winterEnergy(experiment, charged)).toBe(8.25)
    expect(validWinterTrial(experiment, charged, now)).toBe(true)
    expect(validWinterTrial(experiment, { ...charged, gridKwh: 0 }, now)).toBe(false)
  })
  it('rejects mismatched units, impossible timing, negative energy and unknown meter input', () => {
    const sample = trial('B', 1)
    for (const bad of [
      { endOdometerKm: 10031 },
      { endOdometerKm: 9999 },
      { drivingMinutes: 50 },
      { gridKwh: 1 },
      { gridKwh: NaN },
      { endSoc: 90 },
      { comfort: 3.5 },
      { endedAt: sample.startedAt + 13 * 3600000 },
      { endSoc: -1 },
    ])
      expect(validWinterTrial(experiment, { ...sample, ...bad }, now)).toBe(false)
  })
  it('accepts decimal commas and negative temperatures but not empty or mixed numeric input', () => {
    expect(winterNumber('-12,5')).toBe(-12.5)
    expect(winterNumber('75,0')).toBe(75)
    for (const bad of ['', ' ', '10 kWh', '1e2', 'Infinity', '1,2.3', '0x10']) expect(winterNumber(bad)).toBeNaN()
    expect(validWinterExperiment({ ...experiment, preheatB: 0 })).toBe(false)
    expect(validWinterExperiment({ ...experiment, preheatB: 10.5 })).toBe(false)
    expect(validWinterExperiment({ ...experiment, vehicle: 'a\nb' })).toBe(false)
  })
})

describe('winter comparisons', () => {
  it('requires three independent pairs and keeps small differences inconclusive', () => {
    expect(compareWinterTrials(state(sixTrials().slice(0, 4)), now).signal).toBe('insufficient')
    const result = compareWinterTrials(state(sixTrials()), now)
    expect(result.pairs).toBe(3)
    expect(result.meanDelta).toBeCloseTo(3)
    expect(result.lower).toBeCloseTo(-3)
    expect(result.upper).toBeCloseTo(9)
    expect(result.signal).toBe('inconclusive')
    expect(result.comfortA).toBe(3)
    expect(result.comfortB).toBe(5)
  })
  it('reports a direction only if all paired envelopes support it', () => {
    const strongA = sixTrials().map((t) => (t.routine === 'B' ? { ...t, endSoc: 60 } : t))
    expect(compareWinterTrials(state(strongA), now).signal).toBe('A')
    const strongB = sixTrials().map((t) => (t.routine === 'A' ? { ...t, endSoc: 60 } : t))
    expect(compareWinterTrials(state(strongB), now).signal).toBe('B')
    strongA[5] = trial('B', 1, { endSoc: 75 })
    expect(compareWinterTrials(state(strongA), now).signal).toBe('inconclusive')
  })
  it('does not pair incompatible temperatures, plug conditions, ages or driving times', () => {
    for (const b of [
      trial('B', 1, { temperatureC: -14 }),
      trial('B', 1, { plugged: true, gridKwh: 1 }),
      trial('B', 1, { drivingMinutes: 30 }),
      trial('B', 21),
      trial('B', 181),
      trial('B', -1),
    ])
      expect(compareWinterTrials(state([trial('A', 2), b]), now).pairs).toBe(0)
    expect(compareWinterTrials(state([trial('A', 2), trial('B', 1, { temperatureC: -13 })]), now).pairs).toBe(1)
  })
  it('never reuses the same B observation and normalizes by actual distance', () => {
    const result = compareWinterTrials(state([trial('A', 3), trial('A', 2), trial('B', 1)]), now)
    expect(result.pairs).toBe(1)
    expect(result.unpaired).toBe(1)
    const normalized = compareWinterTrials(
      state([trial('A', 2), trial('B', 1, { endOdometerKm: 10055, endSoc: 69 })]),
      now,
    )
    expect(normalized.meanDelta).toBeCloseTo(0)
  })
})

describe('winter storage validation', () => {
  it('rejects corrupt, cross-profile, duplicate, overlapping and future observations', () => {
    const good = state(sixTrials())
    expect(readWinterState(good, now)).toEqual(good)
    const startedAt = now - 1
    for (const bad of [
      null,
      { ...good, schema: 2 },
      { ...good, experiment: null },
      { ...good, experiment: { ...experiment, distanceKm: 200 } },
      { ...good, trials: [good.trials[0], good.trials[0]] },
      { ...good, trials: [trial('A', 1), trial('B', 1, { startedAt: now - day + 1000 })] },
      { ...good, pending: { ...trial('A', 10) } },
      { ...good, trials: [trial('B', -1)] },
      { ...good, trials: [trial('A', 1, { startedAt, endedAt: now + 1 })] },
    ])
      expect(() => readWinterState(bad, now)).toThrow()
  })
})

import { describe, expect, it } from 'vitest'
import { auditCharge, inspectStatus, parseResilienceDays, simulateResilience } from '../src/lib/resilienceAudit'

const now = Date.UTC(2026, 9, 30)
const base = { capacity: 100, soc: 80, reserve: 20, consumption: 20 }
const session = { start: now - 1, startSoc: 20, endSoc: 60, open: false, fast: false }

describe('multi-day resilience simulator', () => {
  it('applies travel, V2L, then recharge; outage prevents charging', () => {
    const days = parseResilienceDays('100/9/20/0;100/0/10/1')!
    const result = simulateResilience({ ...base, days })!
    expect(result.results[0]?.soc).toBeCloseTo(70)
    expect(result.results[1]?.soc).toBeCloseTo(50)
    expect(result.results[1]?.chargingSkipped).toBe(true)
    expect(result.failure).toBeUndefined()
  })
  it('stops at the first reserve breach without inventing later outcomes', () => {
    const days = parseResilienceDays('350/0/50/0;1/0/0/0')!
    expect(simulateResilience({ ...base, days })?.failure).toEqual({ day: 1, step: 'drive' })
    expect(simulateResilience({ ...base, days })?.results).toEqual([])
    expect(simulateResilience({ ...base, days: parseResilienceDays('0/55/0/0')! })?.failure?.step).toBe('v2l')
    expect(simulateResilience({ ...base, soc: 10, days })?.failure?.step).toBe('initial')
  })
  it('rejects malformed or out-of-range data and caps the battery', () => {
    for (const text of ['1/2/3', '1/2/3/2', '1/2/3/0;', '1//3/0', 'NaN/0/0/0'])
      expect(parseResilienceDays(text)).toBeUndefined()
    expect(simulateResilience({ ...base, days: parseResilienceDays('0/0/200/0')! })?.results[0]?.soc).toBe(100)
    expect(simulateResilience({ ...base, capacity: Infinity, days: [] })).toBeUndefined()
  })
})

describe('charging audit', () => {
  const history = [1, 2, 3].map((index) => ({ ...session, start: now - index * 1000, chargerKwh: 40, paid: 20 }))
  it('compares battery energy, entered tariff and compatible-category history', () => {
    const result = auditCharge(session, 75, 40, 30, 0.5, 0, history, now)!
    expect(result.batteryKwh).toBe(30)
    expect(result.expected).toBe(20)
    expect(result.medianRate).toBe(0.5)
    expect(result.tariffFlag).toBe(true)
    expect(result.historyFlag).toBe(true)
  })
  it('requires three valid peers and excludes the selected, future, stale, open and opposite-category sessions', () => {
    const peers = [
      history[0]!,
      { ...history[1]!, start: now + 1 },
      { ...history[2]!, open: true },
      { ...session, start: now - 2, fast: true, paid: 5, chargerKwh: 10 },
      { ...session, start: now - 181 * 86400000, paid: 5, chargerKwh: 10 },
      { ...session, paid: 5, chargerKwh: 10 },
    ]
    const result = auditCharge(session, 75, 40, 20, 0.5, 0, peers, now)!
    expect(result.peers).toBe(1)
    expect(result.medianRate).toBeUndefined()
    expect(result.tariffFlag).toBe(false)
    expect(auditCharge({ ...session, open: true }, 75, 40, 20, 0.5, 0, [], now)).toBeUndefined()
    expect(auditCharge(session, 75, 0, 20, 0.5, 0, [], now)).toBeUndefined()
    expect(auditCharge(session, 75, 40, NaN, 0.5, 0, [], now)).toBeUndefined()
  })
})

describe('data radar', () => {
  it('distinguishes fresh, stale, invalid and future timestamps', () => {
    expect(inspectStatus({ lastRemoteStatusCheck: now - 3600000, soc: 0, range: 300 }, 75, now)).toMatchObject({
      timeState: 'fresh',
      socValid: true,
      rangeValid: true,
      capacityValid: true,
    })
    expect(inspectStatus({ lastRemoteStatusCheck: now - 3600001, soc: 101, range: 0 }, 0, now)).toMatchObject({
      timeState: 'stale',
      socValid: false,
      rangeValid: false,
      capacityValid: false,
    })
    expect(inspectStatus({ lastRemoteStatusCheck: now + 1 }, 75, now)).toMatchObject({
      timeState: 'missing',
      socValid: false,
      rangeValid: false,
    })
  })
})

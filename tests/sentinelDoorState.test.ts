import { describe, expect, it } from 'vitest'
import { evaluateSentinelDoor } from '../src/lib/sentinelDoorState'

const now = 1_000_000_000

describe('evaluateSentinelDoor', () => {
  it('alerts once per open-close cycle and can alert after the phone moves away', () => {
    const near = evaluateSentinelDoor(undefined, true, now - 1000, now, false)
    expect(near.notify).toBe(false)
    const away = evaluateSentinelDoor(near.state, true, now - 1000, now, true)
    expect(away.notify).toBe(true)
    expect(evaluateSentinelDoor(away.state, true, now, now, true).notify).toBe(false)
    const closed = evaluateSentinelDoor(away.state, false, now, now, true)
    expect(evaluateSentinelDoor(closed.state, true, now + 1, now + 1, true).notify).toBe(true)
  })

  it('ignores unknown, stale, future, out-of-order and conflicting states', () => {
    const previous = { observedAt: now - 1000, open: false, alerted: false }
    for (const [open, time] of [
      [undefined, now],
      [true, now - 3600001],
      [true, now + 1],
      [true, now - 2000],
      [true, now - 1000],
    ] as const) {
      expect(evaluateSentinelDoor(previous, open, time, now, true)).toEqual({ state: previous, notify: false })
    }
  })
})

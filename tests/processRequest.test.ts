import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  Object.assign(globalThis, { Script: { name: () => 'Test' } })
})

import { Bluelink, COMMAND_COMPLETION_TIMEOUT } from '../src/lib/bluelink-regions/base'

type CallbackEntry = [boolean, boolean, unknown]

function makeBluelink(lock: () => Promise<unknown>): Bluelink {
  const bl = Object.create(Bluelink.prototype) as Record<string, unknown>
  bl.config = { debugLogging: false }
  bl.cache = { car: { id: 'car-1' } }
  bl.logger = { log: vi.fn() }
  bl.lock = lock
  return bl as unknown as Bluelink
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Timer', {
    schedule: (milliseconds: number, repeats: boolean, callback: () => void) => {
      const id = repeats ? setInterval(callback, milliseconds) : setTimeout(callback, milliseconds)
      return { invalidate: () => (repeats ? clearInterval(id) : clearTimeout(id)) }
    },
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Bluelink.processRequest', () => {
  it('publie la progression, puis un seul résultat terminal et libère les timers', async () => {
    let resolveCommand!: (value: unknown) => void
    const command = new Promise((resolve) => {
      resolveCommand = resolve
    })
    const entries: CallbackEntry[] = []
    const pending = makeBluelink(() => command).processRequest('lock', undefined, (...entry) => entries.push(entry))

    await vi.advanceTimersByTimeAsync(500)
    expect(entries).toEqual([[false, false, undefined]])

    resolveCommand({ isSuccess: true, data: { locked: true } })
    await pending

    expect(entries).toEqual([
      [false, false, undefined],
      [true, true, { locked: true }],
    ])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('termine en échec quand une commande ne répond jamais', async () => {
    const entries: CallbackEntry[] = []
    const pending = makeBluelink(() => new Promise(() => undefined)).processRequest('lock', undefined, (...entry) =>
      entries.push(entry),
    )

    await vi.advanceTimersByTimeAsync(COMMAND_COMPLETION_TIMEOUT)
    await pending

    const terminal = entries.at(-1)
    expect(terminal?.[0]).toBe(true)
    expect(terminal?.[1]).toBe(false)
    expect(terminal?.[2]).toBeInstanceOf(Error)
    expect((terminal?.[2] as Error).message).toContain('timed out')
    expect(vi.getTimerCount()).toBe(0)
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Bluelink } from '../src/lib/bluelink-regions/base'
import { sendCommandAndWait } from '../src/lib/climate'
import { applySuggestedTarget } from '../src/tomorrowPlanView'

vi.mock('../src/config', () => ({ getConfig: () => ({}), getTomorrowPlanConfig: () => ({ mode: 'suggest' }) }))
vi.mock('../src/lib/climate', () => ({ sendCommandAndWait: vi.fn() }))
vi.mock('../src/lib/i18n', () => ({ t: (key: string) => key }))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), confirm: vi.fn() }))
vi.mock('../src/lib/tomorrowPlan', () => ({ computeTomorrowPlan: vi.fn() }))

const departure = Date.UTC(2026, 11, 17, 13)
const bl = {
  getCachedStatus: () => ({ status: { chargeLimit: { acPercent: 80, dcPercent: 90 } } }),
} as unknown as Bluelink

let storage: Map<string, string>
let order: string[]
let scheduled: { trigger?: Date; identifier: string }[]

beforeEach(() => {
  storage = new Map()
  order = []
  scheduled = []
  vi.stubGlobal('Script', { name: () => 'egmp bluelink' })
  vi.stubGlobal('Keychain', {
    contains: (key: string) => storage.has(key),
    get: (key: string) => storage.get(key),
    set: (key: string, value: string) => {
      order.push('save')
      storage.set(key, value)
    },
    remove: (key: string) => storage.delete(key),
  })
  vi.stubGlobal(
    'Notification',
    class {
      identifier = ''
      title = ''
      body = ''
      threadIdentifier = ''
      scriptName = ''
      trigger?: Date
      setTriggerDate(date: Date) {
        this.trigger = date
      }
      async schedule() {
        scheduled.push({ trigger: this.trigger, identifier: this.identifier })
      }
    },
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('applySuggestedTarget', () => {
  it('saves the usual limit before sending the command', async () => {
    vi.mocked(sendCommandAndWait).mockImplementation(async () => {
      order.push('command')
      return true
    })
    expect(await applySuggestedTarget(bl, 85, departure)).toBe(true)
    expect(order).toEqual(['save', 'command'])
    expect(sendCommandAndWait).toHaveBeenCalledWith(bl, 'chargeLimit', { acPercent: 85, dcPercent: 90 })
    expect(JSON.parse([...storage.values()][0]!)).toMatchObject({ acPercent: 80, dcPercent: 90 })
  })
  it('reminds to put the limit back 30 minutes after the departure', async () => {
    vi.mocked(sendCommandAndWait).mockResolvedValue(true)
    await applySuggestedTarget(bl, 85, departure)
    expect(scheduled).toHaveLength(1)
    expect(scheduled[0]!.trigger?.getTime()).toBe(departure + 30 * 60 * 1000)
  })
  it('leaves nothing saved when the command fails', async () => {
    vi.mocked(sendCommandAndWait).mockResolvedValue(false)
    expect(await applySuggestedTarget(bl, 85, departure)).toBe(false)
    expect(storage.size).toBe(0)
    expect(scheduled).toHaveLength(0)
  })
})

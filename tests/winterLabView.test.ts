import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { showWinterLab } from '../src/winterLabView'
import { OK, quickOptions } from '../src/lib/scriptable-utils'
import { type WinterState } from '../src/lib/winterLab'
import en from '../src/lib/i18n/en'
import fr from '../src/lib/i18n/fr'
import { winterEn } from '../src/lib/i18n/winter'

vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'en-CA',
  t: (key: string, params?: Record<string, string | number>) => `${key}${params ? ' ' + JSON.stringify(params) : ''}`,
}))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn() }))

const now = Date.UTC(2026, 9, 30, 18)
const storage = new Map<string, string>()
const set = vi.fn((key: string, value: string) => storage.set(key, value))
const remove = vi.fn((key: string) => storage.delete(key))
let inputs: { values: string[]; result?: number }[] = []
const key = 'egmp-winter-lab-test'
const base = (): WinterState => ({
  schema: 1,
  experiment: {
    vehicle: 'Auto',
    route: 'Travail',
    capacityKwh: 75,
    distanceKm: 50,
    cabinC: 21,
    preheatA: 0,
    preheatB: 15,
  },
  trials: [],
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now)
  storage.clear()
  inputs = []
  vi.stubGlobal('Script', { name: () => 'test' })
  vi.stubGlobal('Keychain', {
    contains: (key: string) => storage.has(key),
    get: (key: string) => storage.get(key),
    set,
    remove,
  })
  vi.stubGlobal(
    'Alert',
    class {
      input = inputs.shift()!
      addTextField() {}
      addAction() {}
      addCancelAction() {}
      async presentAlert() {
        return this.input.result ?? 0
      }
      textFieldValue(index: number) {
        return this.input.values[index]
      }
    },
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('winter lab workflow', () => {
  it('creates a bilingual experiment only after preview confirmation', async () => {
    inputs = [{ values: ['Auto', 'Travail', '75'] }, { values: ['50', '21', '0', '15'] }]
    vi.mocked(quickOptions).mockResolvedValueOnce('create').mockResolvedValueOnce(null)
    await showWinterLab()
    expect(set).not.toHaveBeenCalled()
    inputs = [{ values: ['Auto', 'Travail', '75'] }, { values: ['50', '21', '0', '15'] }]
    vi.mocked(quickOptions).mockResolvedValueOnce('create').mockResolvedValueOnce('save')
    await showWinterLab()
    expect(JSON.parse(storage.get(key)!)).toEqual(base())
    for (const translation of Object.keys(winterEn) as (keyof typeof winterEn)[]) {
      expect(en[translation]).toBeTruthy()
      expect(fr[translation]).toBeTruthy()
      expect(fr[translation]!.match(/\{\w+\}/g)?.sort()).toEqual(en[translation].match(/\{\w+\}/g)?.sort())
    }
  })
  it('persists a pending trial across invocations and includes metered charging on completion', async () => {
    storage.set(key, JSON.stringify(base()))
    vi.mocked(quickOptions).mockResolvedValueOnce('start').mockResolvedValueOnce('B').mockResolvedValueOnce('yes')
    inputs = [{ values: ['70', '10000', '-12,5'] }]
    await showWinterLab()
    const pending = JSON.parse(storage.get(key)!).pending
    expect(pending).toMatchObject({ routine: 'B', soc: 70, plugged: true, temperatureC: -12.5 })
    vi.setSystemTime(now + 60 * 60000)
    vi.mocked(quickOptions).mockResolvedValueOnce('finish').mockResolvedValueOnce('yes')
    inputs = [{ values: ['75', '10050', '40', '5'] }, { values: ['12'] }]
    await showWinterLab()
    const saved = JSON.parse(storage.get(key)!)
    expect(saved.pending).toBeUndefined()
    expect(saved.trials).toHaveLength(1)
    expect(saved.trials[0].gridKwh).toBe(12)
    expect(vi.mocked(OK).mock.calls.at(-1)?.[1]?.message).toContain('8.3')
  })
  it('keeps pending readings when the grid measurement is cancelled or invalid', async () => {
    const state = {
      ...base(),
      pending: { routine: 'B', plugged: true, startedAt: now - 3600000, temperatureC: -10, soc: 80, odometerKm: 10000 },
    }
    storage.set(key, JSON.stringify(state))
    for (const meter of [{ values: [], result: -1 }, { values: [''] }]) {
      vi.mocked(quickOptions).mockResolvedValueOnce('finish').mockResolvedValueOnce('yes')
      inputs = [{ values: ['70', '10050', '40', '4'] }, meter]
      await showWinterLab()
      expect(JSON.parse(storage.get(key)!)).toEqual(state)
    }
    expect(set).not.toHaveBeenCalled()
  })
  it('does not erase valid or corrupt history without deletion confirmation', async () => {
    storage.set(key, JSON.stringify(base()))
    vi.mocked(quickOptions).mockResolvedValueOnce('delete').mockResolvedValueOnce(null)
    await showWinterLab()
    expect(remove).not.toHaveBeenCalled()
    storage.set(key, '{bad json')
    vi.mocked(quickOptions).mockResolvedValueOnce(null)
    await showWinterLab()
    expect(storage.get(key)).toBe('{bad json')
    expect(set).not.toHaveBeenCalled()
    vi.mocked(quickOptions).mockResolvedValueOnce('delete')
    await showWinterLab()
    expect(storage.has(key)).toBe(false)
  })
  it('reports insufficient data without saving anything', async () => {
    storage.set(key, JSON.stringify(base()))
    vi.mocked(quickOptions).mockResolvedValueOnce('report')
    await showWinterLab()
    expect(vi.mocked(OK).mock.calls.at(-1)?.[1]?.message).toContain('winter.insufficient')
    expect(set).not.toHaveBeenCalled()
  })
})

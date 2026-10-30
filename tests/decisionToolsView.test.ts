import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveDecisionTrace, showDecisionTraces, showSharedChargerPlan } from '../src/decisionToolsView'
import { createDecisionTrace } from '../src/lib/decisionTrace'
import { OK, quickOptions } from '../src/lib/scriptable-utils'

vi.mock('../src/lib/i18n', () => ({ getLocale: () => 'en-CA', t: (key: string) => key }))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn() }))

const trace = createDecisionTrace(
  { now: 10000, departure: 10000000, statusTime: 9000, soc: 50, range: 200, batteryCapacityKwh: 75, chargerKw: 7 },
  'km',
)!
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('decision tools workflows', () => {
  it('requires explicit consent before saving and sharing', async () => {
    const storage = new Map<string, string>()
    const set = vi.fn((key: string, value: string) => storage.set(key, value))
    const share = vi.fn()
    vi.stubGlobal('Script', { name: () => 'test' })
    vi.stubGlobal('Keychain', {
      contains: (key: string) => storage.has(key),
      get: (key: string) => storage.get(key),
      set,
    })
    vi.stubGlobal('ShareSheet', { present: share })
    vi.mocked(quickOptions).mockResolvedValueOnce(null).mockResolvedValueOnce('save')
    await saveDecisionTrace(trace)
    expect(set).not.toHaveBeenCalled()
    await saveDecisionTrace(trace)
    expect(set).toHaveBeenCalledOnce()
    vi.mocked(quickOptions).mockResolvedValueOnce('0').mockResolvedValueOnce('share').mockResolvedValueOnce(null)
    await showDecisionTraces()
    expect(share).not.toHaveBeenCalled()
    vi.mocked(quickOptions).mockResolvedValueOnce('0').mockResolvedValueOnce('share').mockResolvedValueOnce('share')
    await showDecisionTraces()
    expect(share).toHaveBeenCalledOnce()
  })
  it('does not overwrite corrupted records', async () => {
    const set = vi.fn()
    vi.stubGlobal('Script', { name: () => 'test' })
    vi.stubGlobal('Keychain', { contains: () => true, get: () => 'broken', set })
    vi.mocked(quickOptions).mockResolvedValueOnce(null)
    await saveDecisionTrace(trace)
    expect(set).not.toHaveBeenCalled()
  })
  it('displays the manually entered shared schedule without accessing a vehicle', async () => {
    vi.stubGlobal(
      'Alert',
      class {
        addTextField() {}
        addAction() {}
        addCancelAction() {}
        async presentAlert() {
          return 0
        }
        textFieldValue(index: number) {
          return index === 0 ? '7.2' : 'A/75/40/80/7.2/8;B/60/50/80/7.2/12'
        }
      },
    )
    await showSharedChargerPlan()
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('shared.warning')
  })
})

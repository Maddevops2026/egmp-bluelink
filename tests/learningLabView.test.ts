import { afterEach, describe, expect, it, vi } from 'vitest'
import { showBreakdownLab, showForecastLearning, showV2lMutualAid } from '../src/learningLabView'
import { OK, quickOptions } from '../src/lib/scriptable-utils'

vi.mock('../src/lib/i18n', () => ({ getLocale: () => 'en-CA', t: (key: string) => key }))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn() }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('learning lab workflows', () => {
  it('never shares mutual aid without preview consent or adds vehicle data', async () => {
    const share = vi.fn()
    vi.stubGlobal('ShareSheet', { present: share })
    vi.stubGlobal(
      'Alert',
      class {
        addTextField() {}
        addAction() {}
        addCancelAction() {}
        async presentAlert() {
          return 0
        }
        textFieldValue() {
          return 'manual text'
        }
      },
    )
    vi.mocked(quickOptions).mockResolvedValueOnce('offer').mockResolvedValueOnce(null)
    await showV2lMutualAid()
    expect(share).not.toHaveBeenCalled()
    vi.mocked(quickOptions).mockResolvedValueOnce('request').mockResolvedValueOnce('share')
    await showV2lMutualAid()
    expect(share).toHaveBeenCalledOnce()
    expect(share.mock.calls[0]?.[0]).toEqual(['aid.requestText\n\nmanual text\n\naid.cardWarning'])
  })
  it('does not save a forecast when preview is cancelled', async () => {
    const set = vi.fn()
    vi.stubGlobal('Script', { name: () => 'test' })
    vi.stubGlobal('Keychain', { contains: () => false, set })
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
          return index === 0 ? 'car winter' : '20'
        }
      },
    )
    vi.mocked(quickOptions).mockResolvedValueOnce('new').mockResolvedValueOnce(null)
    await showForecastLearning()
    expect(set).not.toHaveBeenCalled()
  })
  it('shows scenario-specific feedback for an unsafe choice', async () => {
    vi.mocked(quickOptions).mockResolvedValueOnce('smoke').mockResolvedValueOnce('unsafe')
    await showBreakdownLab()
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('lab.incorrect')
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('lab.smokeFeedback')
  })
})

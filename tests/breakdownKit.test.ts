import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildAssistanceCard, showBreakdownKit } from '../src/tripToolsView'
import { quickOptions } from '../src/lib/scriptable-utils'

vi.mock('../src/config', () => ({}))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn() }))
vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'en-CA',
  t: (key: string, values?: object) => `${key} ${JSON.stringify(values || {})}`,
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('offline assistance card', () => {
  it('contains only the manually entered description and no implicit vehicle information', () => {
    const card = buildAssistanceCard('  flat tire  ')
    expect(card).toContain('flat tire')
    expect(card).not.toContain('VIN')
    expect(card).not.toContain('location')
    expect(buildAssistanceCard('')).toContain('tripTools.assistanceNoDescription')
  })
  it('opens the share sheet only after the user previews and chooses to share', async () => {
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
          return 'flat tire'
        }
      },
    )
    const present = vi.fn()
    vi.stubGlobal('ShareSheet', { present })
    vi.mocked(quickOptions).mockResolvedValueOnce('card').mockResolvedValueOnce(null)
    await showBreakdownKit()
    expect(present).not.toHaveBeenCalled()
    vi.mocked(quickOptions).mockResolvedValueOnce('card').mockResolvedValueOnce('share')
    await showBreakdownKit()
    expect(present).toHaveBeenCalledOnce()
    expect(String(present.mock.calls[0]?.[0])).toContain('flat tire')
  })
})

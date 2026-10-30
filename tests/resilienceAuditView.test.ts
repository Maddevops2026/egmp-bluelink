import { afterEach, describe, expect, it, vi } from 'vitest'
import { showChargeAudit, showDataRadar, showResiliencePlan } from '../src/resilienceAuditView'
import { OK, quickOptions } from '../src/lib/scriptable-utils'

vi.mock('../src/config', () => ({ getConfig: () => ({}), getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }) }))
vi.mock('../src/lib/chargingLog', () => ({
  readChargingSessions: vi.fn(() => [{ start: 100, startSoc: 20, endSoc: 60, open: false, fast: false }]),
}))
vi.mock('../src/lib/i18n', () => ({ getLocale: () => 'en-CA', t: (key: string) => key }))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn() }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('resilience and audit views', () => {
  it('simulates user-entered days without vehicle access or persistence', async () => {
    let promptIndex = 0
    vi.stubGlobal(
      'Alert',
      class {
        private index = promptIndex++
        addTextField() {}
        addAction() {}
        addCancelAction() {}
        async presentAlert() {
          return 0
        }
        textFieldValue(index: number) {
          return this.index === 0 ? ['75', '80', '20', '20'][index] : '50/0/0/1'
        }
      },
    )
    await showResiliencePlan()
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('resilience.completed')
  })
  it('compares a selected receipt without writing the log', async () => {
    vi.mocked(quickOptions).mockResolvedValueOnce('0')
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
          return ['40', '30', '0.5', '0'][index]
        }
      },
    )
    await showChargeAudit()
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('chargeAudit.tariffFlag')
  })
  it('uses cached status only, without invoking vehicle network calls', async () => {
    const network = vi.fn()
    const bl = {
      getCachedStatus: () => ({ status: { lastRemoteStatusCheck: Date.now(), soc: 50, range: 200 } }),
      getStatus: network,
    } as unknown as Parameters<typeof showDataRadar>[0]
    await showDataRadar(bl)
    expect(network).not.toHaveBeenCalled()
    expect(vi.mocked(OK).mock.calls[0]?.[1]?.message).toContain('radar.fresh')
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { showExpenseSplit, showTripSandbox } from '../src/tripToolsView'
import { OK } from '../src/lib/scriptable-utils'

vi.mock('../src/config', () => ({ getConfig: () => ({}), getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }) }))
vi.mock('../src/lib/scriptable-utils', () => ({ OK: vi.fn(), quickOptions: vi.fn() }))
vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'en-CA',
  t: (key: string, values?: object) => `${key} ${JSON.stringify(values || {})}`,
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function alerts(responses: { result: number; values: string[] }[]) {
  vi.stubGlobal(
    'Alert',
    class {
      response = responses.shift()!
      addTextField() {}
      addAction() {}
      addCancelAction() {}
      async presentAlert() {
        return this.response.result
      }
      textFieldValue(index: number) {
        return this.response.values[index]
      }
    },
  )
}

describe('trip tools UI', () => {
  it('passes the hypothetical inputs to the model and displays its assumptions', async () => {
    alerts([
      { result: 0, values: ['80', '20', '200'] },
      { result: 0, values: ['20', '-10', '120'] },
    ])
    await showTripSandbox()
    const message = vi.mocked(OK).mock.calls[0]?.[1]?.message
    expect(message).toContain('tripTools.scenarioResult')
    expect(message).toContain('"temperature":"-10"')
    expect(message).toContain('tripTools.scenarioDisclaimer')
  })
  it('honours cancellation before showing a scenario', async () => {
    alerts([
      { result: 0, values: ['80', '20', '200'] },
      { result: -1, values: [] },
    ])
    await showTripSandbox()
    expect(OK).not.toHaveBeenCalled()
  })
  it('displays the exact total and remainder split', async () => {
    alerts([{ result: 0, values: ['23.50+12.01', '3'] }])
    await showExpenseSplit()
    const message = vi.mocked(OK).mock.calls[0]?.[1]?.message
    expect(message).toContain('35.51')
    expect(message).toContain('11.84')
    expect(message).toContain('11.83')
  })
})

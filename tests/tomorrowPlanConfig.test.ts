import { describe, expect, it, vi } from 'vitest'
import { getTomorrowPlanConfig, type Config } from '../src/config'

vi.mock('lib/bluelink-regions/base', () => ({}))
vi.mock('../src/lib/scriptable-utils', () => ({}))
vi.mock('../src/lib/copilotKey', () => ({}))
vi.mock('lib/format', () => ({ getVehicleDistanceUnit: () => 'km' }))
vi.mock('../src/lib/theme', () => ({ THEME_OPTIONS: [], setThemePreference: () => undefined }))

describe('getTomorrowPlanConfig', () => {
  it('uses the defaults for older configs', () => {
    expect(getTomorrowPlanConfig({} as Config)).toEqual({
      enabled: false,
      mode: 'notify',
      reservePercent: 15,
      summaryHour: 21,
    })
  })
  it('keeps the other defaults with a partial config', () => {
    const config = { tomorrowPlanConfig: { enabled: true } } as unknown as Config
    expect(getTomorrowPlanConfig(config)).toEqual({
      enabled: true,
      mode: 'notify',
      reservePercent: 15,
      summaryHour: 21,
    })
  })
})

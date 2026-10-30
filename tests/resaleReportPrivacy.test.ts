import { describe, expect, it, vi } from 'vitest'
import { buildResaleReport } from '../src/lib/resaleReport'
import type { Config } from '../src/config'
import type { Status } from '../src/lib/bluelink-regions/base'

vi.mock('../src/config', () => ({ getChargingLogConfig: () => ({ batteryCapacityKwh: 75 }) }))
vi.mock('../src/lib/i18n', () => ({
  getLocale: () => 'en-CA',
  t: (key: string, params?: Record<string, unknown>) =>
    key === 'resale.car' ? `VIN: ${params?.vin}; ${params?.car}` : key,
}))
vi.mock('../src/lib/batteryHealth', () => ({ getBatteryHealth: () => ({ currentSoh: undefined }) }))
vi.mock('../src/lib/maintenance', () => ({ getMaintenanceStatus: () => [] }))
vi.mock('../src/lib/chargingLog', () => ({
  readChargingSessions: () => [],
  getSessionEnergy: () => 0,
  formatMonth: () => '',
}))
vi.mock('../src/lib/format', () => ({ getVehicleDistanceUnit: () => 'km' }))

describe('resale report privacy', () => {
  const config = {} as Config
  const status = { car: { vin: 'PRIVATE-VIN-123', modelName: '<model>' }, status: { odometer: 100 } } as Status

  it('omits the VIN when requested and escapes vehicle text', () => {
    const report = buildResaleReport(config, status, false)
    expect(report).not.toContain('PRIVATE-VIN-123')
    expect(report).toContain('resale.vinOmitted')
    expect(report).toContain('&lt;model&gt;')
  })

  it('retains the VIN for the existing default and explicit full report', () => {
    expect(buildResaleReport(config, status)).toContain('PRIVATE-VIN-123')
    expect(buildResaleReport(config, status, true)).toContain('PRIVATE-VIN-123')
  })
})

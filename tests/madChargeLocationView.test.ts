import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Bluelink } from '../src/lib/bluelink-regions/base'
import type { MadChargeCatalog } from '../src/lib/chargers'

const mocks = vi.hoisted(() => ({
  quickOptions: vi.fn(),
  OK: vi.fn(),
  textInput: vi.fn(),
  getPhonePosition: vi.fn(),
  getMadChargeCatalog: vi.fn(),
  open: vi.fn(),
}))
vi.mock('../src/lib/scriptable-utils', () => ({
  quickOptions: mocks.quickOptions,
  OK: mocks.OK,
  textInput: mocks.textInput,
}))
vi.mock('../src/lib/location', async (original) => ({
  ...(await original<typeof import('../src/lib/location')>()),
  getPhonePosition: mocks.getPhonePosition,
}))
vi.mock('../src/lib/chargers', async (original) => ({
  ...(await original<typeof import('../src/lib/chargers')>()),
  getMadChargeCatalog: mocks.getMadChargeCatalog,
}))
vi.mock('../src/lib/i18n', () => ({
  t: (key: string, params?: Record<string, unknown>) => key + (params ? ' ' + Object.values(params).join(' ') : ''),
}))

import { loadMadChargeScreen, nearestMadCharge } from '../src/madChargeView'

const catalog: MadChargeCatalog = {
  source: 'afdc',
  stale: false,
  sites: [
    {
      id: '1',
      source: 'afdc',
      name: 'Borne démo',
      city: 'Saint-Jérôme',
      address: '100 rue Test',
      latitude: 45.7,
      longitude: -74,
      network: 'FLO',
      maxPowerKw: 150,
      connectorPowerKw: { CCS: 150 },
      chargers: 1,
      pricing: '',
    },
  ],
}
function mockBluelink(location: unknown) {
  const cached = vi.fn(() => ({ status: { location, lastRemoteStatusCheck: Date.now() } }))
  const command = vi.fn()
  const remote = vi.fn()
  return {
    bl: { getCachedStatus: cached, processRequest: command, getStatus: remote } as unknown as Bluelink,
    cached,
    command,
    remote,
  }
}
function choose(...values: unknown[]) {
  for (const value of values) mocks.quickOptions.mockResolvedValueOnce(value)
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getPhonePosition.mockResolvedValue(undefined)
  mocks.getMadChargeCatalog.mockResolvedValue(catalog)
  vi.stubGlobal('Safari', { open: mocks.open })
})

describe('MADCharge GPS fallbacks', () => {
  it('offers vehicle position after GPS fails; opens only explicitly selected station', async () => {
    const { bl, command, remote } = mockBluelink({ latitude: '45.6', longitude: '-74.1' })
    choose('phone', 'car', 'CCS', 0, 0, 'maps')
    await loadMadChargeScreen(bl)
    expect(mocks.getPhonePosition).toHaveBeenCalledWith({ approximate: true, timeoutMs: 12000 })
    expect(mocks.quickOptions.mock.calls[1]?.[1].message).toContain('madCharge.noPosition')
    expect(mocks.quickOptions.mock.calls[4]?.[1].message).toContain('madCharge.carPosition')
    expect(mocks.open).toHaveBeenCalledWith('https://maps.apple.com/?daddr=45.7,-74&dirflg=d')
    expect(command).not.toHaveBeenCalled()
    expect(remote).not.toHaveBeenCalled()
  })
  it('searches locally without GPS or vehicle when user chooses city', async () => {
    const { bl, cached } = mockBluelink(null)
    choose('city', 'CCS', 150, 0, null)
    mocks.textInput.mockResolvedValue('saint jerome')
    await loadMadChargeScreen(bl)
    expect(mocks.getPhonePosition).not.toHaveBeenCalled()
    expect(cached).not.toHaveBeenCalled()
    const list = mocks.quickOptions.mock.calls[3]?.[0]
    expect(list[0].label).toContain('madCharge.textResult')
    expect(list[0].label).toContain('Saint-Jérôme')
    expect(list[0].label).not.toContain('madCharge.result')
    expect(mocks.open).not.toHaveBeenCalled()
  })
  it('offers text search if cached car coordinates are invalid', async () => {
    const { bl } = mockBluelink({ latitude: '', longitude: '-74' })
    choose('car', 'city', 'CCS', 0, null)
    mocks.textInput.mockResolvedValue('saint jerome')
    await loadMadChargeScreen(bl)
    expect(mocks.quickOptions.mock.calls[1]?.[1].message).toContain('madCharge.noCarPosition')
    expect(mocks.getMadChargeCatalog).toHaveBeenCalledOnce()
  })
  it('cancel after failed GPS does not query catalogue', async () => {
    choose('phone', null)
    await loadMadChargeScreen(mockBluelink(null).bl)
    expect(mocks.getMadChargeCatalog).not.toHaveBeenCalled()
  })
  it('uses phone GPS when available without reading the vehicle cache', async () => {
    const { bl, cached } = mockBluelink(null)
    mocks.getPhonePosition.mockResolvedValue({ latitude: 45.6, longitude: -74 })
    choose('phone', 'CCS', 0, null)
    await loadMadChargeScreen(bl)
    expect(cached).not.toHaveBeenCalled()
    expect(mocks.quickOptions.mock.calls[3]?.[1].message).toContain('madCharge.phonePosition')
  })
  it('Siri remains read-only and never prompts for phone location', async () => {
    const { bl, command, remote } = mockBluelink({ latitude: 45.5, longitude: -74 })
    expect(await nearestMadCharge(bl)).toContain('madCharge.carPosition')
    expect(mocks.getPhonePosition).not.toHaveBeenCalled()
    expect(mocks.quickOptions).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()
    expect(remote).not.toHaveBeenCalled()
  })
})

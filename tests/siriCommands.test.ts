import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Config } from '../src/config'
import type { Bluelink } from '../src/lib/bluelink-regions/base'

const runPreconditionCheck = vi.fn(async () => ({ message: 'departure' }))
const setManualDeparture = vi.fn((start: Date) => ({ start }))
const planTrip = vi.fn()

vi.mock('config', () => ({ ClimateSeatSetting: { Off: 0, 'Heat - High': 8 } }))
vi.mock('lib/logger', () => ({ Logger: class {} }))
vi.mock('lib/bluelink-regions/base', () => ({}))
vi.mock('lib/util', () => ({ sleep: async () => undefined, getChargeCompletionString: () => '' }))
vi.mock('lib/i18n', () => ({ t: (key: string) => key, getLocale: () => 'fr-CA' }))
vi.mock('lib/plugReminder', () => ({ checkPlugReminder: async () => ({ message: 'plug' }) }))
vi.mock('lib/snowAlert', () => ({}))
vi.mock('lib/vehicleHealth', () => ({}))
vi.mock('lib/geofence', () => ({}))
vi.mock('lib/hqPeak', () => ({}))
vi.mock('lib/smartCharge', () => ({}))
vi.mock('lib/tripPlanner', () => ({ geocodeDestination: async () => undefined, planTrip }))
vi.mock('tripView', () => ({}))
vi.mock('madChargeView', () => ({ nearestMadCharge: async () => 'nearest-charger' }))
vi.mock('lib/maintenance', () => ({}))
vi.mock('lib/commandLog', () => ({ noteCommandSent: () => undefined }))
vi.mock('lib/ecoCoach', () => ({}))
vi.mock('lib/batteryGuard', () => ({}))
vi.mock('lib/copilot', () => ({ hasCopilotKey: () => true, askCopilot: async () => 'copilot' }))
vi.mock('lib/mileage', () => ({}))
vi.mock('lib/parking', () => ({}))
vi.mock('lib/chargingLog', () => ({}))
vi.mock('lib/storm', () => ({ getStormClimateRequest: () => 'storm', getStormDuration: () => 15 }))
vi.mock('lib/climate', () => ({
  getWarmClimateRequest: () => 'warm',
  getCoolClimateRequest: () => 'cool',
  getClimateOffRequest: () => 'off',
}))
vi.mock('lib/precondition', () => ({
  runPreconditionCheck,
  setManualDeparture,
  MAX_MANUAL_DEPARTURE: 12 * 60 * 60 * 1000,
}))
vi.mock('lib/innovation', () => ({ isHomeSnapshotRequest: () => false }))
vi.mock('lib/format', () => ({}))
vi.mock('lib/departureTime', async () => await import('../src/lib/departureTime'))
vi.mock('lib/tomorrowPlan', () => ({ runTomorrowPlanCheck: async () => 'tomorrow' }))

const config = {
  customClimates: [
    { name: 'Matin', temp: 21, seatClimate: 'OFF', seatClimateSettings: 'ALL' },
    { name: 'Hiver', temp: 23, seatClimate: 'Heat - High', seatClimateSettings: 'FRONT' },
  ],
  chargeLimits: [
    { name: 'Home', acPercent: 80, dcPercent: 80 },
    { name: 'Road Trip', acPercent: 100, dcPercent: 90 },
  ],
  copilotEnabled: true,
  siriConfirmUnlock: true,
} as unknown as Config

async function ask(request: string) {
  const { processSiriRequest } = await import('../src/siri')
  const sent: unknown[][] = []
  const status = {
    car: { nickName: 'Ioniq' },
    status: { soc: 50, locked: true, lastRemoteStatusCheck: 1 },
  }
  const bl = {
    getConfig: () => config,
    getCachedStatus: () => status,
    getStatus: async () => status,
    getLastCommandSent: () => undefined,
    processRequest: async (type: string, payload: unknown) => sent.push([type, payload]),
  } as unknown as Bluelink
  return { response: await processSiriRequest(config, bl, request), sent }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('Script', { name: () => 'test' })
  vi.stubGlobal('Keychain', { contains: () => false, set: () => undefined, remove: () => undefined })
})

describe('Siri climate requests', () => {
  it.each([
    ["Réchauffe l'auto", 'warm'],
    ['Démarre le chauffage', 'warm'],
    ['Allume le chauffage', 'warm'],
    ['Pars le chauffage', 'warm'],
    ['Démarre la climatisation', 'cool'],
    ["Climatise l'auto", 'cool'],
    ['Pars la clim', 'cool'],
    ['Arrête le chauffage', 'off'],
    ['Éteins la clim', 'off'],
    ['Ferme le chauffage', 'off'],
    ['Arrête la climatisation Matin', 'off'],
    ['Mode tempête', 'storm'],
  ])('%s', async (request, payload) => {
    expect((await ask(request)).sent).toEqual([['climate', payload]])
  })

  it('finds a custom climate by a word that starts like its name', async () => {
    // "matinée" and "matinal" start with "matin"; "mat" is too short to be a match
    const [matinee] = (await ask('Démarre la clim matinée')).sent
    expect(matinee![1]).toMatchObject({ name: 'Matin', enable: true })
    const { sent } = await ask('Démarre la clim mat')
    expect(sent.some(([, payload]) => (payload as { name?: string })?.name === 'Matin')).toBe(false)
  })

  it('starts a custom climate by name, without an empty seat command', async () => {
    const [matin] = (await ask('Démarre la climatisation Matin')).sent
    expect(matin![1]).toMatchObject({ name: 'Matin', enable: true })
    expect(matin![1]).not.toHaveProperty('seatClimateOption')
    const [hiver] = (await ask('Clim Hiver')).sent
    expect(hiver![1]).toMatchObject({ seatClimateOption: { driver: 8, passenger: 8, rearLeft: 0, rearRight: 0 } })
  })

  it('does not read a short keyword inside another word', async () => {
    // "retire" contains "tire" (tyre check) and "Dispars" contains "pars" (departure): both go to the copilot
    expect(await ask('Je me retire de la conversation')).toEqual({ response: 'copilot', sent: [] })
    expect(await ask('Ce cadeau est dispars')).toEqual({ response: 'copilot', sent: [] })
  })

  it('leaves a question about heating to the copilot', async () => {
    expect(await ask('Vais-je arriver à Sherbrooke avec le chauffage?')).toEqual({ response: 'copilot', sent: [] })
  })
})

describe('Siri lock requests', () => {
  it.each([
    "L'auto est-elle barrée?",
    "L'auto est-elle débarrée?",
    "Est-ce que l'auto est verrouillée?",
    'Est-ce que le char est barré?',
    'Est-ce que le char est déverrouillé?',
    'Is the car locked?',
    'Is the car unlocked?',
  ])('only gives the status: %s', async (request) => {
    const { response, sent } = await ask(request)
    expect(sent).toEqual([])
    expect(response).toContain('siri.status.battery')
  })

  it('still runs the orders', async () => {
    expect((await ask("Barre l'auto")).sent).toEqual([['lock', undefined]])
    // "est-ce que" is a question word, not the state "est": the order must still lock
    expect((await ask("Est-ce que tu peux verrouiller l'auto?")).sent).toEqual([['lock', undefined]])
    expect((await ask("Est-ce que tu peux barrer l'auto?")).sent).toEqual([['lock', undefined]])
    expect((await ask("Verrouille l'auto")).sent).toEqual([['lock', undefined]])
    expect((await ask('Lock the car')).sent).toEqual([['lock', undefined]])
    expect(await ask("Débarre l'auto")).toEqual({ response: 'siri.unlock.confirmPrompt', sent: [] })
    expect((await ask('Déverrouille, je confirme')).sent).toEqual([['unlock', undefined]])
  })
})

describe('Siri charge limits', () => {
  it.each([
    ['Limite de recharge Road Trip', 100],
    ['Set Road Trip charge limit', 100],
    ['Limite de recharge Home', 80],
  ])('%s', async (request, acPercent) => {
    expect((await ask(request)).sent).toEqual([['chargeLimit', expect.objectContaining({ acPercent })]])
  })

  it('keeps trip planning', async () => {
    expect(await ask('Trajet vers Québec')).toEqual({ response: 'trip.noDestination', sent: [] })
  })
})

describe('Siri departures', () => {
  it('asks for a unit instead of starting the climate on a bare number', async () => {
    expect(await ask('Je pars avec 2 personnes')).toEqual({ response: 'ready.noDelay', sent: [] })
    expect(await ask('Je pars dans 2 semaines')).toEqual({ response: 'ready.tooFar', sent: [] })
  })

  it('plans a clock time as a time, not as a delay', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 16, 6, 0), toFake: ['Date'] })
    await ask('Je pars à 7 h 30')
    await ask('Je pars dans une heure et demie')
    vi.useRealTimers()
    expect(setManualDeparture.mock.calls.map(([date]) => date)).toEqual([
      new Date(2026, 11, 16, 7, 30),
      new Date(2026, 11, 16, 7, 30),
    ])
  })
})

describe('Siri tomorrow plan', () => {
  it.each(['Plan de demain', 'Quel est le plan de demain?', 'Tomorrow plan'])('%s', async (request) => {
    expect(await ask(request)).toEqual({ response: 'tomorrow', sent: [] })
  })

  it('still plans a trip', async () => {
    await ask('Trajet vers Québec')
    expect(planTrip).not.toHaveBeenCalled() // geocodeDestination is mocked to find nothing
    expect((await ask('Trajet vers Québec')).response).not.toBe('tomorrow')
  })
})

describe('MADCharge read-only Siri lookup', () => {
  it.each(['Trouve-moi une borne rapide', 'Trouve une borne rapide avant mon départ', 'Find a fast charger'])(
    'does not send a vehicle command: %s',
    async (request) => {
      const result = await ask(request)
      expect(result.response).toBe('nearest-charger')
      expect(result.sent).toEqual([])
    },
  )
})

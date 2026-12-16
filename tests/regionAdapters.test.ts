import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'

// base.ts lit Script au chargement. Les modules d'interface (util.ts, bibliothèque scriptable-utils) ne servent pas
// à la conversion testée ici : ils sont remplacés par des mocks vides pour éviter toute dépendance Scriptable.
vi.hoisted(() => {
  Object.assign(globalThis, { Script: { name: () => 'Test' } })
})
vi.mock('../src/lib/util', () => ({
  isNotEmptyObject: (value: object) => Object.keys(value).length > 0,
  getAppLogger: () => ({ log: () => undefined }),
}))
vi.mock('../src/lib/scriptable-utils', () => ({ textInput: () => undefined }))

import { Bluelink } from '../src/lib/bluelink-regions/base'
import { BluelinkCanada } from '../src/lib/bluelink-regions/canada'
import { BluelinkUSA } from '../src/lib/bluelink-regions/usa'
import { BluelinkUSAKia } from '../src/lib/bluelink-regions/usa-kia'
import { BluelinkEurope } from '../src/lib/bluelink-regions/europe'
import { BluelinkIndia } from '../src/lib/bluelink-regions/india'
import { BluelinkAustralia } from '../src/lib/bluelink-regions/australia'
import { initRegionalBluelink } from '../src/lib/bluelink'

// Lit une réponse d'exemple de exampleData/ (aucun appel réseau)
function readExample(name: string) {
  return JSON.parse(readFileSync(new URL(`../exampleData/${name}.json`, import.meta.url), 'utf8'))
}

// DateFormatter de Scriptable : seul le format yyyyMMddHHmmssZ utilisé par l'API canadienne est simulé
class FakeDateFormatter {
  dateFormat = ''
  date(text: string): Date {
    const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(text)
    if (!m) return new Date(NaN)
    return new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!))
  }
}

// Instance sans constructeur ni connexion : seules les fonctions de conversion sont appelées
function canadaWithoutNetwork() {
  const bl = Object.create(BluelinkCanada.prototype) as Record<string, unknown>
  bl.logger = { log: () => undefined }
  bl.config = { debugLogging: false }
  bl.cache = undefined
  return bl as unknown as BluelinkCanada & {
    returnCarStatus: (...args: unknown[]) => ReturnType<BluelinkCanada['returnCarStatus']>
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('adaptateur Canada : conversion du statut (exampleData)', () => {
  it('lit un véhicule non branché en recharge', () => {
    vi.stubGlobal('DateFormatter', FakeDateFormatter)
    const status = readExample('vehicleStatusNotForced').result.status
    const out = canadaWithoutNetwork().returnCarStatus(status, false, 12345)

    expect(out.soc).toBe(71)
    expect(out.range).toBe(281)
    expect(out.isCharging).toBe(false)
    expect(out.chargingPower).toBe(0)
    expect(out.isPluggedIn).toBe(true)
    expect(out.locked).toBe(true)
    expect(out.climate).toBe(false)
    expect(out.twelveSoc).toBe(98)
    expect(out.odometer).toBe(12345)
    // Date de la réponse (UTC), pas l'heure de lecture, quand la commande n'est pas une mise à jour forcée
    expect(out.lastRemoteStatusCheck).toBe(Date.UTC(2025, 0, 21, 0, 20, 26))
  })

  it('lit une recharge en cours : puissance, temps restant, décharge V2L', () => {
    vi.stubGlobal('DateFormatter', FakeDateFormatter)
    const status = readExample('vehicleStatusCharging').result.status
    const out = canadaWithoutNetwork().returnCarStatus(status, false, 1000)

    expect(out.isCharging).toBe(true)
    expect(out.soc).toBe(53)
    expect(out.range).toBe(206)
    expect(out.remainingChargeTimeMins).toBe(325)
    // batteryFstChrgPower vaut 0 : la puissance vient de batteryStndChrgPower (2,7 kW)
    expect(out.chargingPower).toBe(2.7)
    expect(out.dischargePowerKw).toBe(2.7)
  })

  it('lit la climatisation active', () => {
    vi.stubGlobal('DateFormatter', FakeDateFormatter)
    const status = readExample('vehicleStatusConditioning').result.status
    expect(canadaWithoutNetwork().returnCarStatus(status, false, 1).climate).toBe(true)
  })
})

describe('contrat commun des adaptateurs régionaux', () => {
  // Chaque région doit fournir ces trois méthodes ; sinon l'application échoue à l'exécution, pas à la compilation
  const adapters = [
    ['Canada', BluelinkCanada],
    ['USA (Hyundai)', BluelinkUSA],
    ['USA (Kia)', BluelinkUSAKia],
    ['Europe', BluelinkEurope],
    ['Inde', BluelinkIndia],
    ['Australie', BluelinkAustralia],
  ] as const

  for (const [name, adapter] of adapters) {
    it(`${name} hérite de Bluelink et définit login, getCar et getCarStatus`, () => {
      expect(Object.getPrototypeOf(adapter.prototype)).toBe(Bluelink.prototype)
      for (const method of ['login', 'getCar', 'getCarStatus']) {
        expect(typeof (adapter.prototype as unknown as Record<string, unknown>)[method]).toBe('function')
      }
    })
  }
})

describe('sélection de la région', () => {
  it('refuse un constructeur dans une région qu’il ne supporte pas', async () => {
    const config = { manufacturer: 'Kia', auth: { region: 'india' } } as never
    await expect(initRegionalBluelink(config)).rejects.toThrow('not supported in this region')
  })

  it('refuse Genesis en Europe', async () => {
    const config = { manufacturer: 'Genesis', auth: { region: 'europe' } } as never
    await expect(initRegionalBluelink(config)).rejects.toThrow('not supported in this region')
  })

  it('refuse une région inconnue (constructeur absent de regionSupport, donc pas de vérification préalable)', async () => {
    const config = { manufacturer: 'Other', auth: { region: 'mars' } } as never
    await expect(initRegionalBluelink(config)).rejects.toThrow('Something went wrong')
  })
})

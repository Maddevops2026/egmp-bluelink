import { sha256Hex } from './version'

export interface BatteryPassportObservation {
  observedAt: number
  odometer: number
  socPercent: number
  range: number
  estimatedSoh?: number
}

export interface BatteryPassportEntry extends BatteryPassportObservation {
  sequence: number
  previousHash: string
  hash: string
}

export interface BatteryPassport {
  schema: 'mad-battery-passport-v1'
  entries: BatteryPassportEntry[]
}

export interface PassportVerification {
  valid: boolean
  count: number
  brokenAt?: number
  headHash?: string
}

const GENESIS_HASH = '0'.repeat(64)
const MAX_ENTRIES = 1000

function payload(entry: Omit<BatteryPassportEntry, 'hash'>): string {
  return JSON.stringify({
    sequence: entry.sequence,
    observedAt: entry.observedAt,
    odometer: entry.odometer,
    socPercent: entry.socPercent,
    range: entry.range,
    ...(entry.estimatedSoh === undefined ? {} : { estimatedSoh: entry.estimatedSoh }),
    previousHash: entry.previousHash,
  })
}

function validObservation(value: BatteryPassportObservation): boolean {
  return (
    [value.observedAt, value.odometer, value.socPercent, value.range].every(Number.isFinite) &&
    value.observedAt > 0 &&
    value.observedAt <= 8640000000000000 &&
    value.odometer >= 0 &&
    value.socPercent >= 0 &&
    value.socPercent <= 100 &&
    value.range >= 0 &&
    (value.estimatedSoh === undefined ||
      (Number.isFinite(value.estimatedSoh) && value.estimatedSoh >= 0.5 && value.estimatedSoh <= 1.2))
  )
}

export function createBatteryPassport(): BatteryPassport {
  return { schema: 'mad-battery-passport-v1', entries: [] }
}

export function appendPassportObservation(
  passport: BatteryPassport,
  observation: BatteryPassportObservation,
): BatteryPassport | undefined {
  const verification = verifyBatteryPassport(passport)
  const previous = passport.entries[passport.entries.length - 1]
  if (
    !verification.valid ||
    !validObservation(observation) ||
    passport.entries.length >= MAX_ENTRIES ||
    (previous && (observation.observedAt <= previous.observedAt || observation.odometer < previous.odometer))
  )
    return undefined

  const withoutHash = {
    ...observation,
    sequence: passport.entries.length + 1,
    previousHash: previous?.hash ?? GENESIS_HASH,
  }
  const entry: BatteryPassportEntry = { ...withoutHash, hash: sha256Hex(payload(withoutHash)) }
  return { schema: passport.schema, entries: [...passport.entries, entry] }
}

export function verifyBatteryPassport(passport: BatteryPassport): PassportVerification {
  if (passport?.schema !== 'mad-battery-passport-v1' || !Array.isArray(passport.entries))
    return { valid: false, count: 0, brokenAt: 0 }
  let previousHash = GENESIS_HASH
  for (let index = 0; index < passport.entries.length; index++) {
    const entry = passport.entries[index]!
    const withoutHash = {
      sequence: entry.sequence,
      observedAt: entry.observedAt,
      odometer: entry.odometer,
      socPercent: entry.socPercent,
      range: entry.range,
      ...(entry.estimatedSoh === undefined ? {} : { estimatedSoh: entry.estimatedSoh }),
      previousHash: entry.previousHash,
    }
    if (
      !validObservation(entry) ||
      entry.sequence !== index + 1 ||
      entry.previousHash !== previousHash ||
      entry.hash !== sha256Hex(payload(withoutHash))
    )
      return { valid: false, count: index, brokenAt: index + 1, headHash: previousHash }
    previousHash = entry.hash
  }
  return {
    valid: true,
    count: passport.entries.length,
    headHash: passport.entries.length > 0 ? previousHash : undefined,
  }
}

export function exportBatteryPassport(passport: BatteryPassport): string | undefined {
  const verification = verifyBatteryPassport(passport)
  if (!verification.valid) return undefined
  return JSON.stringify(
    {
      schema: passport.schema,
      exportedAt: new Date().toISOString(),
      integrity: { algorithm: 'SHA-256', headHash: verification.headHash ?? null, entries: verification.count },
      observations: passport.entries,
      privacy: 'Anonymous export: vehicle identity, position, account and trip details are excluded.',
    },
    null,
    2,
  )
}

function storageKey(): string {
  return `egmp-bluelink-battery-passport-${Script.name().replaceAll(' ', '')}`
}

export function readBatteryPassport(): BatteryPassport {
  try {
    if (!Keychain.contains(storageKey())) return createBatteryPassport()
    return JSON.parse(Keychain.get(storageKey())) as BatteryPassport
  } catch (_error) {
    return { schema: 'invalid-battery-passport' as BatteryPassport['schema'], entries: [] }
  }
}

export function saveBatteryPassport(passport: BatteryPassport): boolean {
  if (!verifyBatteryPassport(passport).valid) return false
  try {
    Keychain.set(storageKey(), JSON.stringify(passport))
    return true
  } catch (_error) {
    return false
  }
}

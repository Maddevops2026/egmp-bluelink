import type { Status } from './bluelink-regions/base'

export interface TwelveVoltSample {
  time: number
  percent: number
  odometer: number
  charging: boolean
  plugged: boolean
}

export type ZeroStrandLevel = 'normal' | 'watch' | 'intervene' | 'critical'
export type ZeroStrandReason = 'lowLevel' | 'veryLowLevel' | 'persistentLow' | 'parkedDecline'

export interface ZeroStrandRisk {
  level: ZeroStrandLevel
  score: number
  reasons: ZeroStrandReason[]
  sampleCount: number
  latestPercent?: number
  declinePercent?: number
}

const DAY = 86400000
const MAX_SAMPLES = 180

function validSample(sample: TwelveVoltSample): boolean {
  return (
    [sample.time, sample.percent, sample.odometer].every(Number.isFinite) &&
    sample.time > 0 &&
    sample.percent > 0 &&
    sample.percent <= 100 &&
    sample.odometer >= 0
  )
}

export function assessZeroStrand(samples: TwelveVoltSample[], now: number): ZeroStrandRisk {
  const usable = samples
    .filter((sample) => validSample(sample) && sample.time <= now && sample.time >= now - 30 * DAY)
    .sort((a, b) => a.time - b.time)
  const latest = usable[usable.length - 1]
  if (!latest) return { level: 'normal', score: 0, reasons: [], sampleCount: 0 }

  let score = 0
  const reasons: ZeroStrandReason[] = []
  if (latest.percent <= 40) {
    score += 60
    reasons.push('veryLowLevel')
  } else if (latest.percent <= 55) {
    score += 35
    reasons.push('lowLevel')
  }

  const lowReadings = usable.slice(-5).filter((sample) => sample.percent <= 60).length
  if (lowReadings >= 3) {
    score += 20
    reasons.push('persistentLow')
  }

  const declineStart = [...usable]
    .reverse()
    .find(
      (sample) =>
        latest.time - sample.time >= 6 * 3600000 &&
        latest.time - sample.time <= 72 * 3600000 &&
        sample.odometer === latest.odometer &&
        !sample.charging,
    )
  const declinePercent = declineStart ? declineStart.percent - latest.percent : undefined
  if (declinePercent !== undefined && declinePercent >= 15) {
    score += 30
    reasons.push('parkedDecline')
  }

  score = Math.min(score, 100)
  const level: ZeroStrandLevel = score >= 70 ? 'critical' : score >= 40 ? 'intervene' : score >= 20 ? 'watch' : 'normal'
  return { level, score, reasons, sampleCount: usable.length, latestPercent: latest.percent, declinePercent }
}

function key(): string {
  return `egmp-bluelink-zero-strand-${Script.name().replaceAll(' ', '')}`
}

export function readZeroStrandSamples(): TwelveVoltSample[] {
  try {
    if (!Keychain.contains(key())) return []
    const parsed = JSON.parse(Keychain.get(key())) as unknown
    return Array.isArray(parsed) ? parsed.filter(validSample) : []
  } catch (_error) {
    return []
  }
}

export function recordZeroStrandStatus(status: Status): void {
  try {
    const s = status.status
    const sample: TwelveVoltSample = {
      time: s.lastRemoteStatusCheck,
      percent: s.twelveSoc,
      odometer: Math.max(s.odometer || 0, status.car.odometer || 0),
      charging: s.isCharging,
      plugged: s.isPluggedIn,
    }
    if (!validSample(sample)) return
    const samples = readZeroStrandSamples()
    if (samples.some((saved) => saved.time === sample.time)) return
    const recent = [...samples, sample]
      .filter((saved) => saved.time >= sample.time - 90 * DAY)
      .sort((a, b) => a.time - b.time)
      .slice(-MAX_SAMPLES)
    Keychain.set(key(), JSON.stringify(recent))
  } catch (_error) {
    // Diagnostic history must never break a status refresh.
  }
}

export function exportZeroStrandDiagnostic(samples: TwelveVoltSample[], now: number): string {
  const valid = samples
    .filter(validSample)
    .sort((a, b) => a.time - b.time)
    .slice(-MAX_SAMPLES)
  return JSON.stringify(
    {
      schema: 'mad-zero-strand-v1',
      generatedAt: new Date(now).toISOString(),
      risk: assessZeroStrand(valid, now),
      samples: valid,
      privacy: 'Anonymous diagnostic with identity, position and travel details excluded.',
      disclaimer: 'Risk indicator from Bluelink percentages, not a diagnosis or guaranteed failure prediction.',
    },
    null,
    2,
  )
}

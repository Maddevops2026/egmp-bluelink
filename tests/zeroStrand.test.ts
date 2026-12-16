import { describe, expect, it } from 'vitest'
import { assessZeroStrand, exportZeroStrandDiagnostic, type TwelveVoltSample } from '../src/lib/zeroStrand'

const HOUR = 3600000
const now = Date.UTC(2026, 11, 16, 21)
const sample = (ageHours: number, percent: number, odometer = 10000): TwelveVoltSample => ({
  time: now - ageHours * HOUR,
  percent,
  odometer,
  charging: false,
  plugged: false,
})

describe('Zero-Strand risk', () => {
  it('keeps a healthy stable battery normal', () => {
    expect(assessZeroStrand([sample(24, 88), sample(0, 86)], now)).toMatchObject({ level: 'normal', score: 0 })
  })

  it('flags persistent low readings for intervention', () => {
    expect(assessZeroStrand([sample(48, 59), sample(24, 55), sample(0, 52)], now)).toMatchObject({
      level: 'intervene',
      score: 55,
      reasons: ['lowLevel', 'persistentLow'],
    })
  })

  it('makes a severe parked decline critical', () => {
    const risk = assessZeroStrand([sample(24, 70), sample(0, 38)], now)
    expect(risk).toMatchObject({ level: 'critical', score: 90, declinePercent: 32 })
    expect(risk.reasons).toEqual(['veryLowLevel', 'parkedDecline'])
  })

  it('does not call driving a parked decline', () => {
    expect(assessZeroStrand([sample(24, 80, 9900), sample(0, 50, 10000)], now).reasons).not.toContain(
      'parkedDecline',
    )
  })

  it('exports an anonymous diagnostic', () => {
    const exported = exportZeroStrandDiagnostic([sample(0, 50)], now)
    expect(exported).toContain('mad-zero-strand-v1')
    expect(exported).not.toMatch(/vin|latitude|longitude|destination|accountId/i)
  })
})

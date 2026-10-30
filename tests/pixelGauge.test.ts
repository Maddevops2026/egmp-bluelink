import { describe, expect, it } from 'vitest'
import { GAUGE_PIXELS, gaugeSegments } from '../src/lib/pixelGauge'

describe('pixel gauge segments', () => {
  it('lights one pixel per started ten percent', () => {
    expect(gaugeSegments(78, false).filled).toBe(8)
    expect(gaugeSegments(80, false).filled).toBe(8)
    expect(gaugeSegments(81, false).filled).toBe(9)
    expect(gaugeSegments(100, false).filled).toBe(GAUGE_PIXELS)
  })

  it('shows at least one pixel while there is some charge, and none at zero', () => {
    expect(gaugeSegments(4, false).filled).toBe(1)
    expect(gaugeSegments(0, false).filled).toBe(0)
  })

  it('uses the low battery colors only when not charging', () => {
    expect(gaugeSegments(15, false).tone).toBe('red')
    expect(gaugeSegments(16, false).tone).toBe('orange')
    expect(gaugeSegments(30, false).tone).toBe('orange')
    expect(gaugeSegments(31, false).tone).toBe('green')
    expect(gaugeSegments(10, true).tone).toBe('blue')
    expect(gaugeSegments(90, true).tone).toBe('blue')
  })

  it('clamps invalid values instead of drawing outside the gauge', () => {
    expect(gaugeSegments(150, false).filled).toBe(GAUGE_PIXELS)
    expect(gaugeSegments(-5, false).filled).toBe(0)
    expect(gaugeSegments(Number.NaN, false)).toEqual({ filled: 0, tone: 'red' })
  })
})

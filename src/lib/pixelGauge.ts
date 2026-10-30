import { StatusColor, statusColorValue } from './theme'

/** Number of square pixels in the gauge (one pixel is about 10 % of the battery). */
export const GAUGE_PIXELS = 10

export interface GaugeSegments {
  /** Pixels lit, from 0 to GAUGE_PIXELS. Any charge above 0 % lights at least one pixel. */
  filled: number
  /** Status color of the lit pixels */
  tone: StatusColor
}

/**
 * Decides how many pixels are lit and in which color.
 * Charging wins over the low battery colors: someone who is plugged in is not worried by a low level.
 * @param soc - Battery state of charge in percent (values outside 0-100 are clamped)
 * @param isCharging - True while the car is charging
 * @returns The lit pixels and their color
 */
export function gaugeSegments(soc: number, isCharging: boolean): GaugeSegments {
  const level = Number.isFinite(soc) ? Math.min(100, Math.max(0, soc)) : 0
  const filled = Math.ceil((level / 100) * GAUGE_PIXELS)
  const tone: StatusColor = isCharging ? 'blue' : level <= 15 ? 'red' : level <= 30 ? 'orange' : 'green'
  return { filled, tone }
}

/** Color of the unlit pixels: a quiet grey that stays visible on both appearances. */
function emptyPixelColor(isDark: boolean): Color {
  return new Color(isDark ? '2B3A47' : 'C5D0D8')
}

/**
 * Draws the pixel gauge, inspired by the pixel design of the Ioniq 5.
 * A drawn image cannot follow the iPhone appearance by itself, so the colors are picked for the current appearance
 * and the image is drawn again at every render. The image is decorative: the percentage is always written next to it.
 * @param soc - Battery state of charge in percent
 * @param isCharging - True while the car is charging
 * @param isDark - True when the iPhone uses the dark appearance
 * @returns The gauge image
 */
export function drawPixelGauge(soc: number, isCharging: boolean, isDark: boolean): Image {
  const width = 600
  const height = 48
  const { filled, tone } = gaugeSegments(soc, isCharging)
  const gap = (width - height * GAUGE_PIXELS) / (GAUGE_PIXELS - 1)
  const context = new DrawContext()
  context.size = new Size(width, height)
  context.opaque = false
  context.respectScreenScale = true
  for (let index = 0; index < GAUGE_PIXELS; index++) {
    context.setFillColor(index < filled ? statusColorValue(tone, isDark) : emptyPixelColor(isDark))
    context.fillRect(new Rect(index * (height + gap), 0, height, height))
  }
  return context.getImage()
}

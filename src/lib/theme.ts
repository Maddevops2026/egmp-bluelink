/**
 * Light / dark theme helpers.
 *
 * - Widgets follow the widget theme preference: 'auto' (default) uses Color.dynamic so iOS picks the light or dark
 *   variant itself (Device.isUsingDarkAppearance() is not reliable inside widgets), 'light' / 'dark' force a variant.
 * - App screens (UITable) always follow the iPhone appearance: their background is drawn by the system and cannot
 *   be forced, so forcing our own text colors there would make text unreadable.
 */

export type ThemePreference = 'auto' | 'light' | 'dark'

export const THEME_OPTIONS: ThemePreference[] = ['auto', 'light', 'dark']

// Module state - kept free of any config import to avoid circular imports (see lib/i18n for the same pattern)
let themePreference: ThemePreference = 'auto'

/**
 * Sets the widget theme preference (from the user config).
 * @param preference - 'auto' to follow the iPhone appearance, or a forced theme
 */
export function setThemePreference(preference: ThemePreference | undefined) {
  themePreference = preference && THEME_OPTIONS.includes(preference) ? preference : 'auto'
}

/**
 * Color that adapts to the iPhone appearance - for app screens.
 * @param light - Color used in light mode
 * @param dark - Color used in dark mode
 * @returns A dynamic color
 */
export function adaptiveColor(light: Color, dark: Color): Color {
  return Color.dynamic(light, dark)
}

/**
 * Color for widgets, honouring the widget theme preference.
 * @param light - Color used with the light theme
 * @param dark - Color used with the dark theme
 * @returns The forced variant, or a dynamic color when the preference is 'auto'
 */
export function widgetColor(light: Color, dark: Color): Color {
  if (themePreference === 'light') return light
  if (themePreference === 'dark') return dark
  return Color.dynamic(light, dark)
}

/**
 * Background of the battery panel on the main screen (snow in light mode, deep blue-grey in dark mode).
 * @returns A dynamic color that follows the iPhone appearance
 */
export function panelColor(): Color {
  return adaptiveColor(new Color('E6EEF3'), new Color('15232E'))
}

/** @returns Widget background color (white / black) */
export function widgetBackgroundColor(): Color {
  return widgetColor(new Color('FFFFFF'), new Color('000000'))
}

/** @returns Widget main text and neutral icon color (black / white) */
export function widgetTextColor(): Color {
  return widgetColor(Color.black(), Color.white())
}

// Status colors. The system colors (Color.green() etc.) are kept for dark backgrounds where they contrast well,
// darker variants (Apple "increased contrast" system colors) are used on light backgrounds so text stays readable.
const STATUS_COLORS = {
  green: { light: '248A3D', dark: () => Color.green() },
  orange: { light: 'C93400', dark: () => Color.orange() },
  red: { light: 'D70015', dark: () => Color.red() },
  blue: { light: '0040DD', dark: () => Color.blue() },
}

export type StatusColor = keyof typeof STATUS_COLORS

/**
 * Readable status color for app screens (follows the iPhone appearance).
 * @param name - Status color name
 * @returns A dynamic color with a darker variant in light mode
 */
export function statusColor(name: StatusColor): Color {
  return adaptiveColor(new Color(STATUS_COLORS[name].light), STATUS_COLORS[name].dark())
}

/**
 * Status color for one given appearance, for drawn images (a DrawContext cannot use a dynamic color).
 * @param name - Status color name
 * @param isDark - True for the dark appearance
 * @returns The light variant (darker, readable on white) or the system color used on dark backgrounds
 */
export function statusColorValue(name: StatusColor, isDark: boolean): Color {
  return isDark ? STATUS_COLORS[name].dark() : new Color(STATUS_COLORS[name].light)
}

/**
 * Readable status color for widgets (honours the widget theme preference).
 * @param name - Status color name
 * @returns The color matching the widget theme
 */
export function widgetStatusColor(name: StatusColor): Color {
  return widgetColor(new Color(STATUS_COLORS[name].light), STATUS_COLORS[name].dark())
}

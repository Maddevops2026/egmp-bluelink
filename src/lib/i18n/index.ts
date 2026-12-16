import en, { TranslationKey } from './en'
import fr from './fr'

export type { TranslationKey } from './en'

/** Languages the app is translated into. English is the reference / fallback language. */
export type Language = 'en' | 'fr'

/** User preference stored in config - 'auto' follows the iPhone language. */
export type LanguagePreference = 'auto' | Language

export const SUPPORTED_LANGUAGES: Language[] = ['en', 'fr']

const translations: Record<Language, Partial<Record<TranslationKey, string>>> = {
  en: en,
  fr: fr,
}

// Module state - kept free of any config import so this module can be used everywhere
// (including the bundled scriptable-utils library) without circular imports.
let languagePreference: LanguagePreference = 'auto'

/**
 * Sets the language preference (from the user config).
 * Called once the config is loaded, and again whenever the settings are saved.
 * @param preference - 'auto' to follow the iPhone language, or a forced language
 */
export function setLanguagePreference(preference: LanguagePreference | undefined) {
  languagePreference =
    preference && (preference === 'auto' || SUPPORTED_LANGUAGES.includes(preference)) ? preference : 'auto'
}

/**
 * Detects the iPhone language. Any code starting with "fr" (fr, fr-CA, fr-FR, ...) gives French, otherwise English.
 * @returns The language to use when the preference is 'auto'
 */
export function getDeviceLanguage(): Language {
  try {
    return Device.language().toLowerCase().startsWith('fr') ? 'fr' : 'en'
  } catch (_error) {
    return 'en'
  }
}

/**
 * @returns The language currently used to display strings
 */
export function getLanguage(): Language {
  return languagePreference === 'auto' ? getDeviceLanguage() : languagePreference
}

/**
 * Locale passed to Date.toLocaleString() so dates follow the displayed language.
 * When the language is 'auto' we keep the original behaviour (undefined = iPhone locale).
 * When a language is forced we combine it with the iPhone region (ex: fr + CA = fr-CA).
 * @returns A BCP 47 locale string, or undefined for the system locale
 */
export function getLocale(): string | undefined {
  if (languagePreference === 'auto') return undefined
  let region: string
  try {
    // Device.locale() returns values like "en_CA"
    region = Device.locale().split(/[_-]/)[1] || ''
  } catch (_error) {
    region = ''
  }
  return region ? `${languagePreference}-${region}` : languagePreference
}

/**
 * Translates a key into the current language, falling back to English when the key is missing.
 * @param key - Translation key, as defined in en.ts
 * @param params - Values replacing the {name} placeholders in the string
 * @returns The translated string
 */
export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  const value = translations[getLanguage()][key] ?? en[key]
  if (!params) return value
  return value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
}

/**
 * Translates a key into a specific language, whatever the current preference (English fallback included).
 * @param language - Language to translate into
 * @param key - Translation key, as defined in en.ts
 * @returns The translated string
 */
export function tFor(language: Language, key: TranslationKey): string {
  return translations[language][key] ?? en[key]
}

/**
 * Translates a key that is built at runtime (ex: a stored config value such as a seat level).
 * Unknown keys return the provided fallback, so stored values are always displayed even without a translation.
 * @param key - Translation key built at runtime
 * @param fallback - Value displayed when the key does not exist
 * @returns The translated string, or the fallback
 */
export function tOptional(key: string, fallback: string): string {
  return key in en ? t(key as TranslationKey) : fallback
}

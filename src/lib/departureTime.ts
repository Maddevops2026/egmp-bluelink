// Hours and minutes written as words, compounds first so "vingt-cinq" is not read as "vingt" or "cinq"
// (Siri dictation usually writes digits anyway)
const NUMBER_WORDS: [string, number][] = [
  ['cinquante-cinq', 55],
  ['quarante-cinq', 45],
  ['trente-cinq', 35],
  ['vingt-cinq', 25],
  ['vingt-trois', 23],
  ['vingt-deux', 22],
  ['vingt et une', 21],
  ['dix-neuf', 19],
  ['dix-huit', 18],
  ['dix-sept', 17],
  ['fifty-five', 55],
  ['fifty five', 55],
  ['forty-five', 45],
  ['forty five', 45],
  ['thirty-five', 35],
  ['thirty five', 35],
  ['twenty-five', 25],
  ['twenty five', 25],
  ['soixante', 60],
  ['cinquante', 50],
  ['quarante', 40],
  ['trente', 30],
  ['vingt', 20],
  ['seize', 16],
  ['quinze', 15],
  ['quatorze', 14],
  ['treize', 13],
  ['douze', 12],
  ['onze', 11],
  ['dix', 10],
  ['neuf', 9],
  ['huit', 8],
  ['sept', 7],
  ['six', 6],
  ['cinq', 5],
  ['quatre', 4],
  ['trois', 3],
  ['deux', 2],
  ['une', 1],
  ['un', 1],
  ['sixty', 60],
  ['fifty', 50],
  ['forty', 40],
  ['thirty', 30],
  ['twenty', 20],
  ['fifteen', 15],
  ['twelve', 12],
  ['eleven', 11],
  ['ten', 10],
  ['nine', 9],
  ['eight', 8],
  ['seven', 7],
  ['five', 5],
  ['four', 4],
  ['three', 3],
  ['two', 2],
  ['one', 1],
]

// "h", "heures", "hours" or ":" between hours and minutes, also when glued to the digits ("7h30")
const HOUR_MARK = '(?:heures?|hours?|h)(?![a-z])'
// Minutes after the hours: "30", "et demie", "et quart", "moins quart", "and a half"
const MINUTES_PART =
  '(?:\\s*(?:et\\s+|and\\s+)?(\\d{1,2})(?!\\d)|\\s+(et demie?|and a half|et (?:un )?quart|and a quarter|moins (?:le |un )?quart))?'

/**
 * Writes the number words placed before a time unit as digits: "deux heures" becomes "2 heures".
 * @param request - Normalized request (lower case, no accents)
 * @returns The request with digits
 */
function replaceNumberWords(request: string): string {
  return NUMBER_WORDS.reduce(
    (text, [word, value]) =>
      text.replace(
        // a compound that is not in the list ("quatre-vingt-dix") is left as is rather than read wrong
        new RegExp(`(^|[^a-z0-9-])${word}(?=\\s*(?:heures?|hours?|h|minutes?|min)(?![a-z]))`, 'g'),
        `$1${value}`,
      ),
    request,
  )
}

function getMinutes(digits: string | undefined, words: string | undefined): number {
  if (digits) return Number(digits)
  if (!words) return 0
  if (/demi|half/.test(words)) return 30
  return words.startsWith('moins') ? -15 : 15
}

/**
 * Reads a delay from a dictated sentence (departure, parking meter).
 * Understands "10 minutes", "10 min", "1 h 30", "1h30", "une heure et demie", "deux heures", "une demi-heure",
 * "un quart d'heure", "dix minutes", "half an hour", "an hour", "ten minutes" and a bare number of minutes.
 * @param request - Normalized request (lower case, no accents)
 * @param allowBareMinutes - When false, a number with no unit is not a delay ("je pars avec 2 personnes" must not mean
 *   2 minutes). Parking uses the default, departures do not.
 * @returns The delay in minutes, or undefined when none is found
 */
export function parseDelay(request: string, allowBareMinutes = true): number | undefined {
  const text = replaceNumberWords(request).replace(/\b(?:an|a) hour\b/g, '1 hour')
  const hours = text.match(new RegExp(`(\\d+)\\s*(?:${HOUR_MARK}|:(?=\\d))${MINUTES_PART}`))
  // "half an hour" and "a quarter of an hour" also contain "an hour"
  if (/half 1 hour|half hour|demi[- ]heure/.test(text) && !(hours && /demi[- ]heure/.test(text))) return 30
  if (/(?:trois|3) quarts? d'heure/.test(text)) return 45
  if (/quart d'heure|quarter of 1 hour|quarter hour/.test(text)) return 15
  if (hours) return Number(hours[1]) * 60 + getMinutes(hours[2], hours[3])
  // a number followed by "minutes" is always a delay ("dans 10 minutes"); a bare number only when allowed
  const minutesUnit = text.match(/(\d+)\s*(?:minutes?|mins?)\b/)
  if (minutesUnit) return Number(minutesUnit[1])
  const digits = text.match(/(\d+)/)
  return digits && allowBareMinutes ? Number(digits[1]) : undefined
}

/**
 * Reads a clock time from a dictated sentence: "je pars à 7 h 30", "vers 16h", "à midi", "leaving at 7:30 am".
 * A delay ("dans 2 heures", "in 2 hours") is not a clock time.
 * Without "du matin / du soir" or "am / pm", an hour up to 12 means its next occurrence, morning or evening: "à 7 h"
 * is 7 PM when said at noon, and 7 AM when said at 10 PM. The Siri response always says the time that was understood.
 * @param request - Normalized request (lower case, no accents)
 * @param now - Reference time
 * @returns The next date at this time, or undefined when the sentence has no clock time
 */
export function parseClockTime(request: string, now: Date): Date | undefined {
  const text = replaceNumberWords(request)
  if (/\b(?:dans|d'ici|in)\s+(?:environ\s+|about\s+)?(?:\d|une?\b|an?\b|half\b|trois quarts)/.test(text))
    return undefined

  let hour: number
  let minutes: number
  let isExact = true // the 24 hour clock leaves no doubt between morning and evening

  const noonOrMidnight = text.match(/\b(?:a|vers|pour|at)\s+(midi|noon|minuit|midnight)\b(\s+(?:et demie?|et quart))?/)
  if (noonOrMidnight) {
    hour = /midi|noon/.test(noonOrMidnight[1] || '') ? 12 : 0
    minutes = getMinutes(undefined, noonOrMidnight[2]?.trim())
  } else {
    const french = text.match(
      new RegExp(`\\b(?:a|vers|pour|at|around|by)\\s+(\\d{1,2})\\s*(?:${HOUR_MARK}|:(?=\\d))${MINUTES_PART}`),
    )
    const english = text.match(/\b(?:at|around|by)\s+(\d{1,2})(?!\s*(?:\d|min))/)
    // "je pars à 7" with no "h": only at the end of the sentence or before "du matin / du soir" or "svp"
    const frenchBareHour = text.match(/\b(?:a|vers)\s+(\d{1,2})(?=\s*(?:$|du\b|de\b|svp\b|s il\b))/)
    const match = french || english || frenchBareHour
    if (!match) return undefined
    hour = Number(match[1])
    minutes = getMinutes(match[2], match[3])
    if (hour > 23 || minutes > 59) return undefined

    const isMorning = /\bdu matin\b|\ba\.?m\b|\bin the morning\b/.test(text)
    const isEvening = /\bdu soir\b|\bde l'apres[- ]midi\b|\bp\.?m\b|\bin the (?:evening|afternoon)\b/.test(text)
    if (isMorning && hour === 12) hour = 0
    else if (isEvening && hour < 12) hour += 12
    isExact = isMorning || isEvening || hour > 12 || hour === 0
  }

  const getNext = (candidateHour: number) => {
    const date = new Date(now.getTime())
    date.setHours(candidateHour, minutes, 0, 0)
    if (date.getTime() <= now.getTime()) date.setDate(date.getDate() + 1)
    return date
  }
  const first = getNext(hour)
  if (isExact) return first
  const other = getNext((hour + 12) % 24)
  return other < first ? other : first
}

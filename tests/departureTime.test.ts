import { describe, expect, it } from 'vitest'
import { parseClockTime, parseDelay } from '../src/lib/departureTime'

describe('parseDelay', () => {
  it.each([
    ['je pars dans 10 minutes', 10],
    ['je pars dans dix minutes', 10],
    ['je pars dans vingt-cinq minutes', 25],
    ['je pars dans 1 h 30', 90],
    ['je pars dans 1h30', 90],
    ['je pars dans une heure', 60],
    ['je pars dans une heure et demie', 90],
    ['je pars dans une heure et quart', 75],
    ['je pars dans deux heures', 120],
    ['je pars dans une demi-heure', 30],
    ["je pars dans un quart d'heure", 15],
    ["je pars dans trois quarts d'heure", 45],
    ["i'm leaving in half an hour", 30],
    ["i'm leaving in an hour", 60],
    ["i'm leaving in an hour and a half", 90],
    ["i'm leaving in ten minutes", 10],
    ['parcometre 2 heures', 120],
    ['parking meter 90 minutes', 90],
    ['je pars', undefined],
  ])('%s', (request, minutes) => expect(parseDelay(request)).toBe(minutes))

  it('does not read a bare number as minutes for a departure', () => {
    expect(parseDelay('je pars avec 2 personnes', false)).toBeUndefined()
    expect(parseDelay('je pars dans 10 minutes', false)).toBe(10)
  })
})

describe('parseClockTime', () => {
  const at = (day: number, hour: number, minutes = 0) => new Date(2026, 11, day, hour, minutes)
  it.each([
    ['je pars a 7 h 30', at(16, 6), at(16, 7, 30)],
    ['je pars a 7h30', at(16, 6), at(16, 7, 30)],
    ['je pars a 7:30', at(16, 6), at(16, 7, 30)],
    ['je pars a sept heures et demie', at(16, 6), at(16, 7, 30)],
    ['je pars a 8 heures moins quart', at(16, 6), at(16, 7, 45)],
    ['je pars a 7 h', at(16, 22), at(17, 7)],
    ['je pars a 7 h', at(16, 12), at(16, 19)],
    ['je pars a 7 h du matin', at(16, 20), at(17, 7)],
    ['je pars vers 5 h du soir', at(16, 8), at(16, 17)],
    ['je pars a 16 h', at(16, 8), at(16, 16)],
    ['je pars a dix-huit heures', at(16, 8), at(16, 18)],
    ['je pars a midi', at(16, 8), at(16, 12)],
    ["i'm leaving at 7:30 am", at(16, 22), at(17, 7, 30)],
    ["i'm leaving at 5 pm", at(16, 8), at(16, 17)],
    ["i'm leaving at 7", at(16, 6), at(16, 7)],
    // without "h", a bare hour is a clock time at the end of the sentence
    ['je pars a 7', at(16, 6), at(16, 7)],
    ['je pars a 7 du matin', at(16, 20), at(17, 7)],
  ])('%s', (request, now, expected) => expect(parseClockTime(request, now)).toEqual(expected))

  it.each([
    'je pars dans 10 minutes',
    'je pars dans 2 heures',
    "i'm leaving in 2 hours",
    'je pars',
    'je pars a 45 h',
    'je pars avec 2 personnes',
  ])('no clock time: %s', (request) => expect(parseClockTime(request, at(16, 6))).toBeUndefined())
})

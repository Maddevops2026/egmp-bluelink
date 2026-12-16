import { describe, expect, it } from 'vitest'
import en from '../src/lib/i18n/en'
import fr from '../src/lib/i18n/fr'

// Vérifie que la traduction française suit le texte anglais de référence (en.ts), clé par clé
const enKeys = Object.keys(en).sort()
const frKeys = Object.keys(fr).sort()

/**
 * Liste les paramètres d'un texte, par exemple {count} ou {file}.
 * @param text - Texte traduit
 * @returns Noms des paramètres, triés
 */
function placeholdersOf(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!).sort()
}

describe('traductions françaises', () => {
  it('ont toutes les clés du texte anglais de référence', () => {
    const missing = enKeys.filter((key) => !frKeys.includes(key))
    expect(missing).toEqual([])
  })

  it("n'ont pas de clé absente de l'anglais", () => {
    const extra = frKeys.filter((key) => !enKeys.includes(key))
    expect(extra).toEqual([])
  })

  it('gardent les mêmes paramètres {…} que le texte anglais', () => {
    // Un paramètre oublié ferait apparaître "{count}" brut à l'écran
    const mismatches = enKeys
      .filter((key) => frKeys.includes(key))
      .filter((key) => {
        const frText = fr[key as keyof typeof fr] as string
        return placeholdersOf(en[key as keyof typeof en] as string).join() !== placeholdersOf(frText).join()
      })
    expect(mismatches).toEqual([])
  })

  it('ne laissent aucun texte vide', () => {
    const empty = frKeys.filter((key) => (fr[key as keyof typeof fr] as string).trim() === '')
    expect(empty).toEqual([])
  })
})

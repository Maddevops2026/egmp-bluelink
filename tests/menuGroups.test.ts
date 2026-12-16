import { describe, expect, it } from 'vitest'
import { MENU_GROUPS, MENU_ITEM_TITLE_KEYS, menuHelpKey, toggleMenuGroup } from '../src/lib/menuGroups'
import en from '../src/lib/i18n/en'
import fr from '../src/lib/i18n/fr'

describe('main screen tool groups', () => {
  const allItems = MENU_GROUPS.flatMap((group) => group.items)

  it('lists every tool once, in a single group', () => {
    expect(new Set(allItems).size).toBe(allItems.length)
    expect(allItems).toHaveLength(28)
  })

  it('has unique, non-empty groups', () => {
    expect(new Set(MENU_GROUPS.map((group) => group.id)).size).toBe(MENU_GROUPS.length)
    for (const group of MENU_GROUPS) expect(group.items.length).toBeGreaterThan(0)
  })

  it('has a title in English and in French for every group', () => {
    for (const group of MENU_GROUPS) {
      expect(en[group.titleKey]).toBeTruthy()
      expect(fr[group.titleKey]).toBeTruthy()
    }
    expect(en['menu.groupTitle']).toContain('{count}')
    expect(fr['menu.groupTitle']).toContain('{count}')
  })

  it('has the same short row labels in English and in French', () => {
    const shortKeys = (dictionary: Record<string, string>) =>
      Object.keys(dictionary)
        .filter((key) => key.startsWith('menu.item.'))
        .sort()
    expect(shortKeys(en)).toHaveLength(8)
    expect(shortKeys(fr)).toEqual(shortKeys(en))
  })

  it('has a title and a help text in English and in French for every tool', () => {
    for (const id of allItems) {
      expect(en[MENU_ITEM_TITLE_KEYS[id]], `title of ${id} (en)`).toBeTruthy()
      expect(fr[MENU_ITEM_TITLE_KEYS[id]], `title of ${id} (fr)`).toBeTruthy()
      expect(en[menuHelpKey(id)], `help of ${id} (en)`).toBeTruthy()
      expect(fr[menuHelpKey(id)], `help of ${id} (fr)`).toBeTruthy()
    }
  })

  it('has no help text without a tool', () => {
    const helpKeys = Object.keys(en).filter((key) => key.startsWith('help.'))
    expect(helpKeys.sort()).toEqual(allItems.map((id) => menuHelpKey(id)).sort())
  })

  it('opens a closed group and closes an open one without touching the others', () => {
    expect(toggleMenuGroup([], 'trips')).toEqual(['trips'])
    expect(toggleMenuGroup(['trips', 'labs'], 'trips')).toEqual(['labs'])
    expect(toggleMenuGroup(['labs'], 'tools')).toEqual(['labs', 'tools'])
  })
})

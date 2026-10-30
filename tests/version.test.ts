import { describe, expect, it } from 'vitest'
import { Version } from '../src/lib/version'

describe('Version.compareVersions', () => {
  it('compare composante par composante (et non en concaténant les chiffres)', () => {
    expect(Version.compareVersions('v1.10.0', 'v1.9.10')).toBeGreaterThan(0)
    expect(Version.compareVersions('v1.9.10', 'v1.9.9')).toBeGreaterThan(0)
    expect(Version.compareVersions('v2.0.0', 'v1.99.99')).toBeGreaterThan(0)
  })

  it('retourne 0 pour des versions égales, avec ou sans "v"', () => {
    expect(Version.compareVersions('v1.7.0', '1.7.0')).toBe(0)
  })

  it('retourne un nombre négatif quand la première version est plus ancienne', () => {
    expect(Version.compareVersions('v1.7.0', 'v1.7.1')).toBeLessThan(0)
  })

  it('traite les parties absentes comme 0', () => {
    expect(Version.compareVersions('v1.7', 'v1.7.0')).toBe(0)
  })
})

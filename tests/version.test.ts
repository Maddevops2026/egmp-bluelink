import { describe, expect, it } from 'vitest'
import { normalizeSha256Digest, sha256Hex, Version } from '../src/lib/version'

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

describe('release integrity', () => {
  it('calcule SHA-256 sur ASCII et UTF-8', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(sha256Hex('é')).toBe('4a99557e4033c3539de2eb65472017cad5f9557f7a0625a09f1c3f6e2ba69c4c')
  })

  it('accepte uniquement un digest SHA-256 GitHub valide', () => {
    expect(normalizeSha256Digest(`sha256:${'A'.repeat(64)}`)).toBe('a'.repeat(64))
    expect(normalizeSha256Digest('sha256:abc')).toBeUndefined()
    expect(normalizeSha256Digest(undefined)).toBeUndefined()
  })
})

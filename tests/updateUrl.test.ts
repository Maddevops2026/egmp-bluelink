import { describe, expect, it } from 'vitest'
import { isTrustedDownloadUrl } from '../src/lib/version'

describe('isTrustedDownloadUrl', () => {
  it('accepte les téléchargements HTTPS de GitHub', () => {
    expect(isTrustedDownloadUrl('https://github.com/owner/repo/releases/download/v1.0.0/egmp-bluelink.js')).toBe(true)
    expect(isTrustedDownloadUrl('https://objects.githubusercontent.com/github-production/x.js')).toBe(true)
  })

  it('refuse une URL vide, HTTP, ou d’un autre hôte', () => {
    expect(isTrustedDownloadUrl('')).toBe(false)
    expect(isTrustedDownloadUrl('http://github.com/owner/repo/releases/download/v1/egmp-bluelink.js')).toBe(false)
    expect(isTrustedDownloadUrl('https://evil.example.com/egmp-bluelink.js')).toBe(false)
    expect(isTrustedDownloadUrl('https://github.com.evil.example/x.js')).toBe(false)
  })
})

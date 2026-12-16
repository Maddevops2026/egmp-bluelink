import { describe, expect, it, vi } from 'vitest'

vi.stubGlobal('Script', { name: () => 'test' })
const { assertSecureRequestUrl } = await import('../src/lib/bluelink-regions/base')

describe('assertSecureRequestUrl', () => {
  it('accepte seulement HTTPS', () => {
    expect(() => assertSecureRequestUrl('https://mybluelink.ca/tods/api/')).not.toThrow()
    expect(() => assertSecureRequestUrl('http://mybluelink.ca/tods/api/')).toThrow(/insecure/i)
  })

  it('refuse les protocoles et URL invalides', () => {
    expect(() => assertSecureRequestUrl('javascript:alert(1)')).toThrow(/insecure/i)
    expect(() => assertSecureRequestUrl('not a url')).toThrow(/invalid/i)
  })
})

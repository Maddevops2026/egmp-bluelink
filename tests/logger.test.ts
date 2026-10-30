import { describe, expect, it } from 'vitest'
import { redactHeaders, redactSensitiveText } from '../src/lib/logger'

describe('redactSensitiveText', () => {
  it('masque les valeurs JSON sensibles', () => {
    const out = redactSensitiveText('{"Authorization":"Bearer abc123","refresh_token":"xyz","soc":80}')
    expect(out).not.toContain('abc123')
    expect(out).not.toContain('xyz')
    expect(out).toContain('"soc":80')
  })

  it('masque un cookie sérialisé dans les en-têtes', () => {
    const out = redactSensitiveText('{"Cookie":"session=secretvalue; other=1"}')
    expect(out).not.toContain('secretvalue')
  })

  it('masque le NIP et le NIV', () => {
    const out = redactSensitiveText('{"pin":"1234","vin":"KMHABCDEF12345678"}')
    expect(out).not.toContain('1234')
    expect(out).not.toContain('KMHABCDEF12345678')
  })

  it('masque les paramètres de formulaire', () => {
    const out = redactSensitiveText('username=moi&password=secret&grant=1')
    expect(out).not.toContain('secret')
    expect(out).not.toContain('moi')
  })

  it('masque le JSON échappé dans une chaîne', () => {
    const out = redactSensitiveText('request {\\"access_token\\":\\"tok999\\"}')
    expect(out).not.toContain('tok999')
  })
})

describe('redactHeaders', () => {
  it('masque Authorization, Cookie et les en-têtes de jeton sans toucher aux autres', () => {
    const out = redactHeaders({
      authorization: 'Bearer abc',
      Cookie: 'a=b',
      'x-auth-token': 't',
      Accept: 'application/json',
    })
    expect(out.authorization).toBe('REDACTED')
    expect(out.Cookie).toBe('REDACTED')
    expect(out['x-auth-token']).toBe('REDACTED')
    expect(out.Accept).toBe('application/json')
  })

  it("ne modifie pas l'objet d'origine", () => {
    const original = { Cookie: 'a=b' }
    redactHeaders(original)
    expect(original.Cookie).toBe('a=b')
  })
})

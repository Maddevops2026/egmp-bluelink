import { afterEach, describe, expect, it, vi } from 'vitest'
import { Logger, redactHeaders, redactSensitiveText } from '../src/lib/logger'

afterEach(() => vi.unstubAllGlobals())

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

  it('masque les codes OTP et les secrets client', () => {
    const out = redactSensitiveText('{"otp":"123456","otpKey":"kkk111","client_secret":"sss222"}')
    expect(out).not.toContain('123456')
    expect(out).not.toContain('kkk111')
    expect(out).not.toContain('sss222')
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

  it('masque un NIP en en-tête (camelCase, tiret) mais pas "shipping"', () => {
    const out = redactHeaders({ blueLinkServicePin: '1234', 'x-pin': '1234', pin: '1234', 'x-shipping': 'ok' })
    expect(out.blueLinkServicePin).toBe('REDACTED')
    expect(out['x-pin']).toBe('REDACTED')
    expect(out.pin).toBe('REDACTED')
    expect(out['x-shipping']).toBe('ok')
  })

  it("ne modifie pas l'objet d'origine", () => {
    const original = { Cookie: 'a=b' }
    redactHeaders(original)
    expect(original.Cookie).toBe('a=b')
  })

  it('masque un identifiant de session et un code NIP en en-tête', () => {
    const out = redactHeaders({ 'X-Session-Id': 'abc', 'x-pin-code': '1', 'x-sid': 'def' })
    expect(out['X-Session-Id']).toBe('REDACTED')
    expect(out['x-pin-code']).toBe('REDACTED')
    expect(out['x-sid']).toBe('REDACTED')
  })
})

describe('Logger rotation', () => {
  it('interprets the configured maximum as kilobytes, not bytes', () => {
    const move = vi.fn()
    const writeString = vi.fn()
    const fileManager = {
      fileSize: vi.fn(() => 150),
      fileExists: vi.fn(() => false),
      readString: vi.fn(() => ''),
      writeString,
      move,
      listContents: vi.fn(() => []),
      modificationDate: vi.fn(),
      remove: vi.fn(),
    }
    vi.stubGlobal('FileManager', { iCloud: () => fileManager })

    new Logger('test.log', 100).log('entry')

    expect(move).not.toHaveBeenCalled()
    expect(writeString).toHaveBeenCalledOnce()
  })
})

// Cas trouvés par l'audit du 16 décembre : formats que les premiers tests ne couvraient pas
describe('redactSensitiveText, formats supplémentaires', () => {
  it('masque un jeton Bearer en texte brut', () => {
    const out = redactSensitiveText('Authorization: Bearer ABCSECRET123')
    expect(out).not.toContain('ABCSECRET123')
    expect(out).toContain('Authorization: REDACTED')
  })

  it("masque un paramètre d'URL placé en fin de chaîne", () => {
    const out = redactSensitiveText('GET /x?access_token=TOKSECRET')
    expect(out).not.toContain('TOKSECRET')
  })

  it('masque un mot de passe placé en fin de formulaire', () => {
    const out = redactSensitiveText('a=1&password=PWSECRET')
    expect(out).not.toContain('PWSECRET')
    expect(out).toContain('a=1&')
  })

  it('masque toute la ligne Cookie en texte brut', () => {
    const out = redactSensitiveText('Cookie: JSESSIONID=SESSSECRET; path=/')
    expect(out).not.toContain('SESSSECRET')
    expect(out).not.toContain('path=/')
  })

  it('masque une valeur de session en texte libre', () => {
    expect(redactSensitiveText('set session=SESSSECRET2 now')).not.toContain('SESSSECRET2')
  })

  it('masque un NIP en nombre JSON et en paire clé=valeur', () => {
    const out = redactSensitiveText('{"pinCode":9999} PIN=4444 in plain text')
    expect(out).not.toContain('9999')
    expect(out).not.toContain('4444')
  })

  it('garde le JSON valide après caviardage (guillemets de la clé conservés)', () => {
    const out = redactSensitiveText('{"blueLinkServicePin":"1234","pin":"5678","soc":80}')
    expect(out).toBe('{"blueLinkServicePin":"REDACTED","pin":"REDACTED","soc":80}')
    expect(() => JSON.parse(out)).not.toThrow()
  })

  it('garde le JSON échappé valide après caviardage', () => {
    const out = redactSensitiveText('{\\"access_token\\":\\"tok999\\",\\"soc\\":80}')
    expect(out).toBe('{\\"access_token\\":\\"REDACTED\\",\\"soc\\":80}')
  })

  it('ne masque pas un mot qui contient une clé sensible', () => {
    const out = redactSensitiveText('inside=3&shipping=ok&devin=2')
    expect(out).toBe('inside=3&shipping=ok&devin=2')
  })

  it('masque un mot de passe en texte libre "clé: valeur"', () => {
    expect(redactSensitiveText('password: hunter2')).toBe('password: REDACTED')
  })
})

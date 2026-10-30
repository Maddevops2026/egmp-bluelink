const SCRIPTABLE_DIR = '/var/mobile/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents'
const DEFAULT_MAX_SIZE = 100
// Les journaux archivés plus vieux que ceci sont supprimés lors de la rotation (ils peuvent contenir des données sensibles)
const ARCHIVE_MAX_AGE_DAYS = 14

const loggingDateStringOptions = {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3,
} as Intl.DateTimeFormatOptions

// Attributs dont la valeur ne doit jamais apparaître dans un journal, une exception ou un partage
const SENSITIVE_ATTRIBUTES = [
  'Accesstoken',
  'access_token',
  'id_token',
  'Authorization',
  'Authentication',
  'Cookie',
  'Set-Cookie',
  'refreshToken',
  'refresh_token',
  'sid',
  'password',
  'username',
  'email',
  'userId',
  'loginId',
  'pin',
  'blueLinkServicePin',
  'vin',
  'otp',
  'otpKey',
  'otpValidationKey',
  'client_secret',
  'clientSecret',
]

// Noms d'en-têtes HTTP dont la valeur est entièrement masquée (comparaison structurelle, insensible à la casse)
const SENSITIVE_HEADER_PATTERN = /authori[sz]ation|cookie|token|secret|password|signature|(^|[-_])pin($|[-_])/i
// "pin" comme dernier mot d'un nom camelCase (blueLinkServicePin); sensible à la casse pour ne pas toucher "shipping"
const SENSITIVE_CAMEL_PIN_PATTERN = /[a-z]Pin($|[-_])/

/**
 * Masque les valeurs sensibles (jetons, cookies, NIP, identifiants, NIV) dans un texte libre ou du JSON sérialisé.
 * Appliqué avant toute écriture dans un fichier de journal, et aussi à la lecture pour les anciens journaux.
 * @param contents - Texte à caviarder
 * @returns Le texte sans les valeurs sensibles
 */
export function redactSensitiveText(contents: string): string {
  for (const attr of SENSITIVE_ATTRIBUTES) {
    // Matches:
    //   key":"value"
    //   key=value&
    //   \"key\":\"value\" (JSON-in-string)
    //   key=...&
    const regex = new RegExp(`${attr}"\\s*:\\s*".*?"|${attr}=.*?&|\\\\?"${attr}\\\\?"\\s*:\\s*\\\\?".*?\\\\?"`, 'gi')
    contents = contents.replaceAll(regex, (match) => {
      if (match.includes('":') || match.includes('\\"')) {
        // Handles both normal and escaped JSON
        return match.startsWith('\\') ? `\\"${attr}\\":\\"REDACTED\\"` : `${attr}":"REDACTED"`
      } else {
        return `${attr}=REDACTED&`
      }
    })
  }
  return contents
}

/**
 * Copie des en-têtes HTTP où les valeurs sensibles (Authorization, Cookie, jetons, NIP...) sont remplacées.
 * @param headers - En-têtes de la requête
 * @returns Nouvel objet d'en-têtes sûr à journaliser
 */
export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const safe: Record<string, string> = {}
  for (const [name, value] of Object.entries(headers)) {
    safe[name] = SENSITIVE_HEADER_PATTERN.test(name) || SENSITIVE_CAMEL_PIN_PATTERN.test(name) ? 'REDACTED' : value
  }
  return safe
}

export class Logger {
  private filepath: string
  private previousFilepath: string | undefined
  private maxSize: number
  private fm: FileManager

  constructor(filename: string, maxSize?: number) {
    this.filepath = `${SCRIPTABLE_DIR}/${filename}`
    this.previousFilepath = ''
    this.maxSize = maxSize || DEFAULT_MAX_SIZE
    this.fm = FileManager.iCloud()
  }

  private rotateFileIfNeeded() {
    if (this.fm.fileSize(this.filepath) > this.maxSize) {
      const date = new Date()
      const df = new DateFormatter()
      df.dateFormat = 'yyyyMMddHHmmssZ'
      this.previousFilepath = this.filepath.slice(0, this.filepath.length - 4) + '_' + df.string(date) + '.log'
      this.fm.move(this.filepath, this.previousFilepath)
      this.purgeOldArchives()
    }
  }

  /**
   * Supprime les journaux archivés (nom_AAAAMMJJ....log) plus vieux que ARCHIVE_MAX_AGE_DAYS.
   * Appelé à chaque rotation; ne doit jamais empêcher d'écrire dans le journal.
   */
  private purgeOldArchives() {
    try {
      const slash = this.filepath.lastIndexOf('/')
      const dir = this.filepath.slice(0, slash)
      const prefix = `${this.filepath.slice(slash + 1, -4)}_`
      const limit = Date.now() - ARCHIVE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000
      for (const name of this.fm.listContents(dir)) {
        if (!name.startsWith(prefix) || !name.endsWith('.log')) continue
        const path = `${dir}/${name}`
        // one unreadable archive (iCloud, no date) must not stop the purge of the others
        try {
          const modified = this.fm.modificationDate(path)
          if (path !== this.previousFilepath && modified && modified.getTime() < limit) this.fm.remove(path)
        } catch (_error) {
          continue
        }
      }
    } catch (_error) {
      // purge is best effort
    }
  }

  private formatLogEntry(data: string): string {
    const date = new Date()
    return `${date.toLocaleDateString(undefined, loggingDateStringOptions)} - ${data}`
  }

  private writeFile(data: string) {
    this.fm.writeString(this.filepath, data)
  }

  private readFile(filepath?: string): string {
    if (this.fm.fileExists(filepath || this.filepath)) return this.fm.readString(filepath || this.filepath)
    return ''
  }

  public log(input: string) {
    this.rotateFileIfNeeded()
    let currentData = this.readFile()
    // Caviardage avant écriture: le fichier ne contient jamais de secret, même s'il est lu sans readAndRedact
    currentData = currentData + '\n' + this.formatLogEntry(redactSensitiveText(`${input}`))
    this.writeFile(currentData)
  }

  private redact(filepath: string): string {
    let contents = ''
    if (this.fm.fileExists(filepath)) {
      // Les anciens journaux (écrits avant le caviardage à l'écriture) sont aussi nettoyés ici
      contents = redactSensitiveText(this.fm.readString(filepath))
    }

    return contents
  }

  public read(): string {
    return this.previousFilepath
      ? `${this.readFile(this.previousFilepath)}\n${this.readFile(this.filepath)}`
      : this.readFile(this.filepath)
  }

  public readAndRedact(): string {
    return this.previousFilepath
      ? `${this.redact(this.previousFilepath)}\n${this.redact(this.filepath)}`
      : this.redact(this.filepath)
  }
}

import version from '../version.json'

const ASSET_BINARY = 'egmp-bluelink.js'

/**
 * False in this fork: the releases checked are those of the original project, and installing one would replace the
 * script and all the features added here. To turn updates back on, publish releases of the fork, use its repository
 * wherever Version is created (about.ts and app.ts), then set this to true.
 */
export const AUTO_UPDATE_ENABLED: boolean = false

/**
 * Vérifie qu'une URL de téléchargement de mise à jour pointe vers GitHub en HTTPS avant toute requête.
 * L'URL vient de la réponse de l'API GitHub; ce garde-fou empêche de suivre une autre adresse si elle était altérée.
 * @param url - URL du fichier à télécharger
 * @returns True si l'URL est une adresse HTTPS de github.com ou de son hébergement de fichiers
 */
export function isTrustedDownloadUrl(url: string): boolean {
  return /^https:\/\/(github\.com|objects\.githubusercontent\.com)\//.test(url)
}

export function normalizeSha256Digest(digest: string | undefined): string | undefined {
  const value = digest?.replace(/^sha256:/i, '').toLowerCase()
  return value && /^[a-f0-9]{64}$/.test(value) ? value : undefined
}

/** SHA-256 autonome: Scriptable ne fournit ni Web Crypto ni l'API Node crypto. */
export function sha256Hex(text: string): string {
  const bytes = unescape(encodeURIComponent(text))
    .split('')
    .map((character) => character.charCodeAt(0))
  const bitLength = bytes.length * 8
  bytes.push(0x80)
  while (bytes.length % 64 !== 56) bytes.push(0)
  for (let shift = 56; shift >= 0; shift -= 8) bytes.push(shift >= 32 ? 0 : (bitLength >>> shift) & 0xff)

  const rotateRight = (value: number, amount: number) => (value >>> amount) | (value << (32 - amount))
  const constants = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98,
    0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8,
    0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
    0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
    0xc67178f2,
  ]
  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
  const words = new Array<number>(64)
  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i++)
      words[i] =
        (bytes[offset + i * 4]! << 24) |
        (bytes[offset + i * 4 + 1]! << 16) |
        (bytes[offset + i * 4 + 2]! << 8) |
        bytes[offset + i * 4 + 3]!
    for (let i = 16; i < 64; i++) {
      const x = words[i - 15]!
      const y = words[i - 2]!
      const s0 = rotateRight(x, 7) ^ rotateRight(x, 18) ^ (x >>> 3)
      const s1 = rotateRight(y, 17) ^ rotateRight(y, 19) ^ (y >>> 10)
      words[i] = (words[i - 16]! + s0 + words[i - 7]! + s1) | 0
    }
    let [a, b, c, d, e, f, g, h] = hash
    for (let i = 0; i < 64; i++) {
      const sum1 = rotateRight(e!, 6) ^ rotateRight(e!, 11) ^ rotateRight(e!, 25)
      const choice = (e! & f!) ^ (~e! & g!)
      const temp1 = (h! + sum1 + choice + constants[i]! + words[i]!) | 0
      const sum0 = rotateRight(a!, 2) ^ rotateRight(a!, 13) ^ rotateRight(a!, 22)
      const majority = (a! & b!) ^ (a! & c!) ^ (b! & c!)
      const temp2 = (sum0 + majority) | 0
      ;[a, b, c, d, e, f, g, h] = [(temp1 + temp2) | 0, a, b, c, (d! + temp1) | 0, e, f, g]
    }
    ;[a, b, c, d, e, f, g, h].forEach((value, i) => (hash[i] = (hash[i]! + value!) | 0))
  }
  return hash.map((value) => (value >>> 0).toString(16).padStart(8, '0')).join('')
}

export interface GithubRelease {
  version: string
  name: string
  date: string
  url: string
  assetName: string
  notes: string
  sha256: string | undefined
}

export class Version {
  private currentVersion: string
  private githubLatestRelease: GithubRelease | undefined

  private githubUser: string
  private githubRepoName: string

  constructor(githubUser: string, githubRepoName: string) {
    this.githubRepoName = githubRepoName
    this.githubUser = githubUser
    this.currentVersion = version.version
    this.githubLatestRelease = undefined
  }

  /**
   * Découpe une version "v1.7.0" en [majeur, mineur, correctif]; les parties absentes ou invalides valent 0
   * @param version - Version au format semver, avec ou sans "v"
   */
  private static parseVersion(version: string): [number, number, number] {
    const [major, minor, patch] = version
      .replace(/^v/i, '')
      .split('.')
      .map((part) => parseInt(part, 10) || 0)
    return [major ?? 0, minor ?? 0, patch ?? 0]
  }

  /**
   * Compare deux versions composante par composante (v1.10.0 est plus récente que v1.9.10)
   * @returns Négatif si a < b, 0 si égales, positif si a > b
   */
  public static compareVersions(a: string, b: string): number {
    const pa = Version.parseVersion(a)
    const pb = Version.parseVersion(b)
    for (let i = 0; i < 3; i++) {
      const diff = pa[i]! - pb[i]!
      if (diff !== 0) return diff
    }
    return 0
  }

  public async promptForUpdate(): Promise<boolean> {
    const latestRelease = await this.getLatestGithubRelease()
    // Politique: l'invite automatique ne signale que les nouvelles versions majeures ou mineures.
    // Les correctifs (x.y.Z) restent disponibles dans l'écran À propos, sans interrompre l'utilisateur.
    const [latestMajor, latestMinor] = Version.parseVersion(latestRelease.version)
    const [currentMajor, currentMinor] = Version.parseVersion(this.currentVersion)

    return latestMajor > currentMajor || (latestMajor === currentMajor && latestMinor > currentMinor)
  }

  public async getReleaseVersion(): Promise<string> {
    const latestRelease = await this.getLatestGithubRelease()
    return latestRelease.version
  }

  public getCurrentVersion(): string {
    return this.currentVersion
  }

  public async getRelease(): Promise<GithubRelease> {
    return await this.getLatestGithubRelease()
  }

  private async getLatestGithubRelease(): Promise<GithubRelease> {
    if (this.githubLatestRelease) {
      return this.githubLatestRelease
    }

    const url = `https://api.github.com/repos/${this.githubUser}/${this.githubRepoName}/releases/latest`
    const request = new Request(url)
    request.headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    }

    let asseturl = ''
    let sha256: string | undefined
    const response = await request.loadJSON()
    for (const asset of response.assets) {
      if (asset.name === ASSET_BINARY) {
        asseturl = asset.browser_download_url
        sha256 = normalizeSha256Digest(asset.digest)
      }
    }

    this.githubLatestRelease = {
      version: response.tag_name,
      name: response.name,
      date: response.published_at,
      url: asseturl,
      assetName: ASSET_BINARY,
      notes: response.body,
      sha256,
    }
    return this.githubLatestRelease
  }
}

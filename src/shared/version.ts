export const APP_VERSION = '1.1.0'
export const GITHUB_REPO = 'Lysacae/ManiaLink'
export const GITHUB_URL = 'https://github.com/Lysacae/ManiaLink'
export const DISCORD_USER = 'lysacae'

export interface LatestUpdate {
  version: string | null
  notes: string
  downloadUrl: string | null
  filename: string | null
}

export function parseSemver(raw: string): [number, number, number] | null {
  const cleaned = raw.trim().replace(/^v/i, '')
  const m = cleaned.match(/^(\d+)\.(\d+)(?:\.(\d+))?/)
  if (!m) return null
  return [Number(m[1]), Number(m[2]), Number(m[3] || 0)]
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (!pa || !pb) return 0
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1
  }
  return 0
}

export function isNewerVersion(latest: string, current: string): boolean {
  return compareSemver(latest, current) > 0
}

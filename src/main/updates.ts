import { app, shell } from 'electron'
import { createWriteStream, existsSync, openSync, readSync, closeSync, statSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { spawn } from 'child_process'
import { pipeline } from 'stream/promises'
import { Readable } from 'stream'
import { APP_VERSION, GITHUB_REPO, LatestUpdate, parseSemver } from '../shared/version'

interface GhAsset {
  name: string
  browser_download_url: string
}

interface GhRelease {
  tag_name: string
  name?: string
  body?: string
  draft?: boolean
  prerelease?: boolean
  assets?: GhAsset[]
  published_at?: string
}

function pickAsset(assets: GhAsset[] | undefined): GhAsset | null {
  if (!assets?.length) return null
  const setup =
    assets.find((a) => /setup/i.test(a.name) && /\.exe$/i.test(a.name)) ||
    assets.find((a) => /\.exe$/i.test(a.name))
  return setup || null
}

function emptyUpdate(): LatestUpdate {
  return { version: null, notes: '', downloadUrl: null, filename: null }
}

export async function fetchLatestUpdate(currentVersion = APP_VERSION): Promise<LatestUpdate> {
  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=30`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': `ManiaLink/${APP_VERSION}`
    }
  })
  if (!res.ok) throw new Error(`GitHub ${res.status}`)

  const releases = (await res.json()) as GhRelease[]
  const usable = releases.filter((r) => !r.draft && !r.prerelease && parseSemver(r.tag_name || ''))
  if (!usable.length) return emptyUpdate()

  usable.sort((a, b) => {
    const pa = parseSemver(a.tag_name)!
    const pb = parseSemver(b.tag_name)!
    for (let i = 0; i < 3; i++) {
      if (pa[i] !== pb[i]) return pb[i] - pa[i]
    }
    return 0
  })

  const latest = usable[0]
  const asset = pickAsset(latest.assets)
  if (!asset) return emptyUpdate()

  const current = parseSemver(currentVersion) || ([0, 0, 0] as [number, number, number])
  const notes = usable
    .filter((r) => {
      const v = parseSemver(r.tag_name)!
      for (let i = 0; i < 3; i++) {
        if (v[i] !== current[i]) return v[i] > current[i]
      }
      return false
    })
    .reverse()
    .map((r) => {
      const title = r.tag_name.replace(/^v/i, '')
      const body = (r.body || '').trim()
      return body ? `## ${title}\n${body}` : `## ${title}`
    })
    .join('\n\n')

  return {
    version: latest.tag_name.replace(/^v/i, ''),
    notes,
    downloadUrl: asset.browser_download_url,
    filename: asset.name
  }
}

function assertInstaller(file: string): void {
  const size = statSync(file).size
  const fd = openSync(file, 'r')
  const header = Buffer.alloc(2)
  try {
    readSync(fd, header, 0, 2, 0)
  } finally {
    closeSync(fd)
  }
  if (size < 1_000_000 || header.toString('ascii') !== 'MZ') {
    throw new Error('Installateur téléchargé invalide')
  }
}

export async function downloadAndRunUpdate(url: string): Promise<void> {
  const stamp = Date.now()
  const tmp = join(app.getPath('temp'), `ManiaLink-Setup-${stamp}.exe`)
  const scriptPath = join(app.getPath('temp'), `manialink-update-${stamp}.ps1`)
  const logPath = join(app.getPath('temp'), 'manialink-update.log')
  const res = await fetch(url, {
    headers: {
      'User-Agent': `ManiaLink/${APP_VERSION}`,
      Accept: 'application/octet-stream'
    },
    redirect: 'follow'
  })
  if (!res.ok || !res.body) throw new Error(`Téléchargement impossible (${res.status})`)

  await pipeline(Readable.fromWeb(res.body as import('stream/web').ReadableStream), createWriteStream(tmp))
  if (!existsSync(tmp)) throw new Error('Fichier d’installation introuvable')
  assertInstaller(tmp)

  const q = (value: string) => value.replace(/'/g, "''")
  const ps = `
$ErrorActionPreference = 'Continue'
$log = '${q(logPath)}'
$setup = '${q(tmp)}'
$script = '${q(scriptPath)}'
function Log($m) { Add-Content -Path $log -Value "$(Get-Date -Format o) $m" }
Log "wait ${process.pid}"
try { Wait-Process -Id ${process.pid} -Timeout 45 -ErrorAction SilentlyContinue } catch {}
Start-Sleep -Seconds 1
Log "install $setup"
$proc = Start-Process -FilePath $setup -ArgumentList '/S' -PassThru -Wait
$code = $proc.ExitCode
Log "exit $code"
if ($null -eq $code -or $code -ne 0) {
  Log "open visible installer"
  Start-Process -FilePath $setup
} else {
  Remove-Item -Force $setup -ErrorAction SilentlyContinue
}
Remove-Item -Force $script -ErrorAction SilentlyContinue
`
  writeFileSync(scriptPath, ps, 'utf8')

  // `start` detaches from Electron's job so the helper survives app.quit().
  const child = spawn(
    'cmd.exe',
    ['/d', '/c', 'start', '', '/min', 'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
    { detached: true, stdio: 'ignore', windowsHide: true }
  )
  child.unref()

  setTimeout(() => app.quit(), 400)
}

export async function openUpdateUrl(url: string): Promise<void> {
  await shell.openExternal(url)
}

export function cleanupTempSetups(): void {
  try {
    const tmp = app.getPath('temp')
    // no-op scan; leftover handled after install
    void tmp
    void unlinkSync
  } catch {
    /* ignore */
  }
}

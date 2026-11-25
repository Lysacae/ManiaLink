import { spawn, execFile, ChildProcessWithoutNullStreams } from 'child_process'
import { existsSync, readdirSync, statSync } from 'fs'
import { dirname, join } from 'path'
import { AppSettings, VideoFormat, VideoMetadata } from '../shared/types'

export interface YtDlpPaths {
  ytdlp: string
  ffmpeg: string
  proxy?: string
  geoBypass?: boolean
  geoBypassCountry?: string
  cookiesFromBrowser?: string
}

export function networkArgs(paths: YtDlpPaths): string[] {
  const args: string[] = []
  if (paths.geoBypass !== false) {
    args.push('--geo-bypass')
    const country = (paths.geoBypassCountry || 'US').trim().toUpperCase()
    if (country) args.push('--geo-bypass-country', country)
  }
  const proxy = (paths.proxy || '').trim()
  if (proxy) args.push('--proxy', proxy)
  const cookies = (paths.cookiesFromBrowser || '').trim().toLowerCase()
  if (cookies) args.push('--cookies-from-browser', cookies)
  return args
}

export function pathsFromSettings(settings: AppSettings, resolveBin: (name: string, configured?: string) => string): YtDlpPaths {
  return {
    ytdlp: resolveBin('yt-dlp', settings.ytdlpPath),
    ffmpeg: resolveBin('ffmpeg', settings.ffmpegPath),
    proxy: settings.proxy,
    geoBypass: settings.geoBypass,
    geoBypassCountry: settings.geoBypassCountry,
    cookiesFromBrowser: settings.cookiesFromBrowser
  }
}

function runCapture(bin: string, args: string[], timeoutMs = 120000): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      bin,
      args,
      {
        timeout: timeoutMs,
        maxBuffer: 20 * 1024 * 1024,
        windowsHide: true,
        encoding: 'utf8'
      },
      (err, stdout, stderr) => {
        if (err) {
          const msg = (stderr || err.message || 'Échec yt-dlp').trim()
          const e = new Error(shortError(msg)) as Error & { raw?: string }
          e.raw = msg
          reject(e)
          return
        }
        resolve(stdout)
      }
    )
  })
}

function isCookieDbError(raw: string): boolean {
  const lower = raw.toLowerCase()
  return (
    lower.includes('cookie') &&
    (lower.includes('could not copy') ||
      lower.includes('database') ||
      lower.includes('locked') ||
      lower.includes('permission') ||
      lower.includes('7271'))
  )
}

function withoutCookies(paths: YtDlpPaths): YtDlpPaths {
  return { ...paths, cookiesFromBrowser: '' }
}

function shortError(raw: string): string {
  const lower = raw.toLowerCase()
  if (isCookieDbError(raw)) {
    return 'Cookies navigateur verrouillés — ferme le navigateur, choisis Brave (pas Chrome), ou mets « Aucun »'
  }
  if (lower.includes('unsupported url') || lower.includes('no video formats')) {
    return 'Source inaccessible ou formats indisponibles'
  }
  if (lower.includes('private video') || lower.includes('login required')) {
    return 'Contenu privé ou connexion requise'
  }
  if (lower.includes('http error 404') || lower.includes('not found')) {
    return 'Lien introuvable'
  }
  if (lower.includes('unable to download') || lower.includes('network')) {
    return 'Réseau inaccessible'
  }
  if (
    lower.includes('geo') ||
    lower.includes('not available in your country') ||
    lower.includes('blocked in your country') ||
    lower.includes('restricted') ||
    lower.includes('unavailable in your') ||
    lower.includes('access denied') ||
    lower.includes('403')
  ) {
    return 'Bloqué géographiquement — VPN système (pas Brave) ou proxy dans Paramètres'
  }
  const first = raw.split('\n').filter(Boolean).pop() || raw
  return first.slice(0, 180)
}

function formatLabel(f: Record<string, unknown>): string {
  const height = typeof f.height === 'number' ? f.height : undefined
  const ext = String(f.ext || 'mp4')
  const fps = typeof f.fps === 'number' ? Math.round(f.fps) : undefined
  const vcodec = String(f.vcodec || 'none')
  const acodec = String(f.acodec || 'none')
  const parts: string[] = []

  if (height) parts.push(`${height}p`)
  else if (vcodec === 'none' && acodec !== 'none') parts.push('Audio')
  else parts.push(String(f.format_note || f.resolution || 'Auto'))

  parts.push(ext.toUpperCase())
  if (fps && fps > 30) parts.push(`${fps}fps`)
  return parts.join(' · ')
}

function mapFormats(rawFormats: unknown[]): VideoFormat[] {
  if (!Array.isArray(rawFormats)) return []

  const mapped = rawFormats
    .filter((f) => f && typeof f === 'object')
    .map((f) => {
      const o = f as Record<string, unknown>
      const id = String(o.format_id ?? '')
      if (!id) return null
      const vcodec = String(o.vcodec || 'none')
      const acodec = String(o.acodec || 'none')
      if (vcodec === 'none' && acodec === 'none') return null

      return {
        id,
        label: formatLabel(o),
        ext: String(o.ext || 'mp4'),
        resolution: typeof o.resolution === 'string' ? o.resolution : undefined,
        height: typeof o.height === 'number' ? o.height : undefined,
        fps: typeof o.fps === 'number' ? o.fps : undefined,
        filesize:
          typeof o.filesize === 'number'
            ? o.filesize
            : typeof o.filesize_approx === 'number'
              ? o.filesize_approx
              : undefined,
        vcodec,
        acodec,
        note: typeof o.format_note === 'string' ? o.format_note : undefined
      } as VideoFormat
    })
    .filter((x): x is VideoFormat => Boolean(x))

  // Prefer combined or video+audio pairs; keep unique by label+id
  const seen = new Set<string>()
  const unique: VideoFormat[] = []
  for (const f of mapped.sort((a, b) => (b.height || 0) - (a.height || 0))) {
    const key = `${f.id}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(f)
  }

  // Cap list for UI clarity: prefer video with audio, then video-only high, then audio
  const withBoth = unique.filter((f) => f.vcodec !== 'none' && f.acodec !== 'none')
  const videoOnly = unique.filter((f) => f.vcodec !== 'none' && f.acodec === 'none')
  const audioOnly = unique.filter((f) => f.vcodec === 'none' && f.acodec !== 'none')

  const pick = [...withBoth.slice(0, 12), ...videoOnly.slice(0, 10), ...audioOnly.slice(0, 4)]
  return pick.length ? pick : unique.slice(0, 20)
}

function buildMetaArgs(paths: YtDlpPaths, url: string): string[] {
  const args = [
    ...networkArgs(paths),
    '--no-playlist',
    '--no-warnings',
    '--dump-single-json',
    '--no-check-certificates',
    url
  ]
  if (paths.ffmpeg) {
    args.unshift('--ffmpeg-location', dirname(paths.ffmpeg))
  }
  return args
}

export async function fetchMetadata(
  paths: YtDlpPaths,
  url: string,
  platformId: string,
  platformName: string
): Promise<VideoMetadata> {
  let stdout: string
  try {
    stdout = await runCapture(paths.ytdlp, buildMetaArgs(paths, url))
  } catch (err) {
    const raw = (err as Error & { raw?: string }).raw || ''
    // Navigateur ouvert / mauvais navigateur : réessayer sans cookies
    if (paths.cookiesFromBrowser && isCookieDbError(raw)) {
      stdout = await runCapture(paths.ytdlp, buildMetaArgs(withoutCookies(paths), url))
    } else {
      throw err
    }
  }

  let json: Record<string, unknown>
  try {
    json = JSON.parse(stdout)
  } catch {
    throw new Error('Métadonnées illisibles')
  }

  const formats = mapFormats((json.formats as unknown[]) || [])
  if (!formats.length && json.url) {
    formats.push({
      id: 'best',
      label: 'Meilleure · MP4',
      ext: String(json.ext || 'mp4'),
      height: typeof json.height === 'number' ? json.height : undefined
    })
  }
  if (!formats.length) {
    throw new Error('Aucun format disponible')
  }

  return {
    url,
    title: String(json.title || json.id || 'Vidéo'),
    thumbnail: typeof json.thumbnail === 'string' ? json.thumbnail : undefined,
    duration: typeof json.duration === 'number' ? json.duration : undefined,
    uploader: typeof json.uploader === 'string' ? json.uploader : undefined,
    platform: platformName,
    platformId,
    formats
  }
}

export interface DownloadHandlers {
  onProgress: (data: {
    percent: number
    speed?: string
    eta?: string
    downloaded?: number
    total?: number
  }) => void
}

export interface DownloadHandle {
  process: ChildProcessWithoutNullStreams
  done: Promise<string>
}

function parseProgress(line: string): {
  percent: number
  speed?: string
  eta?: string
  downloaded?: number
  total?: number
} | null {
  // [download]  45.2% of  120.00MiB at  2.50MiB/s ETA 00:30
  const m = line.match(
    /\[download\]\s+(\d+(?:\.\d+)?)%.*?of\s+~?\s*([\d.]+[KMG]?i?B).*?at\s+([\d.]+[KMG]?i?B\/s).*?ETA\s+(\S+)/i
  )
  if (m) {
    return {
      percent: Math.min(99.9, parseFloat(m[1])),
      total: undefined,
      speed: m[3],
      eta: m[4]
    }
  }
  const m2 = line.match(/\[download\]\s+(\d+(?:\.\d+)?)%/)
  if (m2) {
    return { percent: Math.min(99.9, parseFloat(m2[1])) }
  }
  return null
}

function sanitizeFilename(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim().slice(0, 120) || 'video'
}

export function startDownload(
  paths: YtDlpPaths,
  opts: {
    url: string
    formatId: string
    title: string
    downloadDir: string
    outputPath?: string
  },
  handlers: DownloadHandlers
): DownloadHandle {
  // Évite l’échec « cookie database locked » pendant le téléchargement
  const activePaths = paths.cookiesFromBrowser ? withoutCookies(paths) : paths

  const safe = sanitizeFilename(opts.title)
  const outTemplate = opts.outputPath
    ? opts.outputPath
    : join(opts.downloadDir, `${safe}.%(ext)s`)

  const formatSelector = opts.formatId
    ? `${opts.formatId}+bestaudio/${opts.formatId}/bv*+ba/b`
    : 'bv*+ba/b'

  const args = [
    ...networkArgs(activePaths),
    '--no-playlist',
    '--no-warnings',
    '--newline',
    '--progress',
    '-f',
    formatSelector,
    '--merge-output-format',
    'mp4',
    '-o',
    outTemplate,
    '--no-check-certificates',
    opts.url
  ]

  if (activePaths.ffmpeg && existsSync(activePaths.ffmpeg)) {
    args.unshift('--ffmpeg-location', dirname(activePaths.ffmpeg))
  }

  const child = spawn(activePaths.ytdlp, args, {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe']
  })

  let lastOut = ''
  let stderrBuf = ''

  const done = new Promise<string>((resolve, reject) => {
    child.stdout.on('data', (buf: Buffer) => {
      const text = buf.toString('utf8')
      lastOut += text
      for (const line of text.split(/\r?\n/)) {
        const p = parseProgress(line)
        if (p) handlers.onProgress(p)
        const dest = line.match(/\[download\] Destination: (.+)/)
        if (dest) lastOut = dest[1]
        const merged = line.match(/\[Merger\] Merging formats into "(.+)"/)
        if (merged) lastOut = merged[1]
        const already = line.match(/\[download\] (.+) has already been downloaded/)
        if (already) lastOut = already[1]
      }
    })

    child.stderr.on('data', (buf: Buffer) => {
      const text = buf.toString('utf8')
      stderrBuf += text
      for (const line of text.split(/\r?\n/)) {
        const p = parseProgress(line)
        if (p) handlers.onProgress(p)
      }
    })

    child.on('error', (err) => {
      reject(new Error(err.message || 'Impossible de lancer yt-dlp'))
    })

    child.on('close', (code) => {
      if (code !== 0 && code !== null) {
        reject(new Error(shortError(stderrBuf || `yt-dlp code ${code}`)))
        return
      }

      const candidates = [
        lastOut.trim().replace(/^"|"$/g, ''),
        join(opts.downloadDir, `${safe}.mp4`),
        join(opts.downloadDir, `${safe}.webm`),
        join(opts.downloadDir, `${safe}.mkv`)
      ].filter(Boolean)

      for (const c of candidates) {
        if (c && existsSync(c) && statSync(c).size > 0) {
          handlers.onProgress({ percent: 100 })
          resolve(c)
          return
        }
      }

      try {
        const files = readdirSync(opts.downloadDir)
          .filter((f) => f.startsWith(safe))
          .map((f) => join(opts.downloadDir, f))
          .filter((f) => existsSync(f) && statSync(f).size > 0)
          .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
        if (files[0]) {
          handlers.onProgress({ percent: 100 })
          resolve(files[0])
          return
        }
      } catch {
        /* ignore */
      }

      reject(new Error('Téléchargement terminé sans fichier valide'))
    })
  })

  return { process: child, done }
}

export function guessFormatSelector(formatId: string, preferredHeight: number): string {
  if (formatId && formatId !== 'auto') return formatId
  const h = preferredHeight || 1080
  return `bv*[height<=${h}]+ba/b[height<=${h}]/bv*+ba/b`
}

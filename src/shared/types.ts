export type DownloadStatus =
  | 'queued'
  | 'downloading'
  | 'completed'
  | 'failed'
  | 'cancelled'

export interface VideoFormat {
  id: string
  label: string
  ext: string
  resolution?: string
  height?: number
  fps?: number
  filesize?: number
  vcodec?: string
  acodec?: string
  note?: string
}

export interface VideoMetadata {
  url: string
  title: string
  thumbnail?: string
  duration?: number
  uploader?: string
  platform: string
  platformId: string
  formats: VideoFormat[]
}

export interface DownloadProgress {
  percent: number
  speed?: string
  eta?: string
  downloaded?: number
  total?: number
}

export interface DownloadItem {
  id: string
  url: string
  title: string
  thumbnail?: string
  platform: string
  platformId: string
  formatId: string
  formatLabel: string
  status: DownloadStatus
  progress: DownloadProgress
  outputPath?: string
  error?: string
  createdAt: number
  updatedAt: number
  finishedAt?: number
}

export interface AppSettings {
  downloadDir: string
  preferredExt: string
  preferredHeight: number
  maxConcurrent: number
  ytdlpPath: string
  ffmpegPath: string
  /** Proxy HTTP/SOCKS, ex. socks5://127.0.0.1:1080 ou http://127.0.0.1:8080 */
  proxy: string
  /** Contournement géo yt-dlp (en-tête X-Forwarded-For) */
  geoBypass: boolean
  /** Code pays ISO, ex. US, NL, DE — utile si le site bloque ton pays */
  geoBypassCountry: string
  /** Cookies navigateur : chrome | edge | firefox | brave | '' */
  cookiesFromBrowser: string
}

export interface PlatformInfo {
  id: string
  name: string
  healthy: boolean
  hostHints: string[]
}

export interface ResolveResult {
  ok: true
  data: VideoMetadata
}

export interface ResolveError {
  ok: false
  error: string
}

export type ResolveResponse = ResolveResult | ResolveError

export interface DetectResult {
  platformId: string | null
  platformName: string | null
  healthy: boolean
}

export const DEFAULT_SETTINGS: Omit<AppSettings, 'downloadDir'> = {
  preferredExt: 'mp4',
  preferredHeight: 1080,
  maxConcurrent: 2,
  ytdlpPath: '',
  ffmpegPath: '',
  proxy: '',
  geoBypass: true,
  geoBypassCountry: 'US',
  cookiesFromBrowser: ''
}

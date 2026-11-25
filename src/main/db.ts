import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { DownloadItem, DownloadStatus, AppSettings, DEFAULT_SETTINGS } from '../shared/types'

interface Store {
  downloads: DownloadItem[]
  settings: AppSettings | null
}

let storePath = ''
let store: Store = { downloads: [], settings: null }

function persist(): void {
  writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8')
}

export function initDb(): void {
  const dir = app.getPath('userData')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  storePath = join(dir, 'manialink-store.json')
  if (existsSync(storePath)) {
    try {
      store = JSON.parse(readFileSync(storePath, 'utf8')) as Store
      if (!Array.isArray(store.downloads)) store.downloads = []
    } catch {
      store = { downloads: [], settings: null }
    }
  } else {
    persist()
  }
}

export function insertDownload(item: DownloadItem): void {
  store.downloads.unshift(item)
  persist()
}

export function updateDownload(item: DownloadItem): void {
  const idx = store.downloads.findIndex((d) => d.id === item.id)
  if (idx === -1) {
    store.downloads.unshift(item)
  } else {
    store.downloads[idx] = item
  }
  persist()
}

export function getDownload(id: string): DownloadItem | null {
  return store.downloads.find((d) => d.id === id) ?? null
}

export function listActiveDownloads(): DownloadItem[] {
  return store.downloads
    .filter((d) => d.status === 'queued' || d.status === 'downloading')
    .sort((a, b) => a.createdAt - b.createdAt)
}

export function listHistory(limit = 200): DownloadItem[] {
  return store.downloads
    .filter((d) => ['completed', 'failed', 'cancelled'].includes(d.status))
    .sort((a, b) => (b.finishedAt || b.updatedAt) - (a.finishedAt || a.updatedAt))
    .slice(0, limit)
}

export function searchHistory(query: string, limit = 200): DownloadItem[] {
  const q = query.trim().toLowerCase()
  return listHistory(1000)
    .filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.url.toLowerCase().includes(q) ||
        d.platform.toLowerCase().includes(q)
    )
    .slice(0, limit)
}

export function deleteDownload(id: string): void {
  store.downloads = store.downloads.filter((d) => d.id !== id)
  persist()
}

export function clearFinished(): void {
  store.downloads = store.downloads.filter(
    (d) => d.status === 'queued' || d.status === 'downloading'
  )
  persist()
}

export function resetInterrupted(): void {
  const now = Date.now()
  for (const d of store.downloads) {
    if (d.status === 'queued' || d.status === 'downloading') {
      d.status = 'failed' as DownloadStatus
      d.error = 'Interrompu'
      d.updatedAt = now
      d.finishedAt = now
    }
  }
  persist()
}

export function loadSettings(defaultDownloadDir: string): AppSettings {
  if (!store.settings) {
    return { ...DEFAULT_SETTINGS, downloadDir: defaultDownloadDir }
  }
  return {
    ...DEFAULT_SETTINGS,
    ...store.settings,
    downloadDir: store.settings.downloadDir || defaultDownloadDir
  }
}

export function saveSettings(settings: AppSettings): void {
  store.settings = settings
  persist()
}

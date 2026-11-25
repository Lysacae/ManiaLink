import { BrowserWindow } from 'electron'
import { existsSync, unlinkSync } from 'fs'
import { randomUUID } from 'crypto'
import {
  AppSettings,
  DownloadItem,
  DownloadProgress,
  VideoMetadata
} from '../shared/types'
import { IpcChannels } from '../shared/ipc'
import * as db from './db'
import { resolveBinary } from './binaries'
import { pathsFromSettings, startDownload, YtDlpPaths } from './ytdlp'
import { ChildProcessWithoutNullStreams } from 'child_process'

export class DownloadQueue {
  private active = new Map<string, ChildProcessWithoutNullStreams>()
  private settings: AppSettings
  private getWindow: () => BrowserWindow | null

  constructor(settings: AppSettings, getWindow: () => BrowserWindow | null) {
    this.settings = settings
    this.getWindow = getWindow
  }

  updateSettings(settings: AppSettings): void {
    this.settings = settings
    this.pump()
  }

  getPaths(): YtDlpPaths {
    return pathsFromSettings(this.settings, resolveBinary)
  }

  listActive(): DownloadItem[] {
    return db.listActiveDownloads()
  }

  listHistory(): DownloadItem[] {
    return db.listHistory()
  }

  searchHistory(q: string): DownloadItem[] {
    return db.searchHistory(q)
  }

  add(meta: VideoMetadata, formatId: string, formatLabel: string): DownloadItem {
    const now = Date.now()
    const item: DownloadItem = {
      id: randomUUID(),
      url: meta.url,
      title: meta.title,
      thumbnail: meta.thumbnail,
      platform: meta.platform,
      platformId: meta.platformId,
      formatId,
      formatLabel,
      status: 'queued',
      progress: { percent: 0 },
      createdAt: now,
      updatedAt: now
    }
    db.insertDownload(item)
    this.emitUpdated(item)
    this.pump()
    return item
  }

  cancel(id: string): DownloadItem | null {
    const proc = this.active.get(id)
    if (proc) {
      try {
        proc.kill()
      } catch {
        /* ignore */
      }
      this.active.delete(id)
    }
    const item = db.getDownload(id)
    if (!item) return null
    if (item.status === 'completed') return item

    item.status = 'cancelled'
    item.error = undefined
    item.updatedAt = Date.now()
    item.finishedAt = Date.now()
    db.updateDownload(item)
    this.emitUpdated(item)
    this.pump()
    return item
  }

  retry(id: string): DownloadItem | null {
    const item = db.getDownload(id)
    if (!item) return null
    item.status = 'queued'
    item.progress = { percent: 0 }
    item.error = undefined
    item.outputPath = undefined
    item.finishedAt = undefined
    item.updatedAt = Date.now()
    db.updateDownload(item)
    this.emitUpdated(item)
    this.pump()
    return item
  }

  delete(id: string, removeFile: boolean): void {
    const item = db.getDownload(id)
    if (!item) return
    this.cancel(id)
    if (removeFile && item.outputPath && existsSync(item.outputPath)) {
      try {
        unlinkSync(item.outputPath)
      } catch {
        /* ignore */
      }
    }
    db.deleteDownload(id)
  }

  private emitProgress(id: string, progress: DownloadProgress): void {
    const win = this.getWindow()
    win?.webContents.send(IpcChannels.downloadProgress, { id, progress })
  }

  private emitUpdated(item: DownloadItem): void {
    const win = this.getWindow()
    win?.webContents.send(IpcChannels.downloadUpdated, item)
  }

  private pump(): void {
    const activeCount = [...this.active.keys()].length
    const slots = Math.max(1, this.settings.maxConcurrent) - activeCount
    if (slots <= 0) return

    const queued = db.listActiveDownloads().filter((d) => d.status === 'queued')
    for (const item of queued.slice(0, slots)) {
      this.startOne(item)
    }
  }

  private startOne(item: DownloadItem): void {
    item.status = 'downloading'
    item.updatedAt = Date.now()
    item.progress = { percent: 0 }
    db.updateDownload(item)
    this.emitUpdated(item)

    const paths = this.getPaths()
    const handle = startDownload(
      paths,
      {
        url: item.url,
        formatId: item.formatId,
        title: item.title,
        downloadDir: this.settings.downloadDir
      },
      {
        onProgress: (p) => {
          const current = db.getDownload(item.id)
          if (!current || current.status !== 'downloading') return
          current.progress = p
          current.updatedAt = Date.now()
          db.updateDownload(current)
          this.emitProgress(item.id, p)
        }
      }
    )

    this.active.set(item.id, handle.process)

    handle.done
      .then((outputPath) => {
        this.active.delete(item.id)
        const current = db.getDownload(item.id)
        if (!current) return
        if (current.status === 'cancelled') {
          this.pump()
          return
        }
        if (!existsSync(outputPath)) {
          current.status = 'failed'
          current.error = 'Fichier introuvable après téléchargement'
          current.finishedAt = Date.now()
          current.updatedAt = Date.now()
          db.updateDownload(current)
          this.emitUpdated(current)
          this.pump()
          return
        }
        current.status = 'completed'
        current.outputPath = outputPath
        current.progress = { percent: 100 }
        current.error = undefined
        current.finishedAt = Date.now()
        current.updatedAt = Date.now()
        db.updateDownload(current)
        this.emitUpdated(current)
        this.pump()
      })
      .catch((err: Error) => {
        this.active.delete(item.id)
        const current = db.getDownload(item.id)
        if (!current) return
        if (current.status === 'cancelled') {
          this.pump()
          return
        }
        current.status = 'failed'
        current.error = err.message || 'Échec du téléchargement'
        current.finishedAt = Date.now()
        current.updatedAt = Date.now()
        db.updateDownload(current)
        this.emitUpdated(current)
        this.pump()
      })
  }
}

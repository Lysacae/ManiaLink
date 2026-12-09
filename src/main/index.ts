import { app, BrowserWindow, clipboard, dialog, ipcMain, shell } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'
import { electronApp, optimizer, is } from './utils/electron-toolkit'
import { IpcChannels } from '../shared/ipc'
import { AppSettings, ResolveResponse } from '../shared/types'
import * as db from './db'
import { registry } from './connectors/registry'
import { DownloadQueue } from './queue'
import { resolveBinary } from './binaries'
import { downloadAndRunUpdate, fetchLatestUpdate, openUpdateUrl } from './updates'
import { APP_VERSION } from '../shared/version'

let mainWindow: BrowserWindow | null = null
let settings: AppSettings
let queue: DownloadQueue

function createWindow(): void {
  const iconPath = join(__dirname, '../../resources/icon.png')
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 860,
    minHeight: 600,
    show: false,
    title: 'ManiaLink',
    backgroundColor: '#1E1F22',
    ...(existsSync(iconPath) ? { icon: iconPath } : {}),
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerIpc(): void {
  ipcMain.handle(IpcChannels.platformsList, async () => {
    await registry.refreshHealth(queue.getPaths())
    return registry.listPlatforms()
  })

  ipcMain.handle(IpcChannels.detectUrl, async (_e, url: string) => {
    const trimmed = (url || '').trim()
    if (!trimmed) return { platformId: null, platformName: null, healthy: false }
    try {
      new URL(trimmed)
    } catch {
      return { platformId: null, platformName: null, healthy: false }
    }
    const c = registry.detect(trimmed)
    if (!c) return { platformId: null, platformName: null, healthy: false }
    return { platformId: c.id, platformName: c.name, healthy: true }
  })

  ipcMain.handle(IpcChannels.resolveUrl, async (_e, url: string): Promise<ResolveResponse> => {
    const trimmed = (url || '').trim()
    if (!trimmed) return { ok: false, error: 'URL vide' }
    try {
      new URL(trimmed)
    } catch {
      return { ok: false, error: 'Lien invalide' }
    }

    const connector = registry.detect(trimmed)
    if (!connector) {
      return { ok: false, error: 'Aucune source compatible' }
    }

    try {
      const data = await connector.resolve(trimmed, queue.getPaths())
      return { ok: true, data }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Source inaccessible'
      return { ok: false, error: message }
    }
  })

  ipcMain.handle(IpcChannels.queueList, () => queue.listActive())

  ipcMain.handle(
    IpcChannels.queueAdd,
    async (
      _e,
      payload: { meta: Parameters<DownloadQueue['add']>[0]; formatId: string; formatLabel: string }
    ) => {
      if (!existsSync(settings.downloadDir)) {
        try {
          mkdirSync(settings.downloadDir, { recursive: true })
        } catch {
          throw new Error('Dossier de destination inaccessible')
        }
      }
      return queue.add(payload.meta, payload.formatId, payload.formatLabel)
    }
  )

  ipcMain.handle(IpcChannels.queueCancel, (_e, id: string) => queue.cancel(id))
  ipcMain.handle(IpcChannels.queueRetry, (_e, id: string) => queue.retry(id))
  ipcMain.handle(IpcChannels.queueClearFinished, () => {
    db.clearFinished()
    return true
  })

  ipcMain.handle(IpcChannels.historyList, () => queue.listHistory())
  ipcMain.handle(IpcChannels.historySearch, (_e, q: string) => queue.searchHistory(q))
  ipcMain.handle(IpcChannels.historyDelete, (_e, id: string, removeFile: boolean) => {
    queue.delete(id, removeFile)
    return true
  })
  ipcMain.handle(IpcChannels.historyOpenFile, async (_e, path: string) => {
    if (!path || !existsSync(path)) return false
    await shell.openPath(path)
    return true
  })
  ipcMain.handle(IpcChannels.historyReveal, (_e, path: string) => {
    if (!path || !existsSync(path)) return false
    shell.showItemInFolder(path)
    return true
  })

  ipcMain.handle(IpcChannels.settingsGet, () => settings)
  ipcMain.handle(IpcChannels.settingsSet, (_e, next: AppSettings) => {
    settings = { ...settings, ...next }
    db.saveSettings(settings)
    queue.updateSettings(settings)
    return settings
  })
  ipcMain.handle(IpcChannels.settingsPickDir, async () => {
    const res = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory', 'createDirectory']
    })
    if (res.canceled || !res.filePaths[0]) return null
    return res.filePaths[0]
  })
  ipcMain.handle(IpcChannels.settingsPickFile, async (_e, filters?: Electron.FileFilter[]) => {
    const res = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile'],
      filters: filters || [{ name: 'Exécutable', extensions: ['exe', '*'] }]
    })
    if (res.canceled || !res.filePaths[0]) return null
    return res.filePaths[0]
  })

  ipcMain.handle(IpcChannels.appGetVersion, () => APP_VERSION)
  ipcMain.handle(IpcChannels.clipboardRead, () => clipboard.readText())
  ipcMain.handle(IpcChannels.appOpenExternal, async (_e, url: string) => {
    await shell.openExternal(url)
    return true
  })
  ipcMain.handle(IpcChannels.updatesCheck, async () => fetchLatestUpdate(APP_VERSION))
  ipcMain.handle(IpcChannels.updatesInstall, async (_e, url: string) => {
    await downloadAndRunUpdate(url)
    return true
  })
  ipcMain.handle(IpcChannels.updatesOpenUrl, async (_e, url: string) => {
    await openUpdateUrl(url)
    return true
  })
}

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.manialink.app')
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  db.initDb()
  db.resetInterrupted()

  const defaultDir = join(app.getPath('downloads'), 'ManiaLink')
  if (!existsSync(defaultDir)) mkdirSync(defaultDir, { recursive: true })

  settings = db.loadSettings(defaultDir)
  if (!settings.ytdlpPath) settings.ytdlpPath = resolveBinary('yt-dlp', '')
  if (!settings.ffmpegPath) settings.ffmpegPath = resolveBinary('ffmpeg', '')
  db.saveSettings(settings)

  queue = new DownloadQueue(settings, () => mainWindow)
  await registry.refreshHealth(queue.getPaths())

  registerIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

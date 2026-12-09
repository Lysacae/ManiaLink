import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron'
import { IpcChannels } from '../shared/ipc'
import type {
  AppSettings,
  DetectResult,
  DownloadItem,
  DownloadProgress,
  PlatformInfo,
  ResolveResponse,
  VideoMetadata
} from '../shared/types'
import type { LatestUpdate } from '../shared/version'

const api = {
  listPlatforms: (): Promise<PlatformInfo[]> => ipcRenderer.invoke(IpcChannels.platformsList),
  detectUrl: (url: string): Promise<DetectResult> => ipcRenderer.invoke(IpcChannels.detectUrl, url),
  resolveUrl: (url: string): Promise<ResolveResponse> =>
    ipcRenderer.invoke(IpcChannels.resolveUrl, url),
  listQueue: (): Promise<DownloadItem[]> => ipcRenderer.invoke(IpcChannels.queueList),
  addDownload: (
    meta: VideoMetadata,
    formatId: string,
    formatLabel: string
  ): Promise<DownloadItem> =>
    ipcRenderer.invoke(IpcChannels.queueAdd, { meta, formatId, formatLabel }),
  cancelDownload: (id: string): Promise<DownloadItem | null> =>
    ipcRenderer.invoke(IpcChannels.queueCancel, id),
  retryDownload: (id: string): Promise<DownloadItem | null> =>
    ipcRenderer.invoke(IpcChannels.queueRetry, id),
  clearFinished: (): Promise<boolean> => ipcRenderer.invoke(IpcChannels.queueClearFinished),
  listHistory: (): Promise<DownloadItem[]> => ipcRenderer.invoke(IpcChannels.historyList),
  searchHistory: (q: string): Promise<DownloadItem[]> =>
    ipcRenderer.invoke(IpcChannels.historySearch, q),
  deleteHistory: (id: string, removeFile: boolean): Promise<boolean> =>
    ipcRenderer.invoke(IpcChannels.historyDelete, id, removeFile),
  openFile: (path: string): Promise<boolean> =>
    ipcRenderer.invoke(IpcChannels.historyOpenFile, path),
  revealFile: (path: string): Promise<boolean> =>
    ipcRenderer.invoke(IpcChannels.historyReveal, path),
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke(IpcChannels.settingsGet),
  setSettings: (s: AppSettings): Promise<AppSettings> =>
    ipcRenderer.invoke(IpcChannels.settingsSet, s),
  pickDirectory: (): Promise<string | null> => ipcRenderer.invoke(IpcChannels.settingsPickDir),
  pickFile: (filters?: { name: string; extensions: string[] }[]): Promise<string | null> =>
    ipcRenderer.invoke(IpcChannels.settingsPickFile, filters),
  getVersion: (): Promise<string> => ipcRenderer.invoke(IpcChannels.appGetVersion),
  readClipboard: (): Promise<string> => ipcRenderer.invoke(IpcChannels.clipboardRead),
  openExternal: (url: string): Promise<boolean> =>
    ipcRenderer.invoke(IpcChannels.appOpenExternal, url),
  checkUpdates: (): Promise<LatestUpdate> => ipcRenderer.invoke(IpcChannels.updatesCheck),
  installUpdate: (url: string): Promise<boolean> =>
    ipcRenderer.invoke(IpcChannels.updatesInstall, url),
  openUpdateUrl: (url: string): Promise<boolean> =>
    ipcRenderer.invoke(IpcChannels.updatesOpenUrl, url),
  onProgress: (
    cb: (payload: { id: string; progress: DownloadProgress }) => void
  ): (() => void) => {
    const listener = (
      _e: IpcRendererEvent,
      payload: { id: string; progress: DownloadProgress }
    ): void => cb(payload)
    ipcRenderer.on(IpcChannels.downloadProgress, listener)
    return () => ipcRenderer.removeListener(IpcChannels.downloadProgress, listener)
  },
  onUpdated: (cb: (item: DownloadItem) => void): (() => void) => {
    const listener = (_e: IpcRendererEvent, item: DownloadItem): void => cb(item)
    ipcRenderer.on(IpcChannels.downloadUpdated, listener)
    return () => ipcRenderer.removeListener(IpcChannels.downloadUpdated, listener)
  }
}

contextBridge.exposeInMainWorld('manialink', api)

export type ManiaLinkApi = typeof api

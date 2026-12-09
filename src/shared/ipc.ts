export const IpcChannels = {
  platformsList: 'platforms:list',
  detectUrl: 'url:detect',
  resolveUrl: 'url:resolve',
  queueList: 'queue:list',
  queueAdd: 'queue:add',
  queueCancel: 'queue:cancel',
  queueRetry: 'queue:retry',
  queueClearFinished: 'queue:clear-finished',
  historyList: 'history:list',
  historySearch: 'history:search',
  historyDelete: 'history:delete',
  historyOpenFile: 'history:open-file',
  historyReveal: 'history:reveal',
  settingsGet: 'settings:get',
  settingsSet: 'settings:set',
  settingsPickDir: 'settings:pick-dir',
  settingsPickFile: 'settings:pick-file',
  downloadProgress: 'download:progress',
  downloadUpdated: 'download:updated',
  updatesCheck: 'updates:check',
  updatesInstall: 'updates:install',
  updatesOpenUrl: 'updates:open-url',
  appGetVersion: 'app:get-version',
  appOpenExternal: 'app:open-external',
  clipboardRead: 'clipboard:read'
} as const

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels]

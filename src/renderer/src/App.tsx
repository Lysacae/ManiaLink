import { useEffect, useState } from 'react'
import type { AppSettings } from '../../shared/types'
import type { LatestUpdate } from '../../shared/version'
import { isNewerVersion } from '../../shared/version'
import { Nav, PageId } from './components/Nav'
import { UpdateDialog } from './components/UpdateDialog'
import { useDownloads } from './hooks/useDownloads'
import {
  DownloadDraft,
  DownloadPage,
  emptyDownloadDraft
} from './pages/DownloadPage'
import { QueuePage } from './pages/QueuePage'
import { HistoryPage } from './pages/HistoryPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  const [page, setPage] = useState<PageId>('download')
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [draft, setDraft] = useState<DownloadDraft>(emptyDownloadDraft)
  const [update, setUpdate] = useState<LatestUpdate | null>(null)
  const [showUpdate, setShowUpdate] = useState(false)
  const { queue, history, refresh } = useDownloads()

  useEffect(() => {
    void window.manialink.getSettings().then(setSettings)
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const latest = await window.manialink.checkUpdates()
        if (
          !cancelled &&
          latest.version &&
          latest.downloadUrl &&
          isNewerVersion(latest.version, await window.manialink.getVersion())
        ) {
          setUpdate(latest)
          setShowUpdate(true)
        }
      } catch {
        /* offline / github indisponible */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  function patchDraft(
    patch: Partial<DownloadDraft> | ((prev: DownloadDraft) => DownloadDraft)
  ): void {
    setDraft((prev) => (typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }))
  }

  return (
    <div className="flex h-full min-h-0">
      <Nav page={page} onChange={setPage} queueCount={queue.length} />
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 pb-24 md:px-8 md:pb-8">
        {page === 'download' && (
          <DownloadPage
            settings={settings}
            draft={draft}
            onDraftChange={patchDraft}
            onQueued={() => {
              void refresh()
              setPage('queue')
            }}
          />
        )}
        {page === 'queue' && <QueuePage items={queue} onChange={() => void refresh()} />}
        {page === 'history' && <HistoryPage items={history} onChange={() => void refresh()} />}
        {page === 'settings' && (
          <SettingsPage
            settings={settings}
            pendingUpdate={update}
            onUpdateFound={(u) => {
              setUpdate(u)
              setShowUpdate(true)
            }}
            onSave={async (s) => {
              const next = await window.manialink.setSettings(s)
              setSettings(next)
            }}
          />
        )}
      </main>
      {showUpdate && update && (
        <UpdateDialog update={update} onLater={() => setShowUpdate(false)} />
      )}
    </div>
  )
}

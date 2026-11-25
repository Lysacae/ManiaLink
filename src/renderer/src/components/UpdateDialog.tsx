import { useState } from 'react'
import type { LatestUpdate } from '../../../shared/version'
import { APP_VERSION } from '../../../shared/version'

export function UpdateDialog({
  update,
  onLater
}: {
  update: LatestUpdate
  onLater: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function install(): Promise<void> {
    if (!update.downloadUrl) return
    setBusy(true)
    setError(null)
    try {
      await window.manialink.installUpdate(update.downloadUrl)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Échec')
      try {
        await window.manialink.openUpdateUrl(update.downloadUrl)
      } catch {
        /* ignore */
      }
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-6 backdrop-blur-sm">
      <div className="card-surface w-full max-w-md space-y-4 p-5 text-center shadow-glow animate-fadeUp">
        <h2 className="text-xl font-semibold text-white">Mise à jour disponible</h2>
        <p className="text-sm text-mist">
          Version actuelle {APP_VERSION} → {update.version}
        </p>
        {update.notes ? (
          <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-ink-line bg-ink-soft px-3 py-2 text-left text-sm text-mist-bright">
            {update.notes}
          </div>
        ) : null}
        {error && <p className="text-sm text-danger">{error}</p>}
        {busy && (
          <p className="text-sm text-mist">ManiaLink va se fermer pour installer la mise à jour.</p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className="btn-primary"
            disabled={busy || !update.downloadUrl}
            onClick={() => void install()}
          >
            {busy ? 'Installation…' : 'Installer'}
          </button>
          <button type="button" className="btn-ghost" disabled={busy} onClick={onLater}>
            Plus tard
          </button>
        </div>
      </div>
    </div>
  )
}

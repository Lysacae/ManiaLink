import type { DownloadItem } from '../../../shared/types'
import { statusLabel } from '../lib/format'

function ProgressBar({ percent }: { percent: number }) {
  const p = Math.max(0, Math.min(100, percent))
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-line">
      <div
        className="h-full rounded-full bg-gradient-to-r from-accent-dim to-accent transition-all duration-300"
        style={{ width: `${p}%` }}
      />
    </div>
  )
}

export function QueuePage({
  items,
  onChange
}: {
  items: DownloadItem[]
  onChange: () => void
}) {
  async function cancel(id: string): Promise<void> {
    await window.manialink.cancelDownload(id)
    onChange()
  }

  async function retry(id: string): Promise<void> {
    await window.manialink.retryDownload(id)
    onChange()
  }

  if (!items.length) {
    return (
      <div className="animate-fadeUp py-16 text-center text-mist">
        File vide. Lance un téléchargement.
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 animate-fadeUp">
      <header>
        <h1 className="text-2xl font-semibold text-white">File d’attente</h1>
        <p className="mt-1 text-sm text-mist">{items.length} en cours</p>
      </header>

      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="card-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate font-medium text-white">{item.title}</div>
                <div className="mt-1 text-xs text-mist">
                  {item.platform} · {item.formatLabel} · {statusLabel(item.status)}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {(item.status === 'failed' || item.status === 'cancelled') && (
                  <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => void retry(item.id)}>
                    Relancer
                  </button>
                )}
                {(item.status === 'queued' || item.status === 'downloading') && (
                  <button type="button" className="btn-danger !px-3 !py-1.5 text-xs" onClick={() => void cancel(item.id)}>
                    Annuler
                  </button>
                )}
              </div>
            </div>

            {item.status === 'downloading' && (
              <div className="mt-3 space-y-2">
                <ProgressBar percent={item.progress.percent} />
                <div className="flex flex-wrap gap-3 font-mono text-xs text-mist">
                  <span>{item.progress.percent.toFixed(1)}%</span>
                  {item.progress.speed && <span>{item.progress.speed}</span>}
                  {item.progress.eta && <span>ETA {item.progress.eta}</span>}
                </div>
              </div>
            )}

            {item.status === 'queued' && (
              <div className="mt-3 text-xs text-mist animate-pulseSoft">En attente…</div>
            )}

            {item.error && <div className="mt-2 text-xs text-danger">{item.error}</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}

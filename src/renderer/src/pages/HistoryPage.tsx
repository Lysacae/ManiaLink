import { useMemo, useState } from 'react'
import type { DownloadItem } from '../../../shared/types'
import { fileTypeLabel, statusLabel } from '../lib/format'

export function HistoryPage({
  items,
  onChange
}: {
  items: DownloadItem[]
  onChange: () => void
}) {
  const [q, setQ] = useState('')

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return items
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(needle) ||
        i.url.toLowerCase().includes(needle) ||
        i.platform.toLowerCase().includes(needle)
    )
  }, [items, q])

  async function remove(id: string, withFile: boolean): Promise<void> {
    await window.manialink.deleteHistory(id, withFile)
    onChange()
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 animate-fadeUp">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Historique</h1>
          <p className="mt-1 text-sm text-mist">{filtered.length} entrées</p>
        </div>
        <input
          className="field max-w-xs"
          placeholder="Rechercher…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </header>

      {!filtered.length ? (
        <div className="py-12 text-center text-mist">Aucun téléchargement.</div>
      ) : (
        <ul className="space-y-2">
          {filtered.map((item) => {
            const type = fileTypeLabel(item.outputPath, item.formatLabel)
            return (
            <li key={item.id} className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-white">{item.title}</div>
                <div className="mt-1 text-xs text-mist">
                  {item.platform} · {statusLabel(item.status)}
                  {type ? ` · ${type}` : ''}
                  {item.error ? ` · ${item.error}` : ''}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {item.status === 'completed' && item.outputPath && (
                  <>
                    <button
                      type="button"
                      className="btn-ghost !px-3 !py-1.5 text-xs"
                      onClick={() => void window.manialink.openFile(item.outputPath!)}
                    >
                      Ouvrir
                    </button>
                    <button
                      type="button"
                      className="btn-ghost !px-3 !py-1.5 text-xs"
                      onClick={() => void window.manialink.revealFile(item.outputPath!)}
                    >
                      Dossier
                    </button>
                  </>
                )}
                {(item.status === 'failed' || item.status === 'cancelled') && (
                  <button
                    type="button"
                    className="btn-ghost !px-3 !py-1.5 text-xs"
                    onClick={() => void window.manialink.retryDownload(item.id).then(onChange)}
                  >
                    Relancer
                  </button>
                )}
                <button
                  type="button"
                  className="btn-danger !px-3 !py-1.5 text-xs"
                  onClick={() => void remove(item.id, false)}
                >
                  Supprimer
                </button>
              </div>
            </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

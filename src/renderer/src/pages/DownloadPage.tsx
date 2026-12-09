import { FormEvent, useEffect, useMemo, useState } from 'react'
import type { AppSettings, VideoMetadata } from '../../../shared/types'
import { formatBytes, formatDuration } from '../lib/format'

export interface DownloadDraft {
  url: string
  detectLabel: string | null
  error: string | null
  meta: VideoMetadata | null
  formatId: string
  title: string
}

export const emptyDownloadDraft = (): DownloadDraft => ({
  url: '',
  detectLabel: null,
  error: null,
  meta: null,
  formatId: '',
  title: ''
})

export function DownloadPage({
  settings,
  draft,
  onDraftChange,
  onQueued
}: {
  settings: AppSettings | null
  draft: DownloadDraft
  onDraftChange: (patch: Partial<DownloadDraft> | ((prev: DownloadDraft) => DownloadDraft)) => void
  onQueued: () => void
}) {
  const { url, detectLabel, error, meta, formatId, title } = draft
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      const v = url.trim()
      if (!v) {
        onDraftChange({ detectLabel: null })
        return
      }
      void window.manialink.detectUrl(v).then((d) => {
        onDraftChange({ detectLabel: d.platformName })
      })
    }, 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])

  const preferredFormat = useMemo(() => {
    if (!meta?.formats?.length) return ''
    const height = settings?.preferredHeight || 1080
    const ext = (settings?.preferredExt || 'mp4').toLowerCase()
    const scored = [...meta.formats].sort((a, b) => {
      const ha = a.height || 0
      const hb = b.height || 0
      const da = Math.abs(ha - height)
      const db = Math.abs(hb - height)
      if (da !== db) return da - db
      const ea = a.ext === ext ? 0 : 1
      const eb = b.ext === ext ? 0 : 1
      return ea - eb
    })
    return scored[0]?.id || meta.formats[0].id
  }, [meta, settings])

  useEffect(() => {
    if (preferredFormat && !formatId) onDraftChange({ formatId: preferredFormat })
    else if (preferredFormat && meta && !meta.formats.some((f) => f.id === formatId)) {
      onDraftChange({ formatId: preferredFormat })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferredFormat, meta])

  async function analyze(e?: FormEvent): Promise<void> {
    e?.preventDefault()
    onDraftChange({ error: null, meta: null })
    const trimmed = url.trim()
    if (!trimmed) {
      onDraftChange({ error: 'Colle une URL' })
      return
    }
    setLoading(true)
    try {
      const res = await window.manialink.resolveUrl(trimmed)
      if (!res.ok) {
        onDraftChange({ error: res.error })
        return
      }
      onDraftChange({ meta: res.data, formatId: '', title: res.data.title })
    } catch (err) {
      onDraftChange({ error: err instanceof Error ? err.message : 'Erreur' })
    } finally {
      setLoading(false)
    }
  }

  async function startDownload(): Promise<void> {
    if (!meta || !formatId) return
    const fmt = meta.formats.find((f) => f.id === formatId)
    setAdding(true)
    onDraftChange({ error: null })
    try {
      const filename = title.trim() || meta.title
      await window.manialink.addDownload(
        { ...meta, title: filename },
        formatId,
        fmt?.label || formatId
      )
      onDraftChange(emptyDownloadDraft())
      onQueued()
    } catch (err) {
      onDraftChange({ error: err instanceof Error ? err.message : 'Impossible d’ajouter' })
    } finally {
      setAdding(false)
    }
  }

  async function pasteClipboard(): Promise<void> {
    try {
      const text = (await window.manialink.readClipboard()).trim()
      if (!text) return
      onDraftChange({ url: text, meta: null, error: null, title: '' })
    } catch (err) {
      onDraftChange({ error: err instanceof Error ? err.message : 'Presse-papier inaccessible' })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 animate-fadeUp pt-2">
      <form onSubmit={analyze}>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              className={`field text-base ${detectLabel ? 'pr-40' : 'pr-12'}`}
              placeholder="https://…"
              value={url}
              onChange={(e) =>
                onDraftChange({ url: e.target.value, meta: null, error: null, title: '' })
              }
              autoFocus
              spellCheck={false}
            />
            {detectLabel && (
              <span className="pointer-events-none absolute right-11 top-1/2 -translate-y-1/2 bg-accent/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-accent">
                {detectLabel}
              </span>
            )}
            <button
              type="button"
              className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-accent hover:bg-white/5"
              aria-label="Coller le presse-papier"
              onClick={() => void pasteClipboard()}
            >
              <ClipboardIcon />
            </button>
          </div>
          <button type="submit" className="btn-primary shrink-0" disabled={loading}>
            {loading ? 'Analyse…' : 'Analyser'}
          </button>
          {url && (
            <button
              type="button"
              className="btn-ghost shrink-0"
              onClick={() => onDraftChange(emptyDownloadDraft())}
            >
              Effacer
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {meta && (
        <section className="card-surface overflow-hidden animate-fadeUp">
          <div className="flex flex-col gap-4 p-4 sm:flex-row">
            {meta.thumbnail ? (
              <img
                src={meta.thumbnail}
                alt=""
                className="h-28 w-full shrink-0 object-cover sm:w-44"
              />
            ) : (
              <div className="flex h-28 w-full shrink-0 items-center justify-center bg-ink-soft text-mist sm:w-44">
                Aperçu
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs uppercase tracking-wide text-accent">{meta.platform}</div>
              <label className="mt-2 block text-xs uppercase tracking-wide text-mist">Titre</label>
              <input
                className="field mt-1"
                value={title}
                placeholder={meta.title}
                aria-label="Titre de la vidéo"
                spellCheck={false}
                onChange={(e) => onDraftChange({ title: e.target.value })}
              />
              <div className="mt-2 flex flex-wrap gap-3 text-sm text-mist">
                <span>{formatDuration(meta.duration)}</span>
                {meta.uploader && <span>{meta.uploader}</span>}
              </div>
            </div>
          </div>

          <div className="border-t border-ink-line p-4">
            <label className="mb-2 block text-sm text-mist">Format</label>
            <select
              className="field"
              value={formatId}
              onChange={(e) => onDraftChange({ formatId: e.target.value })}
            >
              {meta.formats.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                  {f.filesize ? ` · ${formatBytes(f.filesize)}` : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-primary mt-4 w-full sm:w-auto"
              disabled={adding || !formatId}
              onClick={() => void startDownload()}
            >
              {adding ? 'Ajout…' : 'Télécharger'}
            </button>
          </div>
        </section>
      )}

    </div>
  )
}

function ClipboardIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="8" y="3" width="8" height="4" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  )
}

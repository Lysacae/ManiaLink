import { FormEvent, useEffect, useMemo, useState } from 'react'
import type { AppSettings, PlatformInfo, VideoMetadata } from '../../../shared/types'
import { formatBytes, formatDuration } from '../lib/format'

export interface DownloadDraft {
  url: string
  detectLabel: string | null
  error: string | null
  meta: VideoMetadata | null
  formatId: string
}

export const emptyDownloadDraft = (): DownloadDraft => ({
  url: '',
  detectLabel: null,
  error: null,
  meta: null,
  formatId: ''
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
  const { url, detectLabel, error, meta, formatId } = draft
  const [platforms, setPlatforms] = useState<PlatformInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    void window.manialink.listPlatforms().then(setPlatforms)
  }, [])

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
      onDraftChange({ meta: res.data, formatId: '' })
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
      await window.manialink.addDownload(meta, formatId, fmt?.label || formatId)
      onDraftChange(emptyDownloadDraft())
      onQueued()
    } catch (err) {
      onDraftChange({ error: err instanceof Error ? err.message : 'Impossible d’ajouter' })
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 animate-fadeUp">
      <header className="pt-2 md:pt-6">
        <h1 className="text-4xl font-semibold tracking-tight text-white md:text-5xl">ManiaLink</h1>
        <p className="mt-2 text-mist">Colle un lien. Choisis. Télécharge.</p>
      </header>

      <form onSubmit={analyze} className="space-y-3">
        <div className="relative">
          <input
            className="field pr-28 text-base"
            placeholder="https://…"
            value={url}
            onChange={(e) => onDraftChange({ url: e.target.value, meta: null, error: null })}
            autoFocus
            spellCheck={false}
          />
          {detectLabel && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-accent/15 px-2 py-1 text-xs font-medium text-accent">
              {detectLabel}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-primary min-w-[140px]" disabled={loading}>
            {loading ? 'Analyse…' : 'Analyser'}
          </button>
          {url && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => onDraftChange(emptyDownloadDraft())}
            >
              Effacer
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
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
                className="h-36 w-full shrink-0 rounded-xl object-cover sm:h-28 sm:w-44"
              />
            ) : (
              <div className="flex h-36 w-full shrink-0 items-center justify-center rounded-xl bg-ink-soft text-mist sm:h-28 sm:w-44">
                Aperçu
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs uppercase tracking-wide text-accent">{meta.platform}</div>
              <h2 className="mt-1 truncate text-lg font-medium text-white">{meta.title}</h2>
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

      {!meta && !loading && (
        <div className="text-sm text-mist/80">
          Sources actives :{' '}
          {platforms.length
            ? platforms.map((p) => p.name).join(' · ') + ' · et plus via yt-dlp'
            : 'yt-dlp requis'}
        </div>
      )}
    </div>
  )
}

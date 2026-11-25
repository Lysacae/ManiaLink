import { useEffect, useState } from 'react'
import type { AppSettings } from '../../../shared/types'
import type { LatestUpdate } from '../../../shared/version'
import {
  APP_VERSION,
  DISCORD_USER,
  GITHUB_URL,
  isNewerVersion
} from '../../../shared/version'

export function SettingsPage({
  settings,
  onSave,
  pendingUpdate,
  onUpdateFound
}: {
  settings: AppSettings | null
  onSave: (s: AppSettings) => Promise<void>
  pendingUpdate: LatestUpdate | null
  onUpdateFound: (u: LatestUpdate) => void
}) {
  const [form, setForm] = useState<AppSettings | null>(settings)
  const [saved, setSaved] = useState(false)
  const [checking, setChecking] = useState(false)
  const [updateMsg, setUpdateMsg] = useState<string | null>(null)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    setForm(settings)
  }, [settings])

  if (!form) {
    return <div className="text-mist">Chargement…</div>
  }

  function patch<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
    setSaved(false)
  }

  async function save(): Promise<void> {
    if (!form) return
    await onSave(form)
    setSaved(true)
  }

  async function checkUpdates(): Promise<void> {
    setChecking(true)
    setUpdateMsg(null)
    try {
      const latest = await window.manialink.checkUpdates()
      const current = await window.manialink.getVersion()
      if (latest.version && latest.downloadUrl && isNewerVersion(latest.version, current)) {
        onUpdateFound(latest)
        setUpdateMsg(`Version ${latest.version} disponible`)
      } else {
        setUpdateMsg('Déjà à jour')
      }
    } catch {
      setUpdateMsg('Vérification impossible')
    } finally {
      setChecking(false)
    }
  }

  async function installPending(): Promise<void> {
    if (!pendingUpdate?.downloadUrl) return
    setInstalling(true)
    try {
      await window.manialink.installUpdate(pendingUpdate.downloadUrl)
    } catch {
      await window.manialink.openUpdateUrl(pendingUpdate.downloadUrl)
      setInstalling(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 animate-fadeUp">
      <header>
        <h1 className="text-2xl font-semibold text-white">Paramètres</h1>
        <p className="mt-1 text-sm text-mist">Dossier, réseau, mises à jour · v{APP_VERSION}</p>
      </header>

      <section className="card-surface space-y-4 p-4">
        <div>
          <label className="mb-1.5 block text-sm text-mist">Dossier de destination</label>
          <div className="flex gap-2">
            <input className="field font-mono text-xs" value={form.downloadDir} readOnly />
            <button
              type="button"
              className="btn-ghost shrink-0"
              onClick={async () => {
                const dir = await window.manialink.pickDirectory()
                if (dir) patch('downloadDir', dir)
              }}
            >
              Choisir
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-mist">Extension préférée</label>
            <select
              className="field"
              value={form.preferredExt}
              onChange={(e) => patch('preferredExt', e.target.value)}
            >
              <option value="mp4">MP4</option>
              <option value="webm">WEBM</option>
              <option value="mkv">MKV</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-mist">Hauteur max</label>
            <select
              className="field"
              value={form.preferredHeight}
              onChange={(e) => patch('preferredHeight', Number(e.target.value))}
            >
              {[2160, 1440, 1080, 720, 480, 360].map((h) => (
                <option key={h} value={h}>
                  {h}p
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-mist">Téléchargements simultanés</label>
          <input
            type="number"
            min={1}
            max={5}
            className="field max-w-[120px]"
            value={form.maxConcurrent}
            onChange={(e) =>
              patch('maxConcurrent', Math.max(1, Math.min(5, Number(e.target.value) || 1)))
            }
          />
        </div>
      </section>

      <section className="card-surface space-y-4 p-4">
        <h2 className="text-sm font-medium text-white">Réseau / géo</h2>
        <p className="text-xs text-mist">
          Le VPN intégré à Brave ne s’applique pas à ManiaLink. Utilise un VPN système, ou un proxy
          local. Cookies : ferme le navigateur, ou choisis Brave si tu utilises Brave.
        </p>

        <label className="flex items-center gap-3 text-sm text-mist-bright">
          <input
            type="checkbox"
            className="h-4 w-4 accent-accent"
            checked={form.geoBypass !== false}
            onChange={(e) => patch('geoBypass', e.target.checked)}
          />
          Contournement géo (yt-dlp)
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-mist">Pays (ISO)</label>
            <input
              className="field uppercase"
              placeholder="US"
              maxLength={2}
              value={form.geoBypassCountry || 'US'}
              onChange={(e) => patch('geoBypassCountry', e.target.value.toUpperCase())}
              disabled={form.geoBypass === false}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-mist">Cookies navigateur</label>
            <select
              className="field"
              value={form.cookiesFromBrowser || ''}
              onChange={(e) => patch('cookiesFromBrowser', e.target.value)}
            >
              <option value="">Aucun (recommandé)</option>
              <option value="brave">Brave</option>
              <option value="chrome">Chrome</option>
              <option value="edge">Edge</option>
              <option value="firefox">Firefox</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-mist">
            Proxy (recommandé si VPN système insuffisant)
          </label>
          <input
            className="field font-mono text-xs"
            placeholder="socks5://127.0.0.1:1080"
            value={form.proxy || ''}
            onChange={(e) => patch('proxy', e.target.value)}
            spellCheck={false}
          />
        </div>
      </section>

      <section className="card-surface space-y-4 p-4">
        <h2 className="text-sm font-medium text-white">Binaires</h2>
        <div>
          <label className="mb-1.5 block text-sm text-mist">yt-dlp</label>
          <div className="flex gap-2">
            <input
              className="field font-mono text-xs"
              value={form.ytdlpPath}
              onChange={(e) => patch('ytdlpPath', e.target.value)}
            />
            <button
              type="button"
              className="btn-ghost shrink-0"
              onClick={async () => {
                const f = await window.manialink.pickFile([
                  { name: 'yt-dlp', extensions: ['exe'] }
                ])
                if (f) patch('ytdlpPath', f)
              }}
            >
              …
            </button>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm text-mist">ffmpeg</label>
          <div className="flex gap-2">
            <input
              className="field font-mono text-xs"
              value={form.ffmpegPath}
              onChange={(e) => patch('ffmpegPath', e.target.value)}
            />
            <button
              type="button"
              className="btn-ghost shrink-0"
              onClick={async () => {
                const f = await window.manialink.pickFile([
                  { name: 'ffmpeg', extensions: ['exe'] }
                ])
                if (f) patch('ffmpegPath', f)
              }}
            >
              …
            </button>
          </div>
        </div>
      </section>

      <section className="card-surface space-y-3 p-4">
        <h2 className="text-sm font-medium text-white">Mises à jour</h2>
        <p className="text-xs text-mist">Version installée : {APP_VERSION}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-ghost"
            disabled={checking}
            onClick={() => void checkUpdates()}
          >
            {checking ? 'Vérification…' : 'Vérifier les mises à jour'}
          </button>
          {pendingUpdate?.downloadUrl && (
            <button
              type="button"
              className="btn-primary"
              disabled={installing}
              onClick={() => void installPending()}
            >
              {installing ? 'Installation…' : `Installer ${pendingUpdate.version}`}
            </button>
          )}
        </div>
        {updateMsg && <p className="text-sm text-accent">{updateMsg}</p>}
      </section>

      <section className="card-surface space-y-3 p-4">
        <h2 className="text-sm font-medium text-white">Aide</h2>
        <div className="space-y-2 text-sm text-mist-bright">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-mist">GitHub</span>
            <button
              type="button"
              className="text-accent hover:underline"
              onClick={() => void window.manialink.openExternal(GITHUB_URL)}
            >
              github.com/Lysacae
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-mist">Discord</span>
            <span className="font-mono text-white">{DISCORD_USER}</span>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button type="button" className="btn-primary" onClick={() => void save()}>
          Enregistrer
        </button>
        {saved && <span className="text-sm text-accent">OK</span>}
      </div>
    </div>
  )
}

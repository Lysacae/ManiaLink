export function formatDuration(sec?: number): string {
  if (!sec || sec <= 0) return '—'
  const s = Math.floor(sec % 60)
  const m = Math.floor((sec / 60) % 60)
  const h = Math.floor(sec / 3600)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatBytes(n?: number): string {
  if (!n || n <= 0) return ''
  const units = ['o', 'Ko', 'Mo', 'Go']
  let v = n
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${units[i]}`
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'queued':
      return 'En attente'
    case 'downloading':
      return 'En cours'
    case 'completed':
      return 'Terminé'
    case 'failed':
      return 'Échec'
    case 'cancelled':
      return 'Annulé'
    default:
      return status
  }
}

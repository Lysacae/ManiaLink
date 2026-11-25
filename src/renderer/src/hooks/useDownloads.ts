import { useCallback, useEffect, useMemo, useState } from 'react'
import type { DownloadItem } from '../../../shared/types'

export function useDownloads(): {
  queue: DownloadItem[]
  history: DownloadItem[]
  refresh: () => Promise<void>
  mergeItem: (item: DownloadItem) => void
  applyProgress: (id: string, progress: DownloadItem['progress']) => void
} {
  const [items, setItems] = useState<DownloadItem[]>([])

  const refresh = useCallback(async () => {
    const [active, hist] = await Promise.all([
      window.manialink.listQueue(),
      window.manialink.listHistory()
    ])
    const map = new Map<string, DownloadItem>()
    for (const i of [...active, ...hist]) map.set(i.id, i)
    setItems([...map.values()])
  }, [])

  useEffect(() => {
    void refresh()
    const offP = window.manialink.onProgress(({ id, progress }) => {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, progress, status: 'downloading' } : i))
      )
    })
    const offU = window.manialink.onUpdated((item) => {
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.id === item.id)
        if (idx === -1) return [item, ...prev]
        const next = [...prev]
        next[idx] = item
        return next
      })
    })
    return () => {
      offP()
      offU()
    }
  }, [refresh])

  const queue = useMemo(
    () =>
      items
        .filter((i) => i.status === 'queued' || i.status === 'downloading')
        .sort((a, b) => a.createdAt - b.createdAt),
    [items]
  )

  const history = useMemo(
    () =>
      items
        .filter((i) => ['completed', 'failed', 'cancelled'].includes(i.status))
        .sort((a, b) => (b.finishedAt || b.updatedAt) - (a.finishedAt || a.updatedAt)),
    [items]
  )

  const mergeItem = useCallback((item: DownloadItem) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === item.id)
      if (idx === -1) return [item, ...prev]
      const next = [...prev]
      next[idx] = item
      return next
    })
  }, [])

  const applyProgress = useCallback((id: string, progress: DownloadItem['progress']) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, progress } : i)))
  }, [])

  return { queue, history, refresh, mergeItem, applyProgress }
}

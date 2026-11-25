import { VideoMetadata } from '../../shared/types'
import { YtDlpPaths, fetchMetadata } from '../ytdlp'
import { Connector } from './types'

const VIDEO_EXT = /\.(mp4|webm|mkv|mov|m4v|avi|flv|ts|m3u8)(\?.*)?$/i

export const directConnector: Connector = {
  id: 'direct',
  name: 'Fichier direct',
  hostPatterns: [/.*/],
  canHandle(url: string): boolean {
    try {
      const u = new URL(url)
      return VIDEO_EXT.test(u.pathname) || VIDEO_EXT.test(url)
    } catch {
      return false
    }
  },
  async probe(): Promise<boolean> {
    return true
  },
  async resolve(url: string, paths: YtDlpPaths): Promise<VideoMetadata> {
    try {
      return await fetchMetadata(paths, url, 'direct', 'Fichier direct')
    } catch {
      const name = decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'video.mp4')
      return {
        url,
        title: name,
        platform: 'Fichier direct',
        platformId: 'direct',
        formats: [
          {
            id: 'best',
            label: 'Original',
            ext: name.includes('.') ? name.split('.').pop() || 'mp4' : 'mp4'
          }
        ]
      }
    }
  }
}

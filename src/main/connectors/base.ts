import { VideoMetadata } from '../../shared/types'
import { fetchMetadata, YtDlpPaths } from '../ytdlp'
import { probeBinary } from '../binaries'
import { Connector } from './types'

export function createYtdlpConnector(opts: {
  id: string
  name: string
  hostPatterns: RegExp[]
  probeUrl?: string
}): Connector {
  return {
    id: opts.id,
    name: opts.name,
    hostPatterns: opts.hostPatterns,
    canHandle(url: string): boolean {
      try {
        const u = new URL(url)
        return opts.hostPatterns.some((re) => re.test(u.hostname) || re.test(url))
      } catch {
        return false
      }
    },
    async probe(paths: YtDlpPaths): Promise<boolean> {
      const ok = await probeBinary(paths.ytdlp, ['--version'])
      if (!ok) return false
      // Named connectors are healthy if yt-dlp runs; extractor presence is soft
      return true
    },
    async resolve(url: string, paths: YtDlpPaths): Promise<VideoMetadata> {
      return fetchMetadata(paths, url, opts.id, opts.name)
    }
  }
}

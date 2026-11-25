import { VideoMetadata } from '../../shared/types'
import { YtDlpPaths } from '../ytdlp'

export interface Connector {
  id: string
  name: string
  hostPatterns: RegExp[]
  canHandle(url: string): boolean
  probe(paths: YtDlpPaths): Promise<boolean>
  resolve(url: string, paths: YtDlpPaths): Promise<VideoMetadata>
}

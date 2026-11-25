import { createYtdlpConnector } from './base'

export const youtubeConnector = createYtdlpConnector({
  id: 'youtube',
  name: 'YouTube',
  hostPatterns: [/(^|\.)youtube\.com$/i, /(^|\.)youtu\.be$/i, /(^|\.)youtube-nocookie\.com$/i],
  probeUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw'
})

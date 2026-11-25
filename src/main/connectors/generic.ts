import { createYtdlpConnector } from './base'

/** Fallback pour toute URL publique gérée par yt-dlp (anime-sama, etc.) */
export const genericConnector = createYtdlpConnector({
  id: 'generic',
  name: 'Générique',
  hostPatterns: [/.*/]
})

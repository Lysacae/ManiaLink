import { createYtdlpConnector } from './base'

export const twitchConnector = createYtdlpConnector({
  id: 'twitch',
  name: 'Twitch',
  hostPatterns: [/(^|\.)twitch\.tv$/i, /(^|\.)clips\.twitch\.tv$/i]
})

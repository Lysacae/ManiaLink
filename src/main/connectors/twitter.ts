import { createYtdlpConnector } from './base'

export const twitterConnector = createYtdlpConnector({
  id: 'twitter',
  name: 'X / Twitter',
  hostPatterns: [/(^|\.)twitter\.com$/i, /(^|\.)x\.com$/i, /(^|\.)t\.co$/i]
})

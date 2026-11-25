import { PlatformInfo } from '../../shared/types'
import { YtDlpPaths } from '../ytdlp'
import { Connector } from './types'
import { youtubeConnector } from './youtube'
import { twitterConnector } from './twitter'
import { twitchConnector } from './twitch'
import { directConnector } from './direct'
import { genericConnector } from './generic'

export class ConnectorRegistry {
  private connectors: Connector[] = [
    youtubeConnector,
    twitterConnector,
    twitchConnector,
    directConnector,
    genericConnector
  ]
  private health = new Map<string, boolean>()

  async refreshHealth(paths: YtDlpPaths): Promise<void> {
    const results = await Promise.all(
      this.connectors.map(async (c) => {
        try {
          const ok = await c.probe(paths)
          return [c.id, ok] as const
        } catch {
          return [c.id, false] as const
        }
      })
    )
    for (const [id, ok] of results) this.health.set(id, ok)
  }

  listPlatforms(): PlatformInfo[] {
    return this.connectors
      .filter((c) => c.id !== 'generic')
      .map((c) => ({
        id: c.id,
        name: c.name,
        healthy: this.health.get(c.id) !== false,
        hostHints: c.hostPatterns.map((r) => r.source)
      }))
      .filter((p) => p.healthy)
  }

  detect(url: string): Connector | null {
    // Prefer named connectors over generic
    for (const c of this.connectors) {
      if (c.id === 'generic') continue
      if (this.health.get(c.id) === false) continue
      if (c.canHandle(url)) return c
    }
    if (this.health.get('generic') !== false && genericConnector.canHandle(url)) {
      return genericConnector
    }
    return null
  }

  get(id: string): Connector | undefined {
    return this.connectors.find((c) => c.id === id)
  }
}

export const registry = new ConnectorRegistry()

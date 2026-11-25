import type { ManiaLinkApi } from '../../preload/index'

declare global {
  interface Window {
    manialink: ManiaLinkApi
  }
}

export {}

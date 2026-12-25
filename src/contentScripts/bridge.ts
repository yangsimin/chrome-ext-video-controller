export interface ContentStatus {
  videoCount: number
  selectedIndex: number
  siteDisabled: boolean
  tempDisabled: boolean
  globalEnabled: boolean
  mounted: boolean
}

export interface ContentApi {
  getStatus: () => ContentStatus
  openHelp: () => void
}

let currentApi: ContentApi | null = null
let mountHandler: (() => void) | null = null

export function setContentApi(api: ContentApi | null) {
  currentApi = api
}

export function registerContentApi(api: ContentApi | null) {
  currentApi = api
}

export function getContentApi(): ContentApi | null {
  return currentApi
}

export function setMountHandler(handler: (() => void) | null) {
  mountHandler = handler
}

export function getMountHandler(): (() => void) | null {
  return mountHandler
}

export const CONTENT_MESSAGE_TYPES = {
  getStatus: 'vc:get-status',
  showHelp: 'vc:show-help',
} as const

import { backend } from '@backend'
import type { Advisor, Designer, Renderer, RoomMeasurer, TileIdentifier } from './types'

export * from './types'
export * from './advisorCore'
export * from './studioCore'

export const cloudMeasure: RoomMeasurer = {
  measure: (input) => backend.measureCloudRoom(input),
}

export const cloudIdentify: TileIdentifier = {
  identify: (input) => backend.identifyCloudTile(input),
}

export const cloudDesign: Designer = {
  design: (input) => backend.designCloudStudio(input),
}

export const cloudRender: Renderer = {
  render: (input) => backend.renderCloudRoom(input),
}

export const cloudAdvisor: Advisor = {
  ask: (input) => backend.askCloudAdvisor(input),
}

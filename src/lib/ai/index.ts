/**
 * The AI, however it is answered.
 *
 * The app does not know whether an answer came from the phone or from the
 * cloud. That is the point: the implementation can change without the pages
 * changing with it.
 */

export * from './types'
export * from './advisorCore'
export * from './studioCore'
export { cloudAdvisor, cloudDesign, cloudIdentify, cloudMeasure, cloudRender } from './cloud'

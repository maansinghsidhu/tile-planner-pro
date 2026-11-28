/**
 * What the app needs from the AI, and what it gives back.
 *
 * The app does not know whether an answer came from the phone or from the
 * cloud. That is the point: the implementation can change without the pages
 * changing with it.
 */

/** How sure the model is. */
export type Confidence = 'low' | 'medium' | 'high'

/** A thing in the picture whose size is known, so the picture can be measured. */
export interface ScaleReference {
  id: string
  label: string
  /** How long it is, in millimetres. */
  mm: number
}

/**
 * The things you can measure a room against.
 *
 * A photograph cannot give scale on its own, so the user says how long
 * something in the picture is. These are the things whose size everybody
 * roughly knows.
 */
export const SCALE_REFERENCES: ScaleReference[] = [
  { id: 'door-uk', label: 'A door (UK)', mm: 762 },
  { id: 'door-us', label: 'A door (US)', mm: 914 },
  { id: 'bath', label: 'A bath', mm: 1700 },
  { id: 'worktop', label: 'A worktop', mm: 600 },
  { id: 'card', label: 'A credit card', mm: 85.6 },
]

/** What a room measure found. */
export interface RoomReading {
  lengthMm: number
  widthMm: number
  heightMm: number
  openings: { name: string; widthMm: number; heightMm: number }[]
  confidence: Confidence
  notes: string
}

/** What a tile identifier found. */
export interface TileReading {
  lengthMm: number
  widthMm: number
  thicknessMm: number
  material: string
  finish: string
  isNominal: boolean
  confidence: Confidence
  notes: string
}

/** One design the studio proposed. */
export interface DesignProposal {
  name: string
  /** The catalogue id of the tile, so the app can lay it. */
  tileId: string
  patternId: string
  groutColor: string
  groutWidthMm: number
  trim: string
  palette: string[]
  whyItWorks: string
}

/** The studio's answer. */
export interface DesignAnswer {
  proposals: DesignProposal[]
  notes: string
}

/** One turn of the conversation. */
export interface AdvisorMessage {
  role: 'user' | 'assistant'
  text: string
}

/** The estimate the user has on screen when they ask. */
export interface AdvisorContext {
  areas: string
  tiles: string
  pattern: string
  tilesNeeded: number
  boxes: number
  wastePct: number
  costLow: number
  costHigh: number
  units: string
}

/** The advisor's answer. */
export interface AdvisorAnswer {
  answer: string
  recommendedTileId: string
  recommendedPatternId: string
  recommendedGroutWidthMm: number
  warnings: string[]
  questionsToAsk: string[]
  confidence: Confidence
}

/** The picture the model drew. */
export interface RenderResult {
  dataUrl: string
  mimeType: string
}

/** Something that can measure a room. */
export interface RoomMeasurer {
  measure(input: {
    imageBase64: string
    referenceMm: number
    reference: string
  }): Promise<RoomReading>
}

/** Something that can identify a tile. */
export interface TileIdentifier {
  identify(input: {
    imageBase64: string
    referenceMm: number
    reference: string
    nominalInches?: string
  }): Promise<TileReading>
}

/** Something that can propose designs. */
export interface Designer {
  design(input: {
    imageBase64?: string
    brief: string
    roomLengthMm: number
    roomWidthMm: number
    catalogue: { id: string; name: string; size: string; design: string }[]
  }): Promise<DesignAnswer>
}

/** Something that can draw a room. */
export interface Renderer {
  render(input: {
    roomImageBase64: string
    floorImageBase64?: string
    tileDescription: string
    pattern: string
    groutColor: string
    groutWidthMm: number
  }): Promise<RenderResult | null>
}

/** Something that can think a room through. */
export interface Advisor {
  ask(input: {
    question: string
    history: AdvisorMessage[]
    context: AdvisorContext
  }): Promise<AdvisorAnswer>
}

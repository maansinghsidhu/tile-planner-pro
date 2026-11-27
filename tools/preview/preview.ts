/**
 * The render preview.
 *
 * It renders every design, every pattern and the room, so the pictures can
 * be looked at. A procedural texture can look right in the code and be
 * terrible on the screen, and no assertion catches that.
 *
 * Run it with the dev server up:
 *
 *   npm run dev
 *   node tools/preview/shoot.mjs
 */
import { calculate } from '@/engine'
import { tileFromPreset, TILE_PRESETS } from '@/engine/tiles'
import {
  buildScene,
  designTexture,
  drawPlan,
  drawRoom,
  DESIGN_IDS,
  renderSurfaceToCanvas,
  type SceneRoom,
  type SceneSurface,
} from '@/render'
import { buildLayoutSheet } from '@/render/pdf'

const out = document.getElementById('out') as HTMLDivElement

function section(title: string): HTMLDivElement {
  const heading = document.createElement('h2')
  heading.textContent = title
  out.appendChild(heading)
  const grid = document.createElement('div')
  grid.className = 'grid'
  out.appendChild(grid)
  return grid
}

function cell(
  grid: HTMLDivElement,
  canvas: HTMLCanvasElement,
  label: string,
): void {
  const holder = document.createElement('div')
  holder.className = 'cell'
  holder.appendChild(canvas)
  const caption = document.createElement('p')
  caption.textContent = label
  holder.appendChild(caption)
  grid.appendChild(holder)
}

// ---------------------------------------------------------------- the designs

{
  const grid = section('the designs')
  for (const design of DESIGN_IDS) {
    const texture = designTexture(design, {
      tileWidthMm: 300,
      tileHeightMm: 300,
      finish: 'matte',
      groutColor: '#cfc8ba',
    })
    if (!texture) continue
    const canvas = document.createElement('canvas')
    canvas.width = texture.width
    canvas.height = texture.height
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.drawImage(texture.canvas, 0, 0)
    cell(grid, canvas, design)
  }
}

// ---------------------------------------------------------------- the patterns

const tile = tileFromPreset(TILE_PRESETS.find((p) => p.id === 'rect-12x24')!)

function surfaceFor(
  patternId: string,
  lengthMm: number,
  widthMm: number,
  designId: string,
): SceneSurface {
  const area = {
    id: `a-${patternId}`,
    name: `${patternId} pattern`,
    kind: 'floor' as const,
    lengthMm,
    widthMm,
    tileId: tile.id,
    patternId: patternId as never,
    origin: 'corner' as const,
    phaseMm: 0,
    wastePct: 10,
    cutouts: [],
    enabled: true,
  }
  const withDesign = { ...tile, designId }
  const result = calculate({ areas: [area], tiles: [withDesign], materials: {
    trowel: '1/2x1/2' as const,
    underlayment: 'cement-board' as const,
    waterproof: false,
    edgeTrim: false,
  } }).areas[0]
  return buildScene(result, withDesign, { kind: 'floor' })
}

{
  const grid = section('the patterns, 12 by 24 in a 2.4 by 1.8 metre room')
  const patterns = ['stack', 'offset-50', 'offset-33', 'offset-25', 'herringbone', 'diagonal']
  for (const pattern of patterns) {
    const surface = surfaceFor(pattern, 2400, 1800, 'marble')
    const canvas = document.createElement('canvas')
    canvas.width = 420
    canvas.height = 340
    const ctx = canvas.getContext('2d')
    if (ctx) drawPlan(ctx, surface, canvas.width, canvas.height)
    cell(grid, canvas, pattern)
  }
}

// ---------------------------------------------------------------- the room

{
  const heading = document.createElement('h2')
  heading.textContent = 'the room'
  out.appendChild(heading)
  const holder = document.createElement('div')
  holder.className = 'wide'
  out.appendChild(holder)

  const floor = surfaceFor('herringbone', 3000, 2400, 'marble')
  const wallTile = { ...tile, designId: 'subway' }
  const wallArea = {
    id: 'w1',
    name: 'North wall',
    kind: 'wall' as const,
    lengthMm: 3000,
    widthMm: 2400,
    heightMm: 2400,
    side: 'north' as const,
    tileId: wallTile.id,
    patternId: 'stack' as const,
    origin: 'corner' as const,
    phaseMm: 0,
    wastePct: 10,
    cutouts: [],
    enabled: true,
  }
  const wallResult = calculate({
    areas: [wallArea],
    tiles: [wallTile],
    materials: {
      trowel: '1/2x1/2' as const,
      underlayment: 'cement-board' as const,
      waterproof: false,
      edgeTrim: false,
    },
  }).areas[0]
  const wall = buildScene(wallResult, wallTile, { kind: 'wall', side: 'north' })

  const room: SceneRoom = {
    id: 'room-1',
    name: 'Bathroom',
    lengthMm: 3000,
    widthMm: 2400,
    heightMm: 2400,
    floor,
    walls: [wall],
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1000
  canvas.height = 640
  const ctx = canvas.getContext('2d')
  if (ctx) drawRoom(ctx, room, canvas.width, canvas.height)
  holder.appendChild(canvas)
}


// ---------------------------------------------------------------- the sheet

{
  const heading = document.createElement('h2')
  heading.textContent = 'the layout sheet'
  out.appendChild(heading)
  const holder = document.createElement('div')
  holder.className = 'wide'
  out.appendChild(holder)

  const wallTile2 = { ...tile, designId: 'subway' }
  const wallArea2 = {
    id: 'w1',
    name: 'North wall',
    kind: 'wall' as const,
    lengthMm: 3000,
    widthMm: 2400,
    heightMm: 2400,
    side: 'north' as const,
    tileId: wallTile2.id,
    patternId: 'stack' as const,
    origin: 'corner' as const,
    phaseMm: 0,
    wastePct: 10,
    cutouts: [],
    enabled: true,
  }
  const wallResult2 = calculate({
    areas: [wallArea2],
    tiles: [wallTile2],
    materials: {
      trowel: '1/2x1/2' as const,
      underlayment: 'cement-board' as const,
      waterproof: false,
      edgeTrim: false,
    },
  }).areas[0]
  const wall2 = buildScene(wallResult2, wallTile2, { kind: 'wall', side: 'north' })

  const sheetRoom: SceneRoom = {
    id: 'room-1',
    name: 'Bathroom',
    lengthMm: 3000,
    widthMm: 2400,
    heightMm: 2400,
    floor: surfaceFor('herringbone', 3000, 2400, 'marble'),
    walls: [wall2],
  }

  const sheet = buildLayoutSheet(sheetRoom, { projectName: 'Bathroom, 12 by 24 marble' })
  const url = sheet.output('bloburl')
  const frame = document.createElement('iframe')
  frame.src = url + '#zoom=100&toolbar=0&navpanes=0'
  frame.style.width = '830px'
  frame.style.height = '1060px'
  frame.style.border = '1px solid #2a303b'
  frame.setAttribute('data-testid', 'layout-sheet')
  holder.appendChild(frame)
}
document.body.dataset.ready = 'true'
void renderSurfaceToCanvas
import { jsPDF } from 'jspdf'
import { formatArea, formatLength, type UnitSystem } from '@/engine'
import { clipPolygon, rectCorners } from '@/engine/layout'
import { patternName } from './canvas'
import { tileCorners } from './geometry'
import type { SceneRoom, SceneSurface } from './scene'

/**
 * The layout sheet.
 *
 * This is the piece of paper a tiler takes on site: the floor plan, the
 * walls unrolled, the dimensions, and the cut list. It is drawn in vectors,
 * so it prints at any size without going soft.
 */

const INK: [number, number, number] = [29, 34, 43]
const MUTED: [number, number, number] = [107, 114, 128]
const ACCENT: [number, number, number] = [227, 155, 61]
const LINE: [number, number, number] = [222, 226, 232]

export interface SheetMeta {
  projectName: string
  date?: Date
  units?: UnitSystem
}

/** How big the plan is drawn on the sheet, in points. */
const PLAN_WIDTH = 300
const PLAN_HEIGHT = 230

export function buildLayoutSheet(room: SceneRoom, meta: SheetMeta): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const units = meta.units ?? 'metric'
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 42

  // ---- the header ----
  doc.setFillColor(...ACCENT)
  doc.rect(0, 0, pageW, 5, 'F')

  doc.setTextColor(...INK)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('Tile Planner Pro', margin, 48)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  doc.text('Layout sheet', margin, 63)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(...INK)
  doc.text(meta.projectName || room.name, pageW - margin, 48, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  const dateText = (meta.date ?? new Date()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
  doc.text(dateText, pageW - margin, 63, { align: 'right' })

  doc.setDrawColor(...LINE)
  doc.setLineWidth(0.6)
  doc.line(margin, 76, pageW - margin, 76)

  // ---- the floor plan ----
  let y = 96
  if (room.floor) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...INK)
    doc.text('Floor', margin, y)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...MUTED)
    doc.text(
      `${formatLength(room.lengthMm, units)} by ${formatLength(room.widthMm, units)}  ·  ${formatArea(
        (room.lengthMm * room.widthMm) / 1e6,
        units,
      )}  ·  ${patternName(room.floor.patternId)}`,
      margin,
      y + 13,
    )

    drawPlan(doc, room.floor, margin, y + 22, PLAN_WIDTH, PLAN_HEIGHT, units)

    y += PLAN_HEIGHT + 60
  }

  // ---- the walls, unrolled ----
  if (room.walls.length > 0) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...INK)
    doc.text('Walls', margin, y)
    y += 18

    for (const wall of room.walls) {
      const side = wall.placement.kind === 'wall' ? wall.placement.side : 'wall'
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.setTextColor(...INK)
      doc.text(sideName(side), margin, y)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(...MUTED)
      doc.text(
        `${formatLength(wall.widthMm, units)} by ${formatLength(wall.heightMm, units)}  ·  ${formatArea(
          (wall.widthMm * wall.heightMm) / 1e6,
          units,
        )}  ·  ${patternName(wall.patternId)}`,
        margin + 54,
        y,
      )
      y += 12

      drawPlan(doc, wall, margin, y, PLAN_WIDTH, 90, units, { legend: false })
      y += 90 + 16
    }
  }

  // ---- the cut list ----
  const surfaces = [...(room.floor ? [room.floor] : []), ...room.walls]
  const cuts = surfaces.flatMap((s) =>
    s.cuts.map((c) => ({ surface: s, cut: c })),
  )

  if (cuts.length > 0) {
    if (y > pageH - 150) {
      doc.addPage()
      y = 70
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...INK)
    doc.text('Cuts', margin, y)
    y += 16

    let current = ''
    for (const { surface, cut } of cuts) {
      if (y > pageH - 90) {
        doc.addPage()
        y = 70
        current = ''
      }

      if (surface.areaName !== current) {
        current = surface.areaName
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(9)
        doc.setTextColor(...INK)
        doc.text(current, margin, y)
        y += 12

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8.5)
        doc.setTextColor(...MUTED)
        doc.text('size (mm)', margin + 6, y)
        doc.text('how many', margin + 190, y)
        y += 11
      }

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(...MUTED)
      doc.text(`${Math.round(cut.widthMm)} x ${Math.round(cut.heightMm)}`, margin + 6, y)
      doc.text(String(cut.count), margin + 190, y)
      y += 11
    }
    y += 6
  }

  // ---- the note at the foot ----
  if (y + 40 < pageH) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    doc.text(
      'Every count on this sheet comes from the layout, not from dividing the area up.',
      margin,
      pageH - 34,
    )
    doc.text(
      'Measure the room again before you order. Tile is sold in boxes and the boxes do not divide.',
      margin,
      pageH - 22,
    )
  }

  return doc
}

/**
 * Draw a surface in vectors.
 *
 * The tiles are drawn as plain rectangles, because a sheet of paper does not
 * need the picture of the tile. The cut tiles are shaded, so they can be
 * found.
 */
function drawPlan(
  doc: jsPDF,
  surface: SceneSurface,
  x: number,
  y: number,
  width: number,
  height: number,
  units: UnitSystem,
  opts: { legend?: boolean } = {},
): void {
  const margin = 20
  const legendSpace = opts.legend === false ? 0 : 30
  const scale = Math.min(
    (width - margin * 2) / Math.max(1, surface.widthMm),
    (height - margin * 2 - legendSpace) / Math.max(1, surface.heightMm),
  )
  const offsetX = x + margin + (width - margin * 2 - surface.widthMm * scale) / 2
  const offsetY = y + margin

  // The grout, as a fill behind the tiles.
  doc.setFillColor(207, 200, 186)
  doc.rect(offsetX, offsetY, surface.widthMm * scale, surface.heightMm * scale, 'F')

  doc.setLineWidth(0.25)
  for (const tile of surface.tiles) {
    const cut = tile.cut
    doc.setFillColor(cut ? 240 : 250, cut ? 226 : 250, cut ? 198 : 248)

    if (tile.rotationDeg) {
      // A tile on its corner is cut by the walls, so the piece that is left is
      // a polygon rather than a rectangle.
      const corners = tileCorners(
        tile.xMm,
        tile.yMm,
        tile.widthMm,
        tile.heightMm,
        tile.rotationDeg,
      ).map((p: { x: number; y: number }) => ({
        x: offsetX + p.x * scale,
        y: offsetY + p.y * scale,
      }))
      const room = rectCorners({
        xMm: offsetX,
        yMm: offsetY,
        widthMm: surface.widthMm * scale,
        heightMm: surface.heightMm * scale,
      })
      const piece = clipPolygon(corners, room)
      if (piece.length >= 3) {
        const path: { op: string; c: number[] }[] = piece.map(
          (p: { x: number; y: number }, index: number) =>
            index === 0 ? { op: 'm', c: [p.x, p.y] } : { op: 'l', c: [p.x, p.y] },
        )
        path.push({ op: 'h', c: [0, 0] })
        doc.path(path, 'F')
        doc.setDrawColor(214, 210, 200)
        doc.setLineWidth(0.2)
        doc.path(path, 'S')
      }
      continue
    }

    const tx = offsetX + tile.xMm * scale
    const ty = offsetY + tile.yMm * scale
    doc.rect(tx, ty, tile.keptWidthMm * scale, tile.keptHeightMm * scale, 'F')
    // The joint between the tiles. At this size the gap itself is too
    // narrow to see, so the edge of the piece that is kept is drawn
    // instead, which is the edge of the joint.
    doc.setDrawColor(214, 210, 200)
    doc.setLineWidth(0.2)
    doc.rect(tx, ty, tile.keptWidthMm * scale, tile.keptHeightMm * scale)
  }

  // The edge of the room.
  doc.setDrawColor(...INK)
  doc.setLineWidth(0.7)
  doc.rect(offsetX, offsetY, surface.widthMm * scale, surface.heightMm * scale)

  // The dimensions.
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(...MUTED)
  doc.text(
    formatLength(surface.widthMm, units),
    offsetX + (surface.widthMm * scale) / 2,
    offsetY + surface.heightMm * scale + 12,
    { align: 'center' },
  )
  doc.text(
    formatLength(surface.heightMm, units),
    offsetX - 6,
    offsetY + (surface.heightMm * scale) / 2,
    { align: 'right' },
  )

  if (opts.legend !== false) {
    const legendY = offsetY + surface.heightMm * scale + 22
    doc.setFillColor(207, 200, 186)
    doc.rect(offsetX, legendY, 9, 7, 'F')
    doc.setDrawColor(...LINE)
    doc.setLineWidth(0.4)
    doc.rect(offsetX, legendY, 9, 7)
    doc.setFontSize(7.5)
    doc.setTextColor(...MUTED)
    doc.text('whole tile', offsetX + 13, legendY + 6)

    doc.setFillColor(240, 226, 198)
    doc.rect(offsetX + 62, legendY, 9, 7, 'F')
    doc.setDrawColor(...LINE)
    doc.rect(offsetX + 62, legendY, 9, 7)
    doc.text('cut tile', offsetX + 75, legendY + 6)
  }
}

/** The name of a side of the room. */
function sideName(side: string): string {
  switch (side) {
    case 'north':
      return 'North wall'
    case 'east':
      return 'East wall'
    case 'south':
      return 'South wall'
    case 'west':
      return 'West wall'
    default:
      return 'Wall'
  }
}

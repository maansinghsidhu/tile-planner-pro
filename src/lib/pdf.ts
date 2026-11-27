import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatArea, formatLength, formatMass, type ProjectResult } from '@/engine'
import { PRICE_BOOK } from '@/data/prices'
import { summariseCuts } from '@/render/scene'
import { shoppingLines } from './csv'

/**
 * The whole job as a document.
 *
 * Every surface, the materials with their prices and where the prices came
 * from, the cut list, and what it adds up to. It is the sheet a customer
 * gets, and the one a tiler keeps.
 */

const INK: [number, number, number] = [29, 34, 43]
const MUTED: [number, number, number] = [107, 114, 128]
const CLAY: [number, number, number] = [176, 81, 48]
const LINE: [number, number, number] = [222, 226, 232]

export interface DocumentMeta {
  projectName: string
  date?: Date
  units?: 'imperial' | 'metric'
}

/** Build the document for a job. */
export function buildJobDocument(result: ProjectResult, meta: DocumentMeta): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const units = meta.units ?? 'metric'
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 46

  // ---- the header ----
  doc.setFillColor(...CLAY)
  doc.rect(0, 0, pageW, 5, 'F')

  doc.setTextColor(...INK)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(19)
  doc.text('Tile Planner Pro', margin, 48)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  doc.text('Material take-off', margin, 63)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(...INK)
  doc.text(meta.projectName || 'Tile job', pageW - margin, 48, { align: 'right' })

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

  // ---- the summary ----
  let y = 96
  const totals = result.totals
  const label = (text: string, value: string, x: number) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(...MUTED)
    doc.text(text.toUpperCase(), x, y)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(...INK)
    doc.text(value, x, y + 15)
  }

  label('Area', formatArea(totals.areaSqm, units), margin)
  label('Tiles', String(totals.tiles), margin + 120)
  label('Boxes', String(totals.boxes), margin + 240)
  label(
    'Tile cost',
    totals.tileCostLow !== null
      ? `$${Math.round(totals.tileCostLow)} to $${Math.round(totals.tileCostHigh ?? 0)}`
      : 'not priced',
    margin + 360,
  )
  y += 40

  // ---- the surfaces ----
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...INK)
  doc.text('Surfaces', margin, y)
  y += 12

  autoTable(doc, {
    startY: y,
    head: [['Surface', 'Size', 'Tiles', 'Boxes', 'Cut', 'Waste']],
    body: result.areas.map((a) => [
      a.areaName,
      `${formatLength(a.lengthMm, units)} by ${formatLength(a.widthMm, units)}`,
      String(a.tilesToBuy),
      String(a.boxes),
      String(a.cutTiles),
      `${a.totalWastePct.toFixed(1)}%`,
    ]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5, textColor: INK, lineColor: LINE, lineWidth: 0.5 },
    headStyles: { fillColor: [241, 243, 246], textColor: INK, fontStyle: 'bold', fontSize: 8 },
    margin: { left: margin, right: margin },
  })

  y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60
  y += 20

  // ---- the materials ----
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...INK)
  doc.text('Materials', margin, y)
  y += 12

  const lines = shoppingLines(result)
  autoTable(doc, {
    startY: y,
    head: [['Material', 'How many', 'Price', 'Source']],
    body: lines.map((line) => {
      const price = PRICE_BOOK.find((p) => p.id === line.priceId)
      return [
        line.label,
        `${line.qty} ${line.unit}${line.note ? ` (${line.note})` : ''}`,
        price ? `$${price.low.toFixed(2)} to $${price.high.toFixed(2)} ${price.unit}` : '',
        price ? (price.estimated ? 'no published source' : `${price.source}, ${price.date}`) : '',
      ]
    }),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5, textColor: INK, lineColor: LINE, lineWidth: 0.5 },
    headStyles: { fillColor: [241, 243, 246], textColor: INK, fontStyle: 'bold', fontSize: 8 },
    columnStyles: { 2: { halign: 'right' } },
    margin: { left: margin, right: margin },
  })

  y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60
  y += 20

  // ---- the cut list ----
  const cutRows = result.areas.flatMap((a) =>
    summariseCuts(a.cuts).map((c) => [
      a.areaName,
      `${Math.round(c.widthMm)} x ${Math.round(c.heightMm)}`,
      String(c.count),
    ]),
  )

  if (cutRows.length > 0) {
    if (y > pageH - 180) {
      doc.addPage()
      y = 70
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...INK)
    doc.text('Cuts', margin, y)
    y += 12

    autoTable(doc, {
      startY: y,
      head: [['Surface', 'Size (mm)', 'How many']],
      body: cutRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 4, textColor: INK, lineColor: LINE, lineWidth: 0.5 },
    headStyles: { fillColor: [241, 243, 246], textColor: INK, fontStyle: 'bold', fontSize: 8 },
    margin: { left: margin, right: margin },
  })

    y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60
    y += 16
  }

  // ---- the totals and the note ----
  if (totals.tileCostLow !== null) {
    doc.setDrawColor(...LINE)
    doc.setLineWidth(0.6)
    doc.line(margin, y, pageW - margin, y)
    y += 16
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(...CLAY)
    doc.text(
      `Tile: $${Math.round(totals.tileCostLow)} to $${Math.round(totals.tileCostHigh ?? 0)}`,
      margin,
      y,
    )
    y += 14
  }

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text(
    'Every count on this sheet comes from the layout, not from dividing the area up.',
    margin,
    y,
  )
  y += 11
  doc.text(
    `Grout ${formatMass(totals.groutKg, units)} and ${totals.mortarBags} bags of mortar are for the whole job.`,
    margin,
    y,
  )
  y += 11
  doc.text(
    'Prices are a budgeting guide, not a quote. Check your supplier for current prices.',
    margin,
    y,
  )

  return doc
}

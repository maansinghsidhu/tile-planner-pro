import type { ProjectResult } from '@/engine'
import { PRICE_BOOK } from '@/data/prices'

/**
 * The materials as a shopping list.
 *
 * A tiler takes this to the yard, so it is a plain list: what it is, how
 * many, and what it costs.
 */

function cell(value: string | number): string {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** One line of the list. */
export interface ShoppingLine {
  label: string
  qty: number
  unit: string
  priceId: string
  note?: string
}

/**
 * The lines the whole job needs.
 *
 * The tile is one line for the job, because that is how it is bought.
 */
export function shoppingLines(result: ProjectResult): ShoppingLine[] {
  const totals = result.totals
  const lines: ShoppingLine[] = []

  lines.push({
    label: 'Tile',
    qty: totals.tiles,
    unit: 'tiles',
    priceId: result.areas[0]?.tileId ? 'tile.porcelain' : 'tile.porcelain',
    note: `${totals.boxes} boxes`,
  })

  if (totals.mortarBags > 0) {
    lines.push({
      label: 'Thinset mortar, 50 lb bag',
      qty: totals.mortarBags,
      unit: 'bags',
      priceId: 'thinset.standard',
    })
  }
  if (totals.groutBags > 0) {
    lines.push({
      label: 'Cement grout, 25 lb bag',
      qty: totals.groutBags,
      unit: 'bags',
      priceId: 'grout.cement',
    })
  }
  if (totals.underlaymentSheets > 0) {
    lines.push({
      label: 'Cement backer board',
      qty: totals.underlaymentSheets,
      unit: 'sheets',
      priceId: 'underlayment.cementboard',
    })
  }
  if (totals.waterproofKits > 0) {
    lines.push({
      label: 'Waterproofing membrane',
      qty: totals.waterproofKits,
      unit: 'kits',
      priceId: 'waterproofing.membrane',
    })
  }
  if (totals.trimPieces > 0) {
    lines.push({
      label: 'Bullnose or trim',
      qty: totals.trimPieces,
      unit: 'pieces',
      priceId: 'trim.bullnose',
    })
  }
  if (totals.levellingBags > 0) {
    lines.push({
      label: 'Levelling compound, 25 kg bag',
      qty: totals.levellingBags,
      unit: 'bags',
      priceId: 'underlayment.levelling',
    })
  }

  return lines
}

/** The material lines as CSV. */
export function materialsCsv(result: ProjectResult): string {
  const lines = ['Material,Quantity,Unit,Price low,Price high,Note']
  for (const line of shoppingLines(result)) {
    const price = PRICE_BOOK.find((p) => p.id === line.priceId)
    lines.push(
      [
        cell(line.label),
        cell(line.qty),
        cell(line.unit),
        cell(price ? price.low.toFixed(2) : ''),
        cell(price ? price.high.toFixed(2) : ''),
        cell(line.note ?? ''),
      ].join(','),
    )
  }
  return lines.join('\n')
}

/** The cost summary as CSV, under the materials. */
export function summaryCsv(result: ProjectResult): string {
  const lines = ['', 'Tile cost low,Tile cost high']
  lines.push(
    [
      cell(result.totals.tileCostLow !== null ? result.totals.tileCostLow.toFixed(2) : ''),
      cell(result.totals.tileCostHigh !== null ? result.totals.tileCostHigh.toFixed(2) : ''),
    ].join(','),
  )
  return lines.join('\n')
}

/** The whole list, ready to save. */
export function shoppingListCsv(result: ProjectResult): string {
  return materialsCsv(result) + summaryCsv(result) + '\n'
}

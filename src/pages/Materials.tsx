import {
  formatArea,
  formatLength,
  formatMass,
  type AreaResult,
  type TrowelSize,
  type Underlayment,
} from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { priceFor, priceIdForMaterial } from '@/data/prices'
import { downloadBlob, downloadText, fileNameFor } from '@/lib/download'
import { PriceBookCard } from '@/components/PriceBookCard'
import { Card, Callout, SelectField, StatTile, Toggle } from '@/components/ui'

const TROWEL_OPTIONS: { value: TrowelSize; label: string }[] = [
  { value: '1/4x1/4', label: '1/4" x 1/4" notch (small tile)' },
  { value: '1/4x3/8', label: '1/4" x 3/8" notch (medium tile)' },
  { value: '1/2x1/2', label: '1/2" x 1/2" notch (large format)' },
  { value: '3/4x9/16', label: '3/4" x 9/16" U-notch (extra deep)' },
]

const UNDERLAYMENT_OPTIONS: { value: Underlayment; label: string }[] = [
  { value: 'none', label: 'None (straight onto concrete)' },
  { value: 'cement-board', label: 'Cement backer board' },
  { value: 'levelling', label: 'Self-levelling compound' },
  { value: 'membrane', label: 'Uncoupling membrane' },
  { value: 'plywood', label: 'Plywood subfloor' },
]

/**
 * The numbers, and the materials.
 *
 * The headline is the tile count, because that is what the job turns on. The
 * panel under it says where that number came from, which is the difference
 * between this app and every other one.
 */
export function MaterialsPage({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { project, result, setMaterials } = useProject()
  const totals = result.totals
  const units = project.units

  const tiles = result.areas.reduce((s, a) => s + a.tilesToBuy, 0)
  const boxes = result.areas.reduce((s, a) => s + a.boxes, 0)
  const naive = result.areas.reduce((s, a) => s + a.naiveTiles, 0)
  const cutTiles = result.areas.reduce((s, a) => s + a.cutTiles, 0)
  const layoutWaste = result.areas.reduce((s, a) => s + a.layoutWastePct, 0)
  // The allowance is on the area, not on the result, so it is read from the
  // project's own areas.
  const allowance = project.areas[0]?.wastePct ?? 0

  // The price to use for a square foot of the tile, which is decided by the
  // tile's material and its size.
  const firstTile = project.tiles.find((t) => t.id === result.areas[0]?.tileId)
  const tilePriceId = priceIdForMaterial(
    firstTile?.material ?? 'porcelain',
    firstTile?.lengthMm ?? 304.8,
  )

  /**
   * The document and the shopping list.
   *
   * The PDF library is a third of the app's code and most visits never make
   * a document, so it is fetched when it is needed.
   */
  const saveDocument = async () => {
    const { buildJobDocument } = await import('@/lib/pdf')
    const doc = buildJobDocument(result, {
      projectName: project.areas[0]?.name ?? 'Tile job',
      units: project.units,
    })
    downloadBlob(doc.output('blob'), fileNameFor(project.areas[0]?.name ?? 'tile job', 'pdf'))
  }

  const saveList = async () => {
    const { shoppingListCsv } = await import('@/lib/csv')
    downloadText(
      shoppingListCsv(result),
      fileNameFor(project.areas[0]?.name ?? 'shopping list', 'csv'),
      'text/csv',
    )
  }

  const cost =
    totals.tileCostLow !== null
      ? `$${Math.round(totals.tileCostLow).toLocaleString('en-US')} to $${Math.round(
          totals.tileCostHigh ?? 0,
        ).toLocaleString('en-US')}`
      : 'not priced'

  return (
    <div className="space-y-3">
      <Card>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile
            label="Tiles"
            value={String(tiles)}
            sub={`${cutTiles} of them cut`}
            accent
            testId="stat-tiles"
          />
          <StatTile label="Boxes" value={String(boxes)} sub="buy the boxes" testId="stat-boxes" />
          <StatTile
            label="Area"
            value={formatArea(totals.areaSqm, units)}
            sub={`${result.areas.length} surface${result.areas.length === 1 ? '' : 's'}`}
            testId="stat-area"
          />
          <StatTile label="Tile" value={cost} sub="at the guide's prices" />
        </div>
      </Card>

      {/* The panel the whole app rests on. */}
      {result.areas.length > 0 && (
        <Card title="Where these numbers came from">
          <div className="space-y-3 text-sm">
            <div className="flex items-baseline justify-between gap-3 border-b border-ink-800 pb-2">
              <span className="text-ink-400">A plain division of the area says</span>
              <span className="font-semibold text-ink-100 tnum">{naive} tiles</span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-ink-800 pb-2">
              <span className="text-ink-400">Laying them out says</span>
              <span className="font-semibold text-clay-400 tnum">{tiles} tiles</span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-ink-800 pb-2">
              <span className="text-ink-400">Of which the walls cut</span>
              <span className="font-semibold text-ink-100 tnum">{cutTiles} tiles</span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-ink-800 pb-2">
              <span className="text-ink-400">What the layout throws away</span>
              <span className="font-semibold text-ink-100 tnum">
                {layoutWaste.toFixed(1)}%
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-ink-400">The allowance you asked for</span>
              <span className="font-semibold text-ink-100 tnum">{allowance}%</span>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-400">
            The first number is not wrong. It is just the answer to a different question, and it
            will leave you short. The second one knows which tiles the walls cut and which of
            those pieces can be used somewhere else.
          </p>
        </Card>
      )}

      {result.areas.map((area) => (
        <AreaBreakdown key={area.areaId} area={area} units={units} />
      ))}

      <Card title="How it is laid">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              id="materials-trowel"
              label="Notched trowel"
              value={project.materials.trowel}
              onChange={(trowel) => setMaterials({ trowel })}
              options={TROWEL_OPTIONS}
              hint="Sets how much thinset mortar each bag covers."
            />
            <SelectField
              id="materials-underlayment"
              label="Underlayment"
              value={project.materials.underlayment}
              onChange={(underlayment) => setMaterials({ underlayment })}
              options={UNDERLAYMENT_OPTIONS}
              hint="What goes under floor and shower tiles."
            />
          </div>
          <Toggle
            label="Waterproofing membrane"
            checked={project.materials.waterproof}
            onChange={(waterproof) => setMaterials({ waterproof })}
            hint="For showers and wet rooms. Counts membrane and kits across wet floors."
          />
          <Toggle
            label="Edge trim or bullnose"
            checked={project.materials.edgeTrim}
            onChange={(edgeTrim) => setMaterials({ edgeTrim })}
            hint="Counts trim pieces along the exposed edges of every tiled surface."
          />
        </div>
      </Card>

      <Card title="What the whole job needs">
        <div className="space-y-2 text-sm">
          <MaterialLine
            label="Tile"
            priceId={tilePriceId}
            qtyText={`${tiles} tiles in ${boxes} boxes`}
            priceText={
              totals.tileCostLow !== null
                ? `$${Math.round(totals.tileCostLow)} to $${Math.round(
                    totals.tileCostHigh ?? 0,
                  )} at the guide's prices`
                : undefined
            }
          />
          <MaterialLine
            label="Thinset"
            priceId="thinset.standard"
            qtyText={`${totals.mortarBags} bags of 50 lb`}
          />
          <MaterialLine
            label="Grout"
            priceId="grout.cement"
            qtyText={`${totals.groutBags} bags of 25 lb, ${formatMass(totals.groutKg, units)}`}
          />
          {totals.underlaymentSheets > 0 && (
            <MaterialLine
              label="Underlayment"
              priceId={
                project.materials.underlayment === 'cement-board'
                  ? 'underlayment.cementboard'
                  : undefined
              }
              qtyText={`${totals.underlaymentSheets} sheets, ${formatArea(
                totals.underlaymentSqm,
                units,
              )}`}
            />
          )}
          {project.materials.underlayment === 'membrane' && totals.underlaymentSqm > 0 && (
            <MaterialLine
              label="Underlayment"
              qtyText={`${formatArea(totals.underlaymentSqm, units)} of uncoupling membrane`}
            />
          )}
          {totals.levellingBags > 0 && (
            <MaterialLine
              label="Levelling compound"
              priceId="underlayment.levelling"
              qtyText={`${totals.levellingBags} bags of 25 kg`}
            />
          )}
          {totals.waterproofSqm > 0 && (
            <MaterialLine
              label="Waterproofing"
              priceId="waterproofing.membrane"
              qtyText={`${totals.waterproofKits} kit${totals.waterproofKits === 1 ? '' : 's'}, ${formatArea(
                totals.waterproofSqm,
                units,
              )} of membrane`}
            />
          )}
          {project.materials.edgeTrim && totals.trimPieces > 0 && (
            <MaterialLine
              label="Trim"
              priceId="trim.bullnose"
              qtyText={`${totals.trimPieces} pieces, ${totals.perimeterM.toFixed(1)} m of edge`}
            />
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-400">
          A budgeting guide, not a quote. Every price carries its source and the date it was
          read, and the ones with no published source are marked as an estimate.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void saveDocument()}
            data-testid="save-document"
          >
            The document
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void saveList()}
            data-testid="save-list"
          >
            The shopping list
          </button>
        </div>
        <button
          type="button"
          className="btn btn-ghost mt-2 w-full"
          onClick={() => onNavigate('whatif')}
        >
          What if I changed the pattern?
        </button>
      </Card>

      {result.warnings.length > 0 && (
        <Card title="Check this">
          <div className="space-y-2">
            {result.warnings.map((w, i) => (
              <Callout key={i} tone={w.level === 'error' ? 'error' : w.level === 'warn' ? 'warn' : 'info'}>
                {w.message}
              </Callout>
            ))}
          </div>
        </Card>
      )}

      <PriceBookCard />
    </div>
  )
}

/** What one area needs, on its own. */
function AreaBreakdown({ area, units }: { area: AreaResult; units: 'imperial' | 'metric' }) {
  return (
    <Card title={area.areaName}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile
          label="Tiles"
          value={String(area.tilesToBuy)}
          sub={`${area.fullTiles} whole`}
          testId={`area-tiles-${area.areaId}`}
        />
        <StatTile label="Boxes" value={String(area.boxes)} sub={`${area.tilesPerBox} to a box`} />
        <StatTile
          label="Area"
          value={formatArea(area.netAreaSqm, units)}
          sub={formatLength(area.lengthMm, units)}
        />
        <StatTile label="Waste" value={`${area.totalWastePct.toFixed(1)}%`} sub="of the tile" />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-400">
        The layout needs {area.tilesFromLayout} tiles and throws away{' '}
        {area.discardedAreaSqm.toFixed(3)} m² of them.{' '}
        {area.offcutsReused > 0 &&
          `${area.offcutsReused} of the offcuts are big enough to lay another cut, which is ${
            area.offcutsReused
          } tiles saved.`}{' '}
        The grout for this surface is {formatMass(area.groutKg, units)}.
      </p>
    </Card>
  )
}

/** One material line, with its price and where the price came from. */
function MaterialLine({
  label,
  priceId,
  qtyText,
  priceText,
}: {
  label: string
  priceId?: string
  qtyText: string
  /** The price to show instead of the price book's entry for this line. */
  priceText?: string
}) {
  const price = priceId ? priceFor(priceId) : undefined
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-ink-800/70 pb-2">
      <span className="text-ink-100">{label}</span>
      <span className="text-right">
        <span className="block font-semibold text-ink-100 tnum">{qtyText}</span>
        {priceText ? (
          <span className="block text-xs text-ink-400 tnum">{priceText}</span>
        ) : (
          price && (
            <span className="block text-xs text-ink-400 tnum">
              ${price.low.toFixed(2)} to ${price.high.toFixed(2)} {price.unit}
              {price.estimated ? ', no published source' : ''}
            </span>
          )
        )}
      </span>
    </div>
  )
}

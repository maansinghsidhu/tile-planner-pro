import { useRef, useState } from 'react'
import type { Area, TileSpec } from '@/engine'
import { DESIGN_IDS } from '@/render'
import { formatInches } from '@/engine'
import { preparePhoto } from '@/lib/photo'
import { DesignSwatch } from './DesignSwatch'
import { Card, Labeled, NumberField, SizeField } from './ui'

/**
 * Choosing the tile for an area.
 *
 * The tiles in the project are shown as pictures, and each one carries the
 * design it is drawn with and the joint it is laid in. A photo of the tile
 * the user actually bought can be used instead, which is the only way the
 * picture on the screen is the tile on the floor.
 */
export function TilePicker({
  area,
  tiles,
  units,
  onSelectTile,
  onChangeTile,
  onAddTile,
}: {
  area: Area
  tiles: TileSpec[]
  units: 'imperial' | 'metric'
  onSelectTile: (tileId: string) => void
  onChangeTile: (tileId: string, patch: Partial<TileSpec>) => void
  onAddTile: (tile: TileSpec) => void
}) {
  const [showCustom, setShowCustom] = useState(false)
  const [customLength, setCustomLength] = useState(304.8)
  const [customWidth, setCustomWidth] = useState(304.8)
  const fileRef = useRef<HTMLInputElement>(null)

  const tile = tiles.find((t) => t.id === area.tileId)

  const addCustom = () => {
    const newTile: TileSpec = {
      id: `tile-custom-${Date.now().toString(36)}`,
      name:
        units === 'metric'
          ? `${formatInches(customLength, units, { withUnit: false })} x ${formatInches(customWidth, units)}`
          : `${formatInches(customLength, units)} x ${formatInches(customWidth, units)}`,
      lengthMm: customLength,
      widthMm: customWidth,
      thicknessMm: 9.5,
      material: 'porcelain',
      finish: 'matte',
      tilesPerBox: 1,
      designId: 'plain',
      groutColor: '#cfc8ba',
      groutWidthMm: 3.175,
    }
    onAddTile(newTile)
    onSelectTile(newTile.id)
    setShowCustom(false)
  }

  const takePhoto = async (file: File) => {
    try {
      const photo = await preparePhoto(file)
      if (tile) onChangeTile(tile.id, { photoDataUrl: photo.dataUrl, designId: 'plain' })
    } catch {
      // A photo that cannot be read leaves the design as it was.
    }
  }

  return (
    <div className="space-y-3">
      <span className="label mb-0">Tile</span>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {tiles.map((t) => {
          const active = t.id === area.tileId
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTile(t.id)}
              aria-pressed={active}
              data-testid={`tile-${t.id}`}
              className={`rounded-xl border p-1.5 text-left transition-colors ${
                active
                  ? 'border-clay-500 bg-clay-500/12'
                  : 'border-ink-700 bg-ink-850 hover:border-ink-600'
              }`}
            >
              <DesignSwatch
                designId={t.photoDataUrl ? 'plain' : t.designId ?? 'plain'}
                size={52}
                tileWidthMm={t.lengthMm}
                tileHeightMm={t.widthMm}
                finish={t.finish}
                groutColor={t.groutColor}
                className="w-full"
              />
              <span
                className={`mt-1 block text-[11px] leading-tight ${
                  active ? 'text-clay-400' : 'text-ink-400'
                }`}
              >
                {formatInches(t.lengthMm, units, { withUnit: false })} x{' '}
                {formatInches(t.widthMm, units, { withUnit: false })}
              </span>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        className="btn btn-ghost w-full"
        onClick={() => setShowCustom((v) => !v)}
        data-testid="add-custom-tile"
      >
        {showCustom ? 'Close' : '+ A tile of your own size'}
      </button>

      {showCustom && (
        <div className="rounded-xl border border-ink-700 bg-ink-850 p-3">
          <div className="grid grid-cols-2 gap-3">
            <SizeField
              label="Length"
              canonicalMm={customLength}
              onChange={setCustomLength}
              units={units}
              id="custom-tile-length"
            />
            <SizeField
              label="Width"
              canonicalMm={customWidth}
              onChange={setCustomWidth}
              units={units}
              id="custom-tile-width"
            />
          </div>
          <button
            type="button"
            className="btn btn-primary mt-3 w-full"
            onClick={addCustom}
            data-testid="add-tile-confirm"
          >
            Add this tile
          </button>
        </div>
      )}

      {tile && (
        <>
          <span className="label mb-0">How it looks</span>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
            {DESIGN_IDS.map((design) => {
              const active = !tile.photoDataUrl && tile.designId === design
              return (
                <button
                  key={design}
                  type="button"
                  title={design}
                  aria-pressed={active}
                  data-testid={`design-${design}`}
                  onClick={() => onChangeTile(tile.id, { designId: design, photoDataUrl: undefined })}
                  className={`rounded-lg border p-0.5 transition-colors ${
                    active ? 'border-clay-500 bg-clay-500/12' : 'border-ink-700 hover:border-ink-600'
                  }`}
                >
                  <DesignSwatch
                    designId={design}
                    size={44}
                    tileWidthMm={tile.lengthMm}
                    tileHeightMm={tile.widthMm}
                    finish={tile.finish}
                    groutColor={tile.groutColor}
                    className="w-full"
                  />
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              data-testid="tile-photo-input"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void takePhoto(file)
              }}
            />
            <button
              type="button"
              className="btn btn-ghost flex-1"
              onClick={() => fileRef.current?.click()}
            >
              {tile.photoDataUrl ? 'Use a different photo' : 'Use a photo of my tile'}
            </button>
          </div>
          {tile.photoDataUrl && (
            <p className="text-xs text-ink-400">
              Your own picture is drawn on every tile, so the floor looks like the tile you
              bought.
            </p>
          )}

          <span className="label mb-0">The joint</span>
          <div className="grid grid-cols-2 gap-3">
            <SizeField
              label="Grout width"
              canonicalMm={tile.groutWidthMm}
              onChange={(mm) => onChangeTile(tile.id, { groutWidthMm: mm })}
              units={units}
              step={units === 'metric' ? 0.5 : 0.0625}
              min={0}
              id={`grout-width-${tile.id}`}
            />
            <Labeled label="Grout colour">
              <input
                type="color"
                className="h-9 w-full cursor-pointer rounded-lg border border-ink-700 bg-ink-850 p-1"
                value={tile.groutColor}
                onChange={(e) => onChangeTile(tile.id, { groutColor: e.target.value })}
                aria-label="Grout colour"
              />
            </Labeled>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * The tile of an area, for the screen that lists them.
 */
export function TileSummary({ tile, units }: { tile?: TileSpec; units: 'imperial' | 'metric' }) {
  if (!tile) return <span className="text-ink-400">No tile</span>
  return (
    <span>
      {formatInches(tile.lengthMm, units, { withUnit: false })} x{' '}
      {formatInches(tile.widthMm, units, { withUnit: false })}
      {tile.photoDataUrl ? ' (your photo)' : ''}
    </span>
  )
}

/** A card for the catalogue, used by the tile picker. */
export function TileCatalogueCard({ children }: { children: React.ReactNode }) {
  return <Card className="p-3">{children}</Card>
}

/** A number field that only takes whole numbers. */
export function WholeNumberField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return <NumberField label={label} value={value} onChange={onChange} step={1} />
}

import type { Area, TileSpec } from '@/engine'
import { allPatterns } from '@/engine'
import { TilePicker } from './TilePicker'
import { LengthField, NumberField, SegmentedControl, SelectField, TextField } from './ui'

/**
 * One surface to be tiled.
 *
 * The inputs are what a tiler would ask for: how big it is, what it is
 * covered in, how that is laid, and how much spare they want.
 */
export function AreaCard({
  area,
  tiles,
  units,
  onChange,
  onSelectTile,
  onChangeTile,
  onAddTile,
  onRemove,
}: {
  area: Area
  tiles: TileSpec[]
  units: 'imperial' | 'metric'
  onChange: (patch: Partial<Area>) => void
  onSelectTile: (tileId: string) => void
  onChangeTile: (tileId: string, patch: Partial<TileSpec>) => void
  onAddTile: (tile: TileSpec) => void
  onRemove?: () => void
}) {
  const isWall = area.kind === 'wall' || area.kind === 'backsplash'

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <TextField
            label="Name"
            value={area.name}
            onChange={(name) => onChange({ name })}
            id={`area-name-${area.id}`}
          />
        </div>
        {onRemove && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onRemove}
            data-testid={`remove-area-${area.id}`}
          >
            Remove
          </button>
        )}
      </div>

      <SelectField
        label="What is this"
        value={area.kind}
        onChange={(kind) =>
          onChange({
            kind,
            // A wall needs a height, and the width of the room is not used.
            heightMm: kind === 'wall' || kind === 'backsplash' ? (area.heightMm ?? 2400) : undefined,
          })
        }
        options={[
          { value: 'floor', label: 'Floor' },
          { value: 'wall', label: 'Wall' },
          { value: 'backsplash', label: 'Backsplash' },
          { value: 'shower', label: 'Shower floor' },
          { value: 'counter', label: 'Counter' },
        ]}
        id={`area-kind-${area.id}`}
      />

      <div className="grid grid-cols-2 gap-3">
        <LengthField
          label={isWall ? 'Wall length' : 'Room length'}
          canonicalMm={area.lengthMm}
          onChange={(mm) => onChange({ lengthMm: mm })}
          units={units}
          id={`area-length-${area.id}`}
        />
        {isWall ? (
          <LengthField
            label="Wall height"
            canonicalMm={area.heightMm ?? 2400}
            onChange={(mm) => onChange({ heightMm: mm })}
            units={units}
            id={`area-height-${area.id}`}
          />
        ) : (
          <LengthField
            label="Room width"
            canonicalMm={area.widthMm}
            onChange={(mm) => onChange({ widthMm: mm })}
            units={units}
            id={`area-width-${area.id}`}
          />
        )}
      </div>

      <TilePicker
        area={area}
        tiles={tiles}
        units={units}
        onSelectTile={onSelectTile}
        onChangeTile={onChangeTile}
        onAddTile={onAddTile}
      />

      <SelectField
        label="Pattern"
        value={area.patternId}
        onChange={(patternId) => onChange({ patternId })}
        options={allPatterns().map((p) => ({ value: p.id, label: p.name }))}
        hint={allPatterns().find((p) => p.id === area.patternId)?.blurb}
        id={`area-pattern-${area.id}`}
      />

      <div>
        <span className="label">Where it starts</span>
        <SegmentedControl
          value={area.origin}
          onChange={(origin) => onChange({ origin })}
          options={[
            { value: 'corner', label: 'At the corner' },
            { value: 'center', label: 'Centred' },
            { value: 'edge', label: 'At the edge' },
          ]}
          size="sm"
        />
        <p className="mt-1 text-xs leading-relaxed text-ink-400">
          Centred looks better because both ends get the same cut, but it wastes more.
        </p>
      </div>

      <NumberField
        label="Spare, on top of what the layout wastes (%)"
        value={area.wastePct}
        onChange={(wastePct) => onChange({ wastePct })}
        unit="%"
        min={0}
        max={50}
        step={1}
        id={`area-waste-${area.id}`}
        hint="For breakage, mistakes and the tile you cut wrong. The app works out the waste the layout itself causes and adds this on top."
      />
    </div>
  )
}

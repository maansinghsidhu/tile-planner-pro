import type { Area, TileSpec } from '@/engine'
import { allPatterns } from '@/engine'
import { useI18n } from '@/i18n'
import { areaDisplayName, patternBlurb, patternName } from '@/i18n/engineDisplay'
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
  const { t } = useI18n()
  const isWall = area.kind === 'wall' || area.kind === 'backsplash'
  const selectedPattern = allPatterns().find((p) => p.id === area.patternId)

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <TextField
            label={t('areaNameLabel')}
            value={areaDisplayName(area.name, t)}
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
            {t('areaRemoveBtn')}
          </button>
        )}
      </div>

      <SelectField
        label={t('areaKindLabel')}
        value={area.kind}
        onChange={(kind) =>
          onChange({
            kind,
            // A wall needs a height, and the width of the room is not used.
            heightMm: kind === 'wall' || kind === 'backsplash' ? (area.heightMm ?? 2400) : undefined,
          })
        }
        options={[
          { value: 'floor', label: t('kindFloor') },
          { value: 'wall', label: t('kindWall') },
          { value: 'backsplash', label: t('kindBacksplash') },
          { value: 'shower', label: t('kindShower') },
          { value: 'counter', label: t('kindCounter') },
        ]}
        id={`area-kind-${area.id}`}
      />

      <div className="grid grid-cols-2 items-end gap-3">
        <LengthField
          label={isWall ? t('wallLengthLabel') : t('roomLengthLabel')}
          canonicalMm={area.lengthMm}
          onChange={(mm) => onChange({ lengthMm: mm })}
          units={units}
          id={`area-length-${area.id}`}
        />
        {isWall ? (
          <LengthField
            label={t('wallHeightLabel')}
            canonicalMm={area.heightMm ?? 2400}
            onChange={(mm) => onChange({ heightMm: mm })}
            units={units}
            id={`area-height-${area.id}`}
          />
        ) : (
          <LengthField
            label={t('roomWidthLabel')}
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
        label={t('patternLabel')}
        value={area.patternId}
        onChange={(patternId) => onChange({ patternId })}
        options={allPatterns().map((p) => ({
          value: p.id,
          label: patternName(p.id, p.name, t),
        }))}
        hint={
          selectedPattern
            ? patternBlurb(selectedPattern.id, selectedPattern.blurb, t)
            : undefined
        }
        id={`area-pattern-${area.id}`}
      />

      <div>
        <span className="label">{t('whereItStartsLabel')}</span>
        <SegmentedControl
          value={area.origin}
          onChange={(origin) => onChange({ origin })}
          options={[
            { value: 'corner', label: t('originCorner') },
            { value: 'center', label: t('originCenter') },
            { value: 'edge', label: t('originEdge') },
          ]}
          size="sm"
        />
        <p className="mt-1 text-xs leading-relaxed text-ink-400">{t('originHint')}</p>
      </div>

      <NumberField
        label={t('spareAllowanceLabel')}
        value={area.wastePct}
        onChange={(wastePct) => onChange({ wastePct })}
        unit="%"
        min={0}
        max={50}
        step={1}
        id={`area-waste-${area.id}`}
        hint={t('spareAllowanceHint')}
      />
    </div>
  )
}

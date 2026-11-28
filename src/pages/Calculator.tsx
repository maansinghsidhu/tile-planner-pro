import type { Area, TileSpec } from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { PROJECT_PRESETS } from '@/data/presets'
import { AreaCard } from '@/components/AreaCard'
import { Card, Callout } from '@/components/ui'

/**
 * The inputs.
 *
 * Everything the job needs, one card for each surface, so a bathroom with a
 * floor and a wall is one screen and not two.
 */
export function CalculatorPage({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { project, updateArea, addArea, removeArea, updateTile, addTile, applyPreset } = useProject()

  const addAnother = () => {
    const area: Area = {
      id: `area-${Date.now().toString(36)}`,
      name: 'New area',
      kind: 'floor',
      lengthMm: 3000,
      widthMm: 2400,
      tileId: project.tiles[0]?.id ?? '',
      patternId: 'stack',
      origin: 'corner',
      phaseMm: 0,
      wastePct: 10,
      cutouts: [],
      enabled: true,
    }
    addArea(area)
  }

  return (
    <div className="space-y-3">
      <Card title="Start from">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PROJECT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              data-testid={`preset-${preset.id}`}
              className="rounded-xl border border-ink-700 bg-ink-850 p-2 text-left transition-colors hover:border-ink-600"
            >
              <span className="block text-sm font-semibold text-ink-100">{preset.label}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-ink-400">
                {preset.blurb}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-ghost mt-3 w-full"
          onClick={() => onNavigate('camera')}
          data-testid="measure-from-photo"
        >
          Measure it from a photo instead
        </button>
      </Card>

      {project.areas.length === 0 && (
        <Callout tone="info" title="Nothing to do yet">
          Add a floor or a wall and the counts come out of the layout.
        </Callout>
      )}

      {project.areas.map((area) => (
        <Card
          key={area.id}
          title={area.name}
          testId={`area-card-${area.id}`}
          action={
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onNavigate('layout')}
              data-testid={`layout-${area.id}`}
            >
              See it
            </button>
          }
        >
          <AreaCard
            area={area}
            tiles={project.tiles}
            units={project.units}
            onChange={(patch) => updateArea(area.id, patch)}
            onSelectTile={(tileId) => updateArea(area.id, { tileId })}
            onChangeTile={(tileId, patch: Partial<TileSpec>) => updateTile(tileId, patch)}
            onAddTile={(tile) => addTile(tile)}
            onRemove={project.areas.length > 1 ? () => removeArea(area.id) : undefined}
          />
        </Card>
      ))}

      <button type="button" className="btn btn-ghost w-full" onClick={addAnother} data-testid="add-area">
        + Another area
      </button>

      <Card title="Under it">
        <p className="text-xs leading-relaxed text-ink-400">
          The thinset, the underlayment and the waterproofing are worked out for the whole
          job on the materials screen, because a bag of mortar covers more than one room.
        </p>
      </Card>
    </div>
  )
}

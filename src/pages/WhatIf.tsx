import { useMemo, useState } from 'react'
import { calculate, formatArea, formatLength, allPatterns, type PatternId } from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { Card, SegmentedControl } from '@/components/ui'

/**
 * What if.
 *
 * The same room, laid out every way it can be. A tile app needs this more
 * than a fence app does, because the pattern changes the count so much: a
 * herringbone throws away far more tile than a grid does, and nobody can tell
 * that from a number alone.
 */
export function WhatIfPage({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { project, result, updateArea } = useProject()
  const [pattern, setPattern] = useState<PatternId>(project.areas[0]?.patternId ?? 'stack')
  const [origin, setOrigin] = useState<'corner' | 'center' | 'edge'>(
    project.areas[0]?.origin ?? 'corner',
  )

  const variations = useMemo(() => {
    if (!result.areas[0]) return []

    const rows: {
      label: string
      patternId: PatternId
      origin: 'corner' | 'center' | 'edge'
      tiles: number
      boxes: number
      waste: number
      cuts: number
      coverage: string
    }[] = []

    for (const p of allPatterns()) {
      for (const o of ['corner', 'center', 'edge'] as const) {
        const areas = project.areas.map((area, i) =>
          i === 0 ? { ...area, patternId: p.id, origin: o } : area,
        )
        const r = calculate({ areas, tiles: project.tiles, materials: project.materials })
        const a = r.areas[0]
        rows.push({
          label: `${p.name}, ${o === 'center' ? 'centred' : o === 'edge' ? 'at the edge' : 'at the corner'}`,
          patternId: p.id,
          origin: o,
          tiles: a.tilesToBuy,
          boxes: a.boxes,
          waste: a.totalWastePct,
          cuts: a.cutTiles,
          coverage: formatArea(a.coverageSqm, project.units),
        })
      }
    }

    rows.sort((a, b) => a.tiles - b.tiles || a.cuts - b.cuts)
    return rows
  }, [project, result])

  const cheapest = variations[0]

  if (variations.length === 0) {
    return (
      <Card title="Nothing to compare">
        <p className="text-sm text-ink-300">
          Add a floor and this screen compares the ways it can be laid.
        </p>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={() => onNavigate('calculator')}
        >
          Go to the calculator
        </button>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <Card title="What if it was laid differently">
        <p className="text-xs leading-relaxed text-ink-400">
          Every row is the same room, laid another way. The first row is the one that throws away
          the least tile, which is not always the one that looks best.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-800 text-left text-[11px] uppercase tracking-wide text-ink-400">
                <th className="py-2 pr-3 font-semibold">How it is laid</th>
                <th className="py-2 pr-3 text-right font-semibold">Tiles</th>
                <th className="py-2 pr-3 text-right font-semibold">Boxes</th>
                <th className="py-2 pr-3 text-right font-semibold">Cut</th>
                <th className="py-2 pr-3 text-right font-semibold">Waste</th>
                <th className="py-2 text-right font-semibold">Covers</th>
              </tr>
            </thead>
            <tbody className="tnum">
              {variations.map((row) => {
                const best = row === cheapest
                const chosen = row.patternId === pattern && row.origin === origin
                return (
                  <tr
                    key={`${row.patternId}-${row.origin}`}
                    className={`border-b border-ink-800/60 ${
                      chosen ? 'text-clay-400' : 'text-ink-100'
                    }`}
                  >
                    <td className="py-1.5 pr-3">
                      {row.label}
                      {best && (
                        <span className="ml-2 text-[11px] text-ink-400">fewest tiles</span>
                      )}
                      {chosen && <span className="ml-2 text-[11px] text-clay-400">yours</span>}
                    </td>
                    <td className="py-1.5 pr-3 text-right">{row.tiles}</td>
                    <td className="py-1.5 pr-3 text-right">{row.boxes}</td>
                    <td className="py-1.5 pr-3 text-right">{row.cuts}</td>
                    <td className="py-1.5 pr-3 text-right">{row.waste.toFixed(1)}%</td>
                    <td className="py-1.5 text-right">{row.coverage}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Try it">
        <div className="space-y-3">
          <SegmentedControl
            label="Pattern"
            value={pattern}
            onChange={setPattern}
            options={allPatterns().map((p) => ({ value: p.id, label: p.name }))}
            size="sm"
          />
          <SegmentedControl
            label="Where it starts"
            value={origin}
            onChange={setOrigin}
            options={[
              { value: 'corner', label: 'At the corner' },
              { value: 'center', label: 'Centred' },
              { value: 'edge', label: 'At the edge' },
            ]}
            size="sm"
          />
          <p className="text-xs leading-relaxed text-ink-400">
            The first surface is {formatLength(result.areas[0]?.lengthMm ?? 0, project.units)} by{' '}
            {formatLength(result.areas[0]?.widthMm ?? 0, project.units)}.
          </p>
          <button
            type="button"
            className="btn btn-ghost w-full"
            onClick={() => {
              if (project.areas[0]) {
                updateArea(project.areas[0].id, { patternId: pattern, origin })
              }
              onNavigate('layout')
            }}
          >
            Apply &amp; see it laid out
          </button>
        </div>
      </Card>
    </div>
  )
}

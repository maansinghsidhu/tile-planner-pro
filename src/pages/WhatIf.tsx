import { useMemo, useState } from 'react'
import { calculate, formatArea, formatLength, allPatterns, type PatternId } from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { useI18n } from '@/i18n'
import { patternName } from '@/i18n/engineDisplay'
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
  const { t } = useI18n()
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
        const originLabel =
          o === 'center'
            ? t('originLabelCentered')
            : o === 'edge'
              ? t('originLabelEdge')
              : t('originLabelCorner')
        rows.push({
          label: `${patternName(p.id, p.name, t)}, ${originLabel}`,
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
  }, [project, result, t])

  const cheapest = variations[0]

  if (variations.length === 0) {
    return (
      <Card title={t('whatIfNothingTitle')}>
        <p className="text-sm text-ink-300">{t('whatIfNothingBody')}</p>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={() => onNavigate('calculator')}
        >
          {t('goToCalculatorBtn')}
        </button>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <Card title={t('whatIfTitle')}>
        <p className="text-xs leading-relaxed text-ink-400">{t('whatIfIntro')}</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-800 text-start text-[11px] uppercase tracking-wide text-ink-400">
                <th className="py-2 pe-3 font-semibold">{t('colHowLaid')}</th>
                <th className="py-2 pe-3 text-end font-semibold">{t('colTiles')}</th>
                <th className="py-2 pe-3 text-end font-semibold">{t('colBoxes')}</th>
                <th className="py-2 pe-3 text-end font-semibold">{t('colCut')}</th>
                <th className="py-2 pe-3 text-end font-semibold">{t('colWaste')}</th>
                <th className="py-2 text-end font-semibold">{t('colCovers')}</th>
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
                    <td className="py-1.5 pe-3">
                      {row.label}
                      {best && (
                        <span className="ms-2 text-[11px] text-ink-400">{t('fewestTilesTag')}</span>
                      )}
                      {chosen && <span className="ms-2 text-[11px] text-clay-400">{t('yoursTag')}</span>}
                    </td>
                    <td className="py-1.5 pe-3 text-end">{row.tiles}</td>
                    <td className="py-1.5 pe-3 text-end">{row.boxes}</td>
                    <td className="py-1.5 pe-3 text-end">{row.cuts}</td>
                    <td className="py-1.5 pe-3 text-end">{row.waste.toFixed(1)}%</td>
                    <td className="py-1.5 text-end">{row.coverage}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={t('tryItTitle')}>
        <div className="space-y-3">
          <SegmentedControl
            label={t('patternLabel')}
            value={pattern}
            onChange={setPattern}
            options={allPatterns().map((p) => ({
              value: p.id,
              label: patternName(p.id, p.name, t),
            }))}
            size="sm"
          />
          <SegmentedControl
            label={t('whereItStartsLabel')}
            value={origin}
            onChange={setOrigin}
            options={[
              { value: 'corner', label: t('originCorner') },
              { value: 'center', label: t('originCenter') },
              { value: 'edge', label: t('originEdge') },
            ]}
            size="sm"
          />
          <p className="text-xs leading-relaxed text-ink-400">
            {t('firstSurfaceSize', {
              length: formatLength(result.areas[0]?.lengthMm ?? 0, project.units),
              width: formatLength(result.areas[0]?.widthMm ?? 0, project.units),
            })}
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
            {t('applyAndSeeBtn')}
          </button>
        </div>
      </Card>
    </div>
  )
}

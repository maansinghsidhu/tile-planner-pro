import { useState } from 'react'
import { roomToCanvas, surfaceToCanvas } from '@/render'
import { buildLayoutSheet } from '@/render/pdf'
import { summariseCuts } from '@/render/scene'
import { useProject } from '@/state/ProjectContext'
import { downloadBlob, downloadCanvas, fileNameFor } from '@/lib/download'
import { useI18n } from '@/i18n'
import { patternName } from '@/i18n/engineDisplay'
import { TileCanvas } from '@/components/TileCanvas'
import { Badge, Callout, Card, SegmentedControl } from '@/components/ui'

/**
 * The drawing.
 *
 * The floor from above, the walls unrolled, and the room from the doorway.
 * The plan and the sheet are what a tiler takes on site.
 */
export function LayoutPage({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { project, result, scenes } = useProject()
  const { t } = useI18n()
  const [view, setView] = useState<'plan' | 'room'>('plan')
  const [areaIndex, setAreaIndex] = useState(0)

  const room = scenes[0]
  const surface = room?.floor ?? null
  const wall = room?.walls[0] ?? null
  const area = result.areas[areaIndex] ?? result.areas[0]

  const savePicture = async () => {
    const canvas = view === 'room' && room ? roomToCanvas(room, 1400, 900) : surfaceToCanvas(surface!, 1200, 900)
    downloadCanvas(canvas, fileNameFor(project.areas[areaIndex]?.name ?? 'tile plan', 'png'))
  }

  const saveSheet = () => {
    if (!room) return
    const sheet = buildLayoutSheet(room, {
      projectName: area?.areaName ?? 'Tile layout',
      units: project.units,
    })
    downloadBlob(sheet.output('blob'), fileNameFor(area?.areaName ?? 'tile layout', 'pdf'))
  }

  if (!room || !area) {
    return (
      <Card title={t('layoutNothingTitle')}>
        <Callout tone="info">{t('layoutNothingBody')}</Callout>
        <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => onNavigate('calculator')}>
          {t('goToCalculatorBtn')}
        </button>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <Card
        title={t('layoutTitle')}
        action={
          <div className="flex items-center gap-2">
            {result.areas.length > 1 && (
              <select
                className="field w-auto py-1 text-xs"
                value={areaIndex}
                onChange={(e) => setAreaIndex(Number(e.target.value))}
                aria-label={t('whichSurfaceAria')}
              >
                {result.areas.map((a, i) => (
                  <option key={a.areaId} value={i} className="bg-ink-900">
                    {a.areaName}
                  </option>
                ))}
              </select>
            )}
            <Badge tone="neutral">{patternName(area.patternId, area.patternId.replace('-', ' '), t)}</Badge>
          </div>
        }
      >
        <SegmentedControl
          value={view}
          onChange={setView}
          options={[
            { value: 'plan', label: t('viewFromAbove') },
            { value: 'room', label: t('viewTheRoom') },
          ]}
        />

        <div dir="ltr" className="mt-3 rounded-xl border border-ink-800 bg-ink-950 p-2">
          {view === 'plan' ? (
            surface ? (
              <TileCanvas surface={surface} width={1200} height={900} options={{ units: project.units }} />
            ) : (
              <p className="p-6 text-center text-sm text-ink-400">{t('noFloorToDraw')}</p>
            )
          ) : (
            <TileCanvas room={room} width={1200} height={760} options={{ units: project.units }} />
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button type="button" className="btn btn-primary" onClick={savePicture} data-testid="save-picture">
            {t('savePictureBtn')}
          </button>
          <button type="button" className="btn btn-ghost" onClick={saveSheet} data-testid="save-sheet">
            {t('layoutSheetBtn')}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('calculator')}
          >
            {t('backToNumbersBtn')}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => onNavigate('projects')}>
            {t('saveThisJobBtn')}
          </button>
        </div>
      </Card>

      {wall && (
        <Card title={t('wallBehindItTitle')}>
          <div dir="ltr" className="rounded-xl border border-ink-800 bg-ink-950 p-2">
            <TileCanvas surface={wall} width={1200} height={420} options={{ units: project.units }} />
          </div>
        </Card>
      )}

      <Card title={t('theCutsTitle')}>
        <p className="text-xs leading-relaxed text-ink-400">{t('theCutsIntro')}</p>
        <div className="mt-3 space-y-1">
          {area.cuts.length === 0 && (
            <p className="text-sm text-ink-300">{t('nothingCut')}</p>
          )}
          {summariseCuts(area.cuts).map((cut, i) => (
            <div
              key={i}
              className="flex items-baseline justify-between border-b border-ink-800/70 py-1 text-sm"
            >
              <span dir="ltr" className="text-ink-100 tnum">
                {Math.round(cut.widthMm)} x {Math.round(cut.heightMm)} mm
              </span>
              <span className="text-ink-400 tnum">{t('cutCountLabel', { count: cut.count })}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

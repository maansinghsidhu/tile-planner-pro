import { useState } from 'react'
import { roomToCanvas, surfaceToCanvas } from '@/render'
import { buildLayoutSheet } from '@/render/pdf'
import { summariseCuts } from '@/render/scene'
import { useProject } from '@/state/ProjectContext'
import { downloadBlob, downloadCanvas, fileNameFor } from '@/lib/download'
import { useI18n } from '@/i18n'
import { areaDisplayName, patternName } from '@/i18n/engineDisplay'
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
  const [exportNotice, setExportNotice] = useState<string | null>(null)

  const area = result.areas[areaIndex] ?? result.areas[0]
  const matchingRoom =
    scenes.find(
      (r) =>
        r.floor?.areaId === area?.areaId || r.walls.some((w) => w.areaId === area?.areaId),
    ) ?? scenes[0]
  const allSurfaces = scenes.flatMap((r) => [...(r.floor ? [r.floor] : []), ...r.walls])
  const selectedSurface =
    allSurfaces.find((s) => s.areaId === area?.areaId) ?? matchingRoom?.floor ?? matchingRoom?.walls[0] ?? null
  const extraWall =
    matchingRoom?.walls.find((w) => w.areaId !== selectedSurface?.areaId) ?? null
  const room = matchingRoom

  const surfaceRenderOptions = (surfaceToLabel: { areaName: string; patternId: string } | null) => ({
    units: project.units,
    areaTitle: surfaceToLabel ? areaDisplayName(surfaceToLabel.areaName, t) : '',
    patternLabel: surfaceToLabel
      ? patternName(surfaceToLabel.patternId, surfaceToLabel.patternId.replace('-', ' '), t)
      : '',
    wholeTileLabel: t('canvasWholeTileLabel'),
    cutTileLabel: t('canvasCutTileLabel'),
  })

  const savePicture = async () => {
    if (view === 'room' && room) {
      const canvas = roomToCanvas(room, 1400, 900, surfaceRenderOptions(room.floor))
      const saved = await downloadCanvas(
        canvas,
        fileNameFor(project.areas[areaIndex]?.name ?? 'tile plan', 'png'),
      )
      setExportNotice(t('exportedFileNotice', { file: saved }))
      return
    }
    if (!selectedSurface) return
    const canvas = surfaceToCanvas(
      selectedSurface,
      1200,
      900,
      surfaceRenderOptions(selectedSurface),
    )
    const saved = await downloadCanvas(
      canvas,
      fileNameFor(project.areas[areaIndex]?.name ?? 'tile plan', 'png'),
    )
    setExportNotice(t('exportedFileNotice', { file: saved }))
  }

  const saveSheet = async () => {
    if (!room) return
    const sheet = buildLayoutSheet(room, {
      projectName: area?.areaName ? areaDisplayName(area.areaName, t) : 'Tile layout',
      units: project.units,
    })
    const saved = await downloadBlob(
      sheet.output('blob'),
      fileNameFor(area?.areaName ?? 'tile layout', 'pdf'),
    )
    setExportNotice(t('exportedFileNotice', { file: saved }))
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
        key={exportNotice ?? 'layout-idle'}
        title={t('layoutTitle')}
        action={
          <div className="flex items-center gap-2">
            {result.areas.length > 1 && (
              <select
                id="layout-surface-select"
                className="field w-auto py-1 text-xs"
                value={areaIndex}
                onChange={(e) => setAreaIndex(Number(e.target.value))}
                aria-label={t('whichSurfaceAria')}
                data-testid="layout-surface-select"
              >
                {result.areas.map((a, i) => (
                  <option key={a.areaId} value={i} className="bg-ink-900">
                    {areaDisplayName(a.areaName, t)}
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
            selectedSurface ? (
              <TileCanvas
                surface={selectedSurface}
                width={1200}
                height={900}
                options={surfaceRenderOptions(selectedSurface)}
              />
            ) : (
              <p className="p-6 text-center text-sm text-ink-400">{t('noFloorToDraw')}</p>
            )
          ) : (
            <TileCanvas
              room={room}
              width={1200}
              height={760}
              options={surfaceRenderOptions(room.floor)}
            />
          )}
        </div>

        {exportNotice && (
          <div id="layout-export-notice" className="mt-3" data-testid="layout-export-notice">
            <Callout tone="good">{exportNotice}</Callout>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            id="save-picture"
            className="btn btn-primary"
            onClick={() => void savePicture()}
            data-testid="save-picture"
          >
            {t('savePictureBtn')}
          </button>
          <button
            type="button"
            id="save-sheet"
            className="btn btn-ghost"
            onClick={() => void saveSheet()}
            data-testid="save-sheet"
          >
            {t('layoutSheetBtn')}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('calculator')}
          >
            {t('backToNumbersBtn')}
          </button>
          <button type="button" id="save-this-job" className="btn btn-ghost" onClick={() => onNavigate('projects')}>
            {t('saveThisJobBtn')}
          </button>
        </div>
      </Card>

      {extraWall && (
        <Card title={t('wallBehindItTitle')}>
          <div dir="ltr" className="rounded-xl border border-ink-800 bg-ink-950 p-2">
            <TileCanvas
              surface={extraWall}
              width={1200}
              height={420}
              options={surfaceRenderOptions(extraWall)}
            />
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

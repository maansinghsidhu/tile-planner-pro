import { useEffect, useRef, useState } from 'react'
import { formatInches, type PatternId } from '@/engine'
import { TILE_PRESETS } from '@/engine/tiles'
import { useProject } from '@/state/ProjectContext'
import { useAuth } from '@/auth/AuthContext'
import {
  buildContext,
  cloudAdvisor,
  normaliseAnswer,
  patternIds,
  tileIds,
  type AdvisorAnswer,
  type AdvisorMessage,
} from '@/lib/ai'
import { useI18n } from '@/i18n'
import { areaDisplayName, patternName } from '@/i18n/engineDisplay'
import { Badge, Callout, Card } from '@/components/ui'

interface Turn {
  role: 'user' | 'assistant'
  text: string
  answer?: AdvisorAnswer
}

export function AdvisorPage({ onNavigate }: { onNavigate?: (r: string) => void }) {
  const { project, result, updateArea, updateTile, addTile } = useProject()
  const { flavor, entitlement } = useAuth()
  const { t } = useI18n()
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [applied, setApplied] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const starters = [t('starterTooBig'), t('starterCheckBeforeOrder'), t('starterAskCustomer')]

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth' })
  }, [turns])

  if (flavor === 'foss') {
    return (
      <Card title={t('advisorTitle')}>
        <Callout tone="info" title={t('fossEditionTitle')}>
          {t('advisorFossBody')}
        </Callout>
      </Card>
    )
  }

  if (!entitlement.cloudAI) {
    return (
      <Card title={t('advisorTitle')}>
        <Callout tone="info" title={t('advisorSubscribersTitle')}>
          {t('advisorSubscribersBody')}
        </Callout>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          data-testid="view-advisor-plans"
          onClick={() => {
            if (onNavigate) onNavigate('subscription')
            else window.location.hash = '#/subscription'
          }}
        >
          {t('viewStudioProPlansBtn')}
        </button>
      </Card>
    )
  }

  const context = buildContext({
    areas: result.areas.map((a) => ({
      name: a.areaName,
      lengthMm: a.lengthMm,
      widthMm: a.widthMm,
      patternId: a.patternId,
      tiles: a.tilesToBuy,
    })),
    tiles: project.tiles.map((item) => ({
      name: item.name,
      size: `${Math.round(item.lengthMm)} x ${Math.round(item.widthMm)} mm`,
    })),
    patternId: project.areas[0]?.patternId ?? '',
    tilesNeeded: result.totals.tiles,
    boxes: result.totals.boxes,
    wastePct: result.areas[0]?.layoutWastePct ?? 0,
    costLow: result.totals.tileCostLow ?? 0,
    costHigh: result.totals.tileCostHigh ?? 0,
    units: project.units,
  })

  const send = async (question: string) => {
    const trimmed = question.trim()
    if (!trimmed || busy) return

    setBusy(true)
    setError('')
    setApplied('')

    const history: AdvisorMessage[] = turns.map((turn) => ({ role: turn.role, text: turn.text }))
    setTurns((prev) => [...prev, { role: 'user', text: trimmed }])
    setText('')

    try {
      const raw = await cloudAdvisor.ask({ question: trimmed, history, context })
      const answer = normaliseAnswer(raw, tileIds(), patternIds())
      setTurns((prev) => [...prev, { role: 'assistant', text: answer.answer, answer }])
    } catch (e) {
      setError(e instanceof Error ? e.message : t('advisorFailedErr'))
    } finally {
      setBusy(false)
    }
  }

  const applySuggestion = (answer: AdvisorAnswer) => {
    const area = project.areas[0]
    if (!area) {
      setApplied(t('advisorAppliedNotice'))
      return
    }
    let changed = false
    let targetTileId = area.tileId

    if (answer.recommendedTileId) {
      const existingTile = project.tiles.find(
        (item) =>
          item.id === answer.recommendedTileId || item.id === `tile-${answer.recommendedTileId}`,
      )
      if (existingTile) {
        targetTileId = existingTile.id
      } else {
        const preset = TILE_PRESETS.find((p) => p.id === answer.recommendedTileId)
        if (preset) {
          targetTileId = `tile-${preset.id}`
          addTile({
            id: targetTileId,
            name: preset.name,
            lengthMm: preset.lengthMm,
            widthMm: preset.widthMm,
            thicknessMm: preset.thicknessMm,
            material: 'porcelain',
            finish: 'matte',
            tilesPerBox: preset.tilesPerBox,
            designId: preset.designId,
            priceId: 'tile.porcelain',
            groutColor: '#cfc8ba',
            groutWidthMm: answer.recommendedGroutWidthMm > 0 ? answer.recommendedGroutWidthMm : 3.175,
          })
        }
      }
      if (targetTileId !== area.tileId) changed = true
    }

    if (answer.recommendedGroutWidthMm > 0 && targetTileId) {
      updateTile(targetTileId, { groutWidthMm: answer.recommendedGroutWidthMm })
      changed = true
    }

    const patch: Partial<typeof area> = {}
    if (targetTileId !== area.tileId) patch.tileId = targetTileId
    if (answer.recommendedPatternId) {
      patch.patternId = answer.recommendedPatternId as PatternId
      changed = true
    }
    if (Object.keys(patch).length > 0) {
      updateArea(area.id, patch)
    }

    setApplied(
      changed
        ? t('advisorSuggestionAppliedNotice', { area: areaDisplayName(area.name, t) })
        : t('advisorAppliedNotice'),
    )
  }

  return (
    <div className="space-y-3">
      <Card title={t('advisorEstimateTitle')}>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-400">{t('statTilesLabel')}</dt>
            <dd className="text-ink-100 tnum">{result.totals.tiles}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-400">{t('statBoxesLabel')}</dt>
            <dd className="text-ink-100 tnum">{result.totals.boxes}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-400">{t('surfacesLabel')}</dt>
            <dd className="text-ink-100 tnum">{result.areas.length}</dd>
          </div>
        </dl>
      </Card>

      <Card title={t('askAboutItTitle')}>
        {turns.length === 0 && (
          <div className="mb-3 space-y-2">
            {starters.map((starter) => (
              <button
                key={starter}
                type="button"
                className="btn btn-ghost w-full"
                onClick={() => void send(starter)}
              >
                {starter}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {turns.map((turn, i) => (
            <div key={i}>
              <div
                className={`rounded-xl border px-3 py-2 text-sm leading-relaxed ${
                  turn.role === 'user'
                    ? 'ms-8 border-ink-700 bg-ink-800 text-ink-100'
                    : 'me-4 border-ink-700 bg-clay-500/10 text-ink-100'
                }`}
              >
                {turn.text}
              </div>

              {turn.answer && (
                <div className="mt-2 space-y-2">
                  <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                        {t('whatItSuggestsLabel')}
                      </span>
                      <Badge tone={turn.answer.confidence === 'high' ? 'good' : 'warn'}>
                        {turn.answer.confidence}
                      </Badge>
                    </div>
                    <dl className="mt-2 space-y-1 text-sm">
                      {turn.answer.recommendedTileId && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-ink-400">{t('tileLabel')}</dt>
                          <dd className="text-ink-100">{turn.answer.recommendedTileId}</dd>
                        </div>
                      )}
                      {turn.answer.recommendedPatternId && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-ink-400">{t('patternLabel')}</dt>
                          <dd className="text-ink-100">
                            {patternName(
                              turn.answer.recommendedPatternId as never,
                              turn.answer.recommendedPatternId.replace('-', ' '),
                              t,
                            )}
                          </dd>
                        </div>
                      )}
                      {turn.answer.recommendedGroutWidthMm > 0 && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-ink-400">{t('jointLabel')}</dt>
                          <dd className="text-ink-100 tnum">
                            {formatInches(turn.answer.recommendedGroutWidthMm, project.units)}
                          </dd>
                        </div>
                      )}
                    </dl>
                    <button
                      type="button"
                      className="btn btn-ghost mt-2 w-full"
                      onClick={() => applySuggestion(turn.answer!)}
                    >
                      {t('iWillChangeThatBtn')}
                    </button>
                  </div>

                  {turn.answer.warnings.length > 0 && (
                    <Callout tone="warn" title={t('worthCheckingTitle')}>
                      <ul className="list-disc space-y-1 ps-4">
                        {turn.answer.warnings.map((w, j) => (
                          <li key={j}>{w}</li>
                        ))}
                      </ul>
                    </Callout>
                  )}

                  {turn.answer.questionsToAsk.length > 0 && (
                    <Callout tone="info" title={t('askCustomerTitle')}>
                      <ul className="list-disc space-y-1 ps-4">
                        {turn.answer.questionsToAsk.map((q, j) => (
                          <li key={j}>{q}</li>
                        ))}
                      </ul>
                    </Callout>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {busy && <p className="mt-3 text-sm text-ink-400">{t('thinkingItThrough')}</p>}
        {applied && (
          <div className="mt-3">
            <Callout tone="good">{applied}</Callout>
          </div>
        )}
        {error && (
          <div className="mt-3">
            <Callout tone="error">{error}</Callout>
          </div>
        )}

        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void send(text)
          }}
        >
          <input
            className="field min-w-0 flex-1"
            placeholder={t('advisorInputPlaceholder')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            data-testid="advisor-input"
          />
          <button
            type="submit"
            className="btn btn-primary shrink-0"
            disabled={busy || text.trim().length < 10}
            data-testid="advisor-send"
          >
            {t('askBtn')}
          </button>
        </form>
        <div ref={bottomRef} />
      </Card>
    </div>
  )
}

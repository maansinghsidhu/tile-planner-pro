import { useEffect, useRef, useState } from 'react'
import { formatInches } from '@/engine'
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
import { Badge, Callout, Card } from '@/components/ui'

/**
 * The AI advisor.
 *
 * The user describes their room in their own words and the advisor helps them
 * think it through, against the estimate already on screen. It never quotes.
 */

interface Turn {
  role: 'user' | 'assistant'
  text: string
  answer?: AdvisorAnswer
}

const STARTERS = [
  'Is my tile too big for this room?',
  'What should I check before I order?',
  'What should I ask the customer?',
]

export function AdvisorPage({ onNavigate }: { onNavigate?: (r: string) => void }) {
  const { project, result } = useProject()
  const { flavor, entitlement } = useAuth()
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [applied, setApplied] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns])

  if (flavor === 'foss') {
    return (
      <Card title="The advisor">
        <Callout tone="info" title="Offline FOSS Edition">
          Cloud AI advisor queries are excluded from the offline FOSS edition. All tile counts,
          layout patterns, cut schedules, and materials work locally without a network connection.
        </Callout>
      </Card>
    )
  }

  if (!entitlement.cloudAI) {
    return (
      <Card title="The advisor">
        <Callout tone="info" title="The advisor is for subscribers">
          The calculator, the drawing, the printable sheet and the counting the phone does
          itself are free, and they stay free.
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
          View Studio Pro plans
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
    tiles: project.tiles.map((t) => ({
      name: t.name,
      size: `${Math.round(t.lengthMm)} x ${Math.round(t.widthMm)} mm`,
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

    const history: AdvisorMessage[] = turns.map((t) => ({ role: t.role, text: t.text }))
    setTurns((prev) => [...prev, { role: 'user', text: trimmed }])
    setText('')

    try {
      const raw = await cloudAdvisor.ask({ question: trimmed, history, context })
      const answer = normaliseAnswer(raw, tileIds(), patternIds())
      setTurns((prev) => [...prev, { role: 'assistant', text: answer.answer, answer }])
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'The advisor could not be reached. Check the connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  const applySuggestion = () => {
    // The advice is not written into the calculator without the user asking.
    setApplied(
      'The advisor has told you what it would change. Change it yourself if you agree.',
    )
  }

  return (
    <div className="space-y-3">
      <Card title="The estimate it is reading">
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-400">Tiles</dt>
            <dd className="text-ink-100 tnum">{result.totals.tiles}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-400">Boxes</dt>
            <dd className="text-ink-100 tnum">{result.totals.boxes}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-400">Surfaces</dt>
            <dd className="text-ink-100 tnum">{result.areas.length}</dd>
          </div>
        </dl>
      </Card>

      <Card title="Ask about it">
        {turns.length === 0 && (
          <div className="mb-3 space-y-2">
            {STARTERS.map((starter) => (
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
                    ? 'ml-8 border-ink-700 bg-ink-800 text-ink-100'
                    : 'mr-4 border-ink-700 bg-clay-500/10 text-ink-100'
                }`}
              >
                {turn.text}
              </div>

              {turn.answer && (
                <div className="mt-2 space-y-2">
                  <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                        What it suggests
                      </span>
                      <Badge tone={turn.answer.confidence === 'high' ? 'good' : 'warn'}>
                        {turn.answer.confidence}
                      </Badge>
                    </div>
                    <dl className="mt-2 space-y-1 text-sm">
                      {turn.answer.recommendedTileId && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-ink-400">Tile</dt>
                          <dd className="text-ink-100">{turn.answer.recommendedTileId}</dd>
                        </div>
                      )}
                      {turn.answer.recommendedPatternId && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-ink-400">Pattern</dt>
                          <dd className="text-ink-100">
                            {turn.answer.recommendedPatternId.replace('-', ' ')}
                          </dd>
                        </div>
                      )}
                      {turn.answer.recommendedGroutWidthMm > 0 && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-ink-400">Joint</dt>
                          <dd className="text-ink-100 tnum">
                            {formatInches(turn.answer.recommendedGroutWidthMm, project.units)}
                          </dd>
                        </div>
                      )}
                    </dl>
                    <button
                      type="button"
                      className="btn btn-ghost mt-2 w-full"
                      onClick={() => applySuggestion()}
                    >
                      I will change that
                    </button>
                  </div>

                  {turn.answer.warnings.length > 0 && (
                    <Callout tone="warn" title="Worth checking">
                      <ul className="list-disc space-y-1 pl-4">
                        {turn.answer.warnings.map((w, j) => (
                          <li key={j}>{w}</li>
                        ))}
                      </ul>
                    </Callout>
                  )}

                  {turn.answer.questionsToAsk.length > 0 && (
                    <Callout tone="info" title="Ask the customer">
                      <ul className="list-disc space-y-1 pl-4">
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

        {busy && <p className="mt-3 text-sm text-ink-400">Thinking it through...</p>}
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
            placeholder="Describe the room, or ask about the estimate."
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
            Ask
          </button>
        </form>
        <div ref={bottomRef} />
      </Card>
    </div>
  )
}

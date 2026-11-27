import { useState } from 'react'
import { PRICE_BOOK, allPrices, priceFor } from '@/data/prices'
import { useProject } from '@/state/ProjectContext'
import { Badge, Callout, Card, NumberField } from './ui'

/**
 * The price book.
 *
 * Every price in the guide is a range with a source and a date. A tiler who
 * buys from a different supplier replaces those ranges with their own, and the
 * estimate uses the user's numbers instead of the guide's.
 */
export function PriceBookCard() {
  const { priceOverrides, setPriceOverride, clearPriceOverride, resetAllOverrides, overrideCount } =
    useProject()
  const [editing, setEditing] = useState<string | null>(null)

  const groups = [...new Set(allPrices().map((p) => p.group))]

  return (
    <Card
      title="The price guide"
      action={
        overrideCount > 0 ? (
          <button type="button" className="btn btn-ghost" onClick={resetAllOverrides}>
            Put the guide back
          </button>
        ) : (
          <Badge tone="neutral">{PRICE_BOOK.length} entries</Badge>
        )
      }
    >
      <p className="text-xs leading-relaxed text-ink-400">
        Every price is a range with a source and the date it was read, so you can go and check
        it. The ones with no published source are marked as an estimate, and are yours to
        change.
      </p>

      <div className="mt-3 space-y-4">
        {groups.map((group) => (
          <div key={group}>
            <span className="label mb-0">{group}</span>
            <div className="mt-1">
              {allPrices()
                .filter((p) => p.group === group)
                .map((entry) => {
                  const override = priceOverrides[entry.id]
                  const guide = priceFor(entry.id)
                  const shown = override ?? { low: guide?.low ?? 0, high: guide?.high ?? 0 }
                  const open = editing === entry.id
                  return (
                    <div
                      key={entry.id}
                      className="border-b border-ink-800/70 py-2"
                      data-testid={`price-${entry.id}`}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-sm text-ink-100">{entry.label}</span>
                          {entry.estimated && (
                            <span className="ml-2 text-[11px] text-ink-400">estimate</span>
                          )}
                          {override && (
                            <span className="ml-2 text-[11px] text-clay-400">yours</span>
                          )}
                          <span className="block text-[11px] text-ink-400">
                            {entry.estimated ? 'no published source' : entry.source}, {entry.date}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm text-ink-100 tnum">
                            ${shown.low.toFixed(2)} to ${shown.high.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => setEditing(open ? null : entry.id)}
                          >
                            {open ? 'Close' : 'Change'}
                          </button>
                        </div>
                      </div>

                      {open && (
                        <div className="mt-2 rounded-xl border border-ink-800 bg-ink-850 p-3">
                          <div className="grid grid-cols-2 gap-3">
                            <NumberField
                              label="Low"
                              value={shown.low}
                              onChange={(low) => setPriceOverride(entry.id, low, shown.high)}
                              step={0.5}
                            />
                            <NumberField
                              label="High"
                              value={shown.high}
                              onChange={(high) => setPriceOverride(entry.id, shown.low, high)}
                              step={0.5}
                            />
                          </div>
                          {override && (
                            <button
                              type="button"
                              className="btn btn-ghost mt-2 w-full"
                              onClick={() => {
                                clearPriceOverride(entry.id)
                                setEditing(null)
                              }}
                            >
                              Put the guide's price back
                            </button>
                          )}
                          <p className="mt-2 text-xs text-ink-400">
                            {entry.estimated
                              ? 'This one has no published source, so it is a placeholder.'
                              : `The guide says ${entry.source}, read on ${entry.date}.`}
                          </p>
                        </div>
                      )}
                    </div>
                  )
                })}
            </div>
          </div>
        ))}
      </div>

      {overrideCount > 0 && (
        <div className="mt-3">
          <Callout tone="info">
            {overrideCount} of the {PRICE_BOOK.length} prices are yours now. The estimate uses
            yours instead of the guide's.
          </Callout>
        </div>
      )}
    </Card>
  )
}

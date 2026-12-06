import { useState } from 'react'
import { PRICE_BOOK, allPrices, priceFor } from '@/data/prices'
import { useProject } from '@/state/ProjectContext'
import { useI18n } from '@/i18n'
import { priceEntryLabel, priceGroupLabel } from '@/i18n/engineDisplay'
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
  const { t } = useI18n()
  const [editing, setEditing] = useState<string | null>(null)

  const groups = [...new Set(allPrices().map((p) => p.group))]

  return (
    <Card
      title={t('priceGuideTitle')}
      action={
        overrideCount > 0 ? (
          <button type="button" className="btn btn-ghost" onClick={resetAllOverrides}>
            {t('putGuideBackBtn')}
          </button>
        ) : (
          <Badge tone="neutral">{t('entriesCountBadge', { count: PRICE_BOOK.length })}</Badge>
        )
      }
    >
      <p className="text-xs leading-relaxed text-ink-400">{t('priceGuideIntro')}</p>

      <div className="mt-3 space-y-4">
        {groups.map((group) => (
          <div key={group}>
            <span className="label mb-0">{priceGroupLabel(group, t)}</span>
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
                      key={open ? `${entry.id}-open` : entry.id}
                      className="border-b border-ink-800/70 py-2"
                      data-testid={`price-${entry.id}`}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-sm text-ink-100">
                            {priceEntryLabel(entry.id, entry.label, t)}
                          </span>
                          {entry.estimated && (
                            <span className="ms-2 text-[11px] text-ink-400">{t('estimateTag')}</span>
                          )}
                          {override && (
                            <span className="ms-2 text-[11px] text-clay-400">{t('yoursTag')}</span>
                          )}
                          <span className="block text-[11px] text-ink-400">
                            {entry.estimated ? t('noPublishedSourceText') : entry.source}, {entry.date}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm text-ink-100 tnum">
                            {t('priceRangeText', {
                              low: shown.low.toFixed(2),
                              high: shown.high.toFixed(2),
                            })}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => setEditing(open ? null : entry.id)}
                          >
                            {open ? t('closeBtn') : t('changeBtn')}
                          </button>
                        </div>
                      </div>

                      {open && (
                        <div className="mt-2 rounded-xl border border-ink-800 bg-ink-850 p-3">
                          <div className="grid grid-cols-2 gap-3">
                            <NumberField
                              label={t('lowLabel')}
                              value={shown.low}
                              onChange={(low) => setPriceOverride(entry.id, low, shown.high)}
                              step={0.5}
                            />
                            <NumberField
                              label={t('highLabel')}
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
                              {t('putEntryPriceBackBtn')}
                            </button>
                          )}
                          <p className="mt-2 text-xs text-ink-400">
                            {entry.estimated
                              ? t('pricePlaceholderNote')
                              : t('priceSourceNote', { source: entry.source, date: entry.date })}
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
            {t('priceOverridesSummary', { overrideCount, total: PRICE_BOOK.length })}
          </Callout>
        </div>
      )}
    </Card>
  )
}

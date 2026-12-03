import { useEffect, useRef, useState } from 'react'
import { formatInches, formatLength } from '@/engine'
import { TILE_PRESETS } from '@/engine/tiles'
import { useProject } from '@/state/ProjectContext'
import { useAuth } from '@/auth/AuthContext'
import { preparePhoto } from '@/lib/photo'
import { catalogueForModel, DESIGN_NAMES } from '@/data/designs'
import {
  cloudDesign,
  cloudIdentify,
  cloudMeasure,
  cloudRender,
  SCALE_REFERENCES,
  type DesignProposal,
  type RoomReading,
  type TileReading,
} from '@/lib/ai'
import { useI18n } from '@/i18n'
import { knownLengthLabel, patternName } from '@/i18n/engineDisplay'
import { Badge, Callout, Card, SelectField } from '@/components/ui'
import { buyStudio, connectStore, restoreStudio, studioProduct } from '@/lib/billing/verify'

/**
 * The AI Studio.
 *
 * Four things a model can do that a calculator cannot: measure a room from a
 * photograph, identify a tile from a photograph, propose three complete
 * designs, and draw the room with the tile in it.
 *
 * Every photograph needs something in it of a known size, because a photograph
 * cannot give scale on its own. The app asks for one and says why.
 */
export function StudioPage({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { project, result, updateArea, updateTile, addTile } = useProject()
  const { user, flavor, entitlement, refreshEntitlement } = useAuth()
  const { t } = useI18n()

  const [roomPhoto, setRoomPhoto] = useState<string>('')
  const [tilePhoto, setTilePhoto] = useState<string>('')
  const [reference, setReference] = useState(SCALE_REFERENCES[0].id)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [product, setProduct] = useState<{ price: string } | null>(null)

  const [reading, setReading] = useState<RoomReading | null>(null)
  const [tileReading, setTileReading] = useState<TileReading | null>(null)
  const [brief, setBrief] = useState('')
  const [proposals, setProposals] = useState<DesignProposal[]>([])
  const [renderUrl, setRenderUrl] = useState<string>('')

  const roomFile = useRef<HTMLInputElement>(null)
  const tileFile = useRef<HTMLInputElement>(null)

  const area = project.areas[0]
  const refMm = SCALE_REFERENCES.find((r) => r.id === reference)?.mm ?? 762
  const refLabel = SCALE_REFERENCES.find((r) => r.id === reference)?.label ?? 'something'

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const ready = await connectStore()
      if (!ready || cancelled) return
      const found = await studioProduct()
      if (cancelled) return
      setProduct(found ? { price: found.price } : null)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const buy = async () => {
    setBusy('buy')
    setError('')
    setNotice('')
    try {
      await buyStudio()
      setNotice(t('studioYoursNotice'))
      await refreshEntitlement()
    } catch (e) {
      setError(e instanceof Error ? e.message : t('purchaseFailedErr'))
    } finally {
      setBusy('')
    }
  }

  const restore = async () => {
    setBusy('restore')
    setError('')
    setNotice('')
    try {
      const found = await restoreStudio()
      if (found) {
        setNotice(t('studioYoursNotice'))
        await refreshEntitlement()
      } else {
        setNotice(t('purchaseNotFoundNotice'))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('purchaseLookupFailedErr'))
    } finally {
      setBusy('')
    }
  }

  const takePhoto = async (file: File) => {
    try {
      const photo = await preparePhoto(file)
      return photo.dataUrl
    } catch {
      setError(t('cameraPhotoError'))
      return ''
    }
  }

  const measure = async () => {
    if (!roomPhoto) {
      setError(t('takeRoomPhotoFirstErr'))
      return
    }
    setBusy('measure')
    setError('')
    setNotice('')
    try {
      const found = await cloudMeasure.measure({
        imageBase64: roomPhoto,
        referenceMm: refMm,
        reference: refLabel,
      })
      setReading(found)
      if (found.lengthMm > 0 && found.widthMm > 0 && area) {
        updateArea(area.id, { lengthMm: found.lengthMm, widthMm: found.widthMm })
        setNotice(t('roomFilledNotice'))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('roomMeasureFailedErr'))
    } finally {
      setBusy('')
    }
  }

  const identify = async () => {
    if (!tilePhoto) {
      setError(t('takeTilePhotoFirstErr'))
      return
    }
    setBusy('identify')
    setError('')
    setNotice('')
    try {
      const found = await cloudIdentify.identify({
        imageBase64: tilePhoto,
        referenceMm: refMm,
        reference: refLabel,
      })
      setTileReading(found)
      if (found.lengthMm > 0 && found.widthMm > 0 && area) {
        const tile = project.tiles.find((item) => item.id === area.tileId)
        if (tile) {
          updateTile(tile.id, { lengthMm: found.lengthMm, widthMm: found.widthMm })
          setNotice(t('tileFilledNotice'))
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('tileIdentifyFailedErr'))
    } finally {
      setBusy('')
    }
  }

  const design = async () => {
    if (brief.trim().length < 5) {
      setError(t('briefTooShortErr'))
      return
    }
    setBusy('design')
    setError('')
    setNotice('')
    try {
      const answer = await cloudDesign.design({
        imageBase64: roomPhoto || undefined,
        brief: brief.trim(),
        roomLengthMm: area?.lengthMm ?? 0,
        roomWidthMm: area?.widthMm ?? 0,
        catalogue: catalogueForModel(project.units),
      })
      setProposals(answer.proposals)
      if (answer.notes) setNotice(answer.notes)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('designsFailedErr'))
    } finally {
      setBusy('')
    }
  }

  const applyProposal = (proposal: DesignProposal) => {
    if (!area) return
    const existingTile = project.tiles.find((item) => item.id === proposal.tileId)
    const targetTileId = existingTile ? existingTile.id : `tile-${proposal.tileId}`

    if (!existingTile) {
      const preset = TILE_PRESETS.find((p) => p.id === proposal.tileId)
      const tile = {
        id: targetTileId,
        name: preset?.name ?? proposal.tileId,
        lengthMm: preset?.lengthMm ?? 304.8,
        widthMm: preset?.widthMm ?? 304.8,
        thicknessMm: preset?.thicknessMm ?? 9.5,
        material: 'porcelain' as const,
        finish: 'matte' as const,
        tilesPerBox: preset?.tilesPerBox ?? 8,
        designId: preset?.designId ?? 'stone',
        priceId: 'tile.porcelain',
        groutColor: proposal.groutColor,
        groutWidthMm: proposal.groutWidthMm,
      }
      addTile(tile)
    } else {
      updateTile(existingTile.id, {
        groutColor: proposal.groutColor,
        groutWidthMm: proposal.groutWidthMm,
      })
    }

    updateArea(area.id, { tileId: targetTileId, patternId: proposal.patternId as never })
    setNotice(t('proposalAppliedNotice', { name: proposal.name }))
    onNavigate('calculator')
  }

  const render = async () => {
    if (!roomPhoto) {
      setError(t('renderNeedsPhotoErr'))
      return
    }
    if (!entitlement.render) {
      setError(t('renderUnavailableErr'))
      return
    }
    setBusy('render')
    setError('')
    setNotice('')
    try {
      const tile = project.tiles.find((item) => item.id === area?.tileId)
      const preset = TILE_PRESETS.find((p) => p.id === tile?.id)
      const picture = await cloudRender.render({
        roomImageBase64: roomPhoto,
        tileDescription: `${preset?.name ?? 'the tile you chose'}, which looks like ${
          DESIGN_NAMES[tile?.designId ?? 'plain'] ?? 'a plain colour'
        }`,
        pattern: area?.patternId ?? 'stack',
        groutColor: tile?.groutColor ?? '#cfc8ba',
        groutWidthMm: tile?.groutWidthMm ?? 3.175,
      })
      setRenderUrl(picture?.dataUrl ?? '')
      if (!picture) setError(t('renderRetryErr'))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('renderFailedErr'))
    } finally {
      setBusy('')
    }
  }

  if (flavor === 'foss') {
    return (
      <Card title={t('studioTitle')}>
        <Callout tone="info" title={t('fossEditionTitle')}>
          {t('studioFossBody')}
        </Callout>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={() => onNavigate('calculator')}
        >
          {t('backToCalculatorBtn')}
        </button>
      </Card>
    )
  }

  if (!entitlement.cloudAI) {
    return (
      <Card title={t('studioTitle')}>
        <Callout tone="info" title={t('studioSubscribersTitle')}>
          {t('studioSubscribersBody')}
        </Callout>
        <p className="mt-3 text-xs leading-relaxed text-ink-400">{t('studioSubscribersNote')}</p>
        {user ? (
          <>
            <button
              type="button"
              className="btn btn-primary mt-3 w-full"
              onClick={buy}
              disabled={busy === 'buy' || !product}
            >
              {busy === 'buy'
                ? t('openingStoreBtn')
                : `${t('buyStudioBtn')}${product?.price ? ` — ${product.price}` : ''}`}
            </button>
            {error && <p className="mt-2 text-sm text-alert-400">{error}</p>}
            {notice && <p className="mt-2 text-sm text-ink-300">{notice}</p>}
            <button
              type="button"
              className="btn btn-ghost mt-2 w-full"
              onClick={restore}
              disabled={busy === 'restore'}
            >
              {busy === 'restore' ? t('lookingBtn') : t('restorePurchasesBtn')}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-ghost mt-3 w-full"
            onClick={() => onNavigate('login')}
          >
            {t('signInLinkPurchasesBtn')}
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          data-testid="view-studio-plans"
          onClick={() => onNavigate('subscription')}
        >
          {t('viewStudioProPlansBtn')}
        </button>
        <button
          type="button"
          className="btn btn-ghost mt-3 w-full"
          onClick={() => onNavigate('calculator')}
        >
          {t('backToCalculatorBtn')}
        </button>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <Card title={t('studioTitle')}>
        <p className="text-xs leading-relaxed text-ink-400">
          {t('studioIntroPrefix')}
          {user ? '' : t('studioIntroGuestSuffix')}.
        </p>
        {error && (
          <div className="mt-3">
            <Callout tone="error">{error}</Callout>
          </div>
        )}
        {notice && (
          <div className="mt-3">
            <Callout tone="good">{notice}</Callout>
          </div>
        )}
      </Card>

      <Card title={t('photoOfRoomTitle')}>
        <input
          ref={roomFile}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          data-testid="room-photo-input"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            const url = await takePhoto(file)
            if (url) setRoomPhoto(url)
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => roomFile.current?.click()}
          >
            {roomPhoto ? t('takeAnotherPhotoBtn') : t('takePhotoOfRoomBtn')}
          </button>
          {roomPhoto && (
            <img
              src={roomPhoto}
              alt={t('theRoomAlt')}
              className="h-16 w-24 rounded-lg border border-ink-700 object-cover"
            />
          )}
        </div>
        <div className="mt-3">
          <SelectField
            label={t('knownSizeInPictureLabel')}
            value={reference}
            onChange={setReference}
            options={SCALE_REFERENCES.map((r) => ({
              value: r.id,
              label: `${knownLengthLabel(r.id, r.label, t)} (${r.mm} mm)`,
            }))}
            hint={t('knownSizeInPictureHint')}
          />
        </div>
      </Card>

      <Card
        title={t('measureRoomCardTitle')}
        action={busy === 'measure' ? <Badge tone="neutral">{t('workingBadge')}</Badge> : undefined}
      >
        <p className="text-xs leading-relaxed text-ink-400">{t('measureRoomCardDesc')}</p>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={measure}
          disabled={busy !== '' || !roomPhoto}
          data-testid="measure-room"
        >
          {t('measureItBtn')}
        </button>
        {reading && (
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">{t('lengthLabel')}</span>
              <span className="text-ink-100 tnum">
                {reading.lengthMm > 0 ? formatLength(reading.lengthMm, project.units) : t('notSureLabel')}
              </span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">{t('widthLabel')}</span>
              <span className="text-ink-100 tnum">
                {reading.widthMm > 0 ? formatLength(reading.widthMm, project.units) : t('notSureLabel')}
              </span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">{t('heightLabel')}</span>
              <span className="text-ink-100 tnum">
                {reading.heightMm > 0 ? formatLength(reading.heightMm, project.units) : t('notSureLabel')}
              </span>
            </div>
            {reading.openings.map((o, i) => (
              <div
                key={i}
                className="flex justify-between border-b border-ink-800/70 py-1"
              >
                <span className="text-ink-400">{o.name}</span>
                <span dir="ltr" className="text-ink-100 tnum">
                  {Math.round(o.widthMm)} x {Math.round(o.heightMm)} mm
                </span>
              </div>
            ))}
            <p className="text-xs text-ink-400">{reading.notes}</p>
          </div>
        )}
      </Card>

      <Card
        title={t('identifyTileCardTitle')}
        action={busy === 'identify' ? <Badge tone="neutral">{t('workingBadge')}</Badge> : undefined}
      >
        <p className="text-xs leading-relaxed text-ink-400">{t('identifyTileCardDesc')}</p>
        <input
          ref={tileFile}
          type="file"
          accept="image/*"
          className="hidden"
          data-testid="tile-photo-input"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            const url = await takePhoto(file)
            if (url) setTilePhoto(url)
          }}
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => tileFile.current?.click()}
          >
            {tilePhoto ? t('takeAnotherPhotoBtn') : t('takePhotoOfTileBtn')}
          </button>
          {tilePhoto && (
            <img
              src={tilePhoto}
              alt={t('theTileAlt')}
              className="h-16 w-24 rounded-lg border border-ink-700 object-cover"
            />
          )}
        </div>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={identify}
          disabled={busy !== '' || !tilePhoto}
          data-testid="identify-tile"
        >
          {t('identifyItBtn')}
        </button>
        {tileReading && (
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">{t('sizeLabel')}</span>
              <span dir="ltr" className="text-ink-100 tnum">
                {tileReading.lengthMm > 0
                  ? `${formatInches(tileReading.lengthMm, project.units, { withUnit: false })}" x ${formatInches(
                      tileReading.widthMm,
                      project.units,
                      { withUnit: false },
                    )}"`
                  : t('notSureLabel')}
              </span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">{t('materialLabel')}</span>
              <span className="text-ink-100">{tileReading.material || t('notSureLabel')}</span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">{t('finishLabel')}</span>
              <span className="text-ink-100">{tileReading.finish || t('notSureLabel')}</span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">{t('nominalSizeLabel')}</span>
              <span className="text-ink-100">
                {tileReading.isNominal ? t('yesLabel') : t('noSmallerLabel')}
              </span>
            </div>
            <p className="text-xs text-ink-400">{tileReading.notes}</p>
          </div>
        )}
      </Card>

      <Card
        title={t('threeDesignsTitle')}
        action={busy === 'design' ? <Badge tone="neutral">{t('workingBadge')}</Badge> : undefined}
      >
        <p className="text-xs leading-relaxed text-ink-400">{t('threeDesignsDesc')}</p>
        <textarea
          className="field mt-3 min-h-20"
          placeholder={t('designBriefPlaceholder')}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          data-testid="design-brief"
        />
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={design}
          disabled={busy !== ''}
          data-testid="make-designs"
        >
          {t('proposeThreeBtn')}
        </button>

        {proposals.length > 0 && (
          <div className="mt-3 space-y-2">
            {proposals.map((proposal, i) => (
              <div
                key={i}
                className="rounded-xl border border-ink-700 bg-ink-850 p-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-ink-100">{proposal.name}</span>
                  <Badge tone="neutral">
                    {patternName(proposal.patternId as never, proposal.patternId.replace('-', ' '), t)}
                  </Badge>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  {proposal.palette.slice(0, 4).map((colour, j) => (
                    <span
                      key={j}
                      className="h-4 w-4 rounded border border-ink-700"
                      style={{ background: colour }}
                      title={colour}
                    />
                  ))}
                  <span
                    className="h-4 w-4 rounded border border-ink-700"
                    style={{ background: proposal.groutColor }}
                    title={proposal.groutColor}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-300">{proposal.whyItWorks}</p>
                <button
                  type="button"
                  className="btn btn-ghost mt-2 w-full"
                  onClick={() => applyProposal(proposal)}
                >
                  {t('useThisBtn')}
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card
        title={t('seeRoomWithTileTitle')}
        action={busy === 'render' ? <Badge tone="neutral">{t('workingBadge')}</Badge> : undefined}
      >
        <p className="text-xs leading-relaxed text-ink-400">{t('seeRoomWithTileDesc')}</p>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={render}
          disabled={busy !== '' || !roomPhoto}
          data-testid="render-room"
        >
          {t('drawItBtn')}
        </button>
        {renderUrl && (
          <img
            src={renderUrl}
            alt={t('renderedRoomAlt')}
            className="mt-3 w-full rounded-lg border border-ink-700"
            data-testid="render-picture"
          />
        )}
        {result.totals.tiles > 0 && (
          <p className="mt-3 text-xs text-ink-400">
            {t('renderCountNote', { tiles: result.totals.tiles, boxes: result.totals.boxes })}
          </p>
        )}
      </Card>

      <Card title={t('calcUnderItTitle')}>
        <p className="text-xs leading-relaxed text-ink-400">{t('studioUnderItBody')}</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('materials')}
          >
            {t('goToMaterialsBtn')}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('advisor')}
            data-testid="go-to-advisor"
          >
            {t('askAdvisorBtn')}
          </button>
        </div>
      </Card>
    </div>
  )
}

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

  // ---- the store ----
  //
  // The price is read when the page opens, so the button can say what it
  // costs before it is pressed.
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

  /**
   * Buy the Studio.
   *
   * The purchase is made in the store, and then the server is told about it.
   * The server checks it with Google, and only then does the Studio open.
   */
  const buy = async () => {
    setBusy('buy')
    setError('')
    setNotice('')
    try {
      await buyStudio()
      setNotice('The Studio is yours. Thank you.')
      await refreshEntitlement()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The purchase did not go through.')
    } finally {
      setBusy('')
    }
  }

  /**
   * Give back a purchase made before.
   *
   * The purchase follows the account, so a phone that has never seen it can
   * still find it.
   */
  const restore = async () => {
    setBusy('restore')
    setError('')
    setNotice('')
    try {
      const found = await restoreStudio()
      if (found) {
        setNotice('The Studio is yours. Thank you.')
        await refreshEntitlement()
      } else {
        setNotice('There is no purchase on this account.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The purchase could not be found.')
    } finally {
      setBusy('')
    }
  }

  const takePhoto = async (file: File) => {
    try {
      const photo = await preparePhoto(file)
      return photo.dataUrl
    } catch {
      setError('That photo could not be read.')
      return ''
    }
  }

  // ---- measure a room ----
  const measure = async () => {
    if (!roomPhoto) {
      setError('Take a photo of the room first.')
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
        setNotice('The room is filled in. Check it before you order.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The room could not be measured.')
    } finally {
      setBusy('')
    }
  }

  // ---- identify a tile ----
  const identify = async () => {
    if (!tilePhoto) {
      setError('Take a photo of the tile first.')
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
        const tile = project.tiles.find((t) => t.id === area.tileId)
        if (tile) {
          updateTile(tile.id, { lengthMm: found.lengthMm, widthMm: found.widthMm })
          setNotice('The tile is filled in. Check it before you order.')
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The tile could not be identified.')
    } finally {
      setBusy('')
    }
  }

  // ---- the design studio ----
  const design = async () => {
    if (brief.trim().length < 5) {
      setError('Say what you want in a sentence or two.')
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
      setError(e instanceof Error ? e.message : 'The designs could not be made.')
    } finally {
      setBusy('')
    }
  }

  const applyProposal = (proposal: DesignProposal) => {
    if (!area) return
    const existingTile = project.tiles.find((t) => t.id === proposal.tileId)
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
    setNotice(`"${proposal.name}" is in the calculator. Check the numbers before you order.`)
    onNavigate('calculator')
  }

  // ---- the render ----
  const render = async () => {
    if (!roomPhoto) {
      setError('The render needs a photo of your room.')
      return
    }
    if (!entitlement.render) {
      setError('The render is not available on this account.')
      return
    }
    setBusy('render')
    setError('')
    setNotice('')
    try {
      const tile = project.tiles.find((t) => t.id === area?.tileId)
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
      if (!picture) setError('The picture could not be drawn. Try again in a moment.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The picture could not be drawn.')
    } finally {
      setBusy('')
    }
  }

  if (flavor === 'foss') {
    return (
      <Card title="The Studio">
        <Callout tone="info" title="Offline FOSS Edition">
          Cloud AI design proposals and room photo rendering are excluded from the offline FOSS
          edition. Use the on-device tile layout calculator, 3D room view, cut lists, and camera
          grout-joint counter anytime without a network connection.
        </Callout>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={() => onNavigate('calculator')}
        >
          Back to the calculator
        </button>
      </Card>
    )
  }

  if (!entitlement.cloudAI) {
    return (
      <Card title="The Studio">
        <Callout tone="info" title="The Studio is for subscribers">
          The design studio, the photorealistic render and the advisor are included in Studio Pro.
          The calculator, the drawing, the printable sheet and the counting the phone does
          itself are free, and they stay free.
        </Callout>
        <p className="mt-3 text-xs leading-relaxed text-ink-400">
          Choose Monthly, Yearly, or a single Lifetime Studio unlock on Google Play.
        </p>
        {user ? (
          <>
            <button
              type="button"
              className="btn btn-primary mt-3 w-full"
              onClick={buy}
              disabled={busy === 'buy' || !product}
            >
              {busy === 'buy'
                ? 'Opening the store...'
                : `Buy the Studio${product?.price ? ` — ${product.price}` : ''}`}
            </button>
            {error && <p className="mt-2 text-sm text-alert-400">{error}</p>}
            {notice && <p className="mt-2 text-sm text-ink-300">{notice}</p>}
            <button
              type="button"
              className="btn btn-ghost mt-2 w-full"
              onClick={restore}
              disabled={busy === 'restore'}
            >
              {busy === 'restore' ? 'Looking...' : 'Restore purchases'}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-ghost mt-3 w-full"
            onClick={() => onNavigate('login')}
          >
            Sign in to link purchases across devices
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          data-testid="view-studio-plans"
          onClick={() => onNavigate('subscription')}
        >
          View Studio Pro plans
        </button>
        <button
          type="button"
          className="btn btn-ghost mt-3 w-full"
          onClick={() => onNavigate('calculator')}
        >
          Back to the calculator
        </button>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <Card title="The Studio">
        <p className="text-xs leading-relaxed text-ink-400">
          A photograph cannot give scale on its own, so every tool here asks how long one thing
          in the picture is. Nothing here needs an account
          {user ? '' : ', so you can use it straight away'}.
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

      <Card title="A photo of the room">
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
            {roomPhoto ? 'Take another photo' : 'Take a photo of the room'}
          </button>
          {roomPhoto && (
            <img
              src={roomPhoto}
              alt="The room"
              className="h-16 w-24 rounded-lg border border-ink-700 object-cover"
            />
          )}
        </div>
        <div className="mt-3">
          <SelectField
            label="What is the known size in the picture?"
            value={reference}
            onChange={setReference}
            options={SCALE_REFERENCES.map((r) => ({
              value: r.id,
              label: `${r.label} (${r.mm} mm)`,
            }))}
            hint="Pick the thing you can see and know how big it is."
          />
        </div>
      </Card>

      <Card
        title="Measure the room"
        action={busy === 'measure' ? <Badge tone="neutral">working</Badge> : undefined}
      >
        <p className="text-xs leading-relaxed text-ink-400">
          The room's length, width and height, and the doors and windows it can see.
        </p>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={measure}
          disabled={busy !== '' || !roomPhoto}
          data-testid="measure-room"
        >
          Measure it
        </button>
        {reading && (
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">Length</span>
              <span className="text-ink-100 tnum">
                {reading.lengthMm > 0 ? formatLength(reading.lengthMm, project.units) : 'not sure'}
              </span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">Width</span>
              <span className="text-ink-100 tnum">
                {reading.widthMm > 0 ? formatLength(reading.widthMm, project.units) : 'not sure'}
              </span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">Height</span>
              <span className="text-ink-100 tnum">
                {reading.heightMm > 0 ? formatLength(reading.heightMm, project.units) : 'not sure'}
              </span>
            </div>
            {reading.openings.map((o, i) => (
              <div
                key={i}
                className="flex justify-between border-b border-ink-800/70 py-1"
              >
                <span className="text-ink-400">{o.name}</span>
                <span className="text-ink-100 tnum">
                  {Math.round(o.widthMm)} x {Math.round(o.heightMm)} mm
                </span>
              </div>
            ))}
            <p className="text-xs text-ink-400">{reading.notes}</p>
          </div>
        )}
      </Card>

      <Card
        title="Identify the tile"
        action={busy === 'identify' ? <Badge tone="neutral">working</Badge> : undefined}
      >
        <p className="text-xs leading-relaxed text-ink-400">
          The real size of a tile, which is usually a little under the size it was sold as.
        </p>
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
            {tilePhoto ? 'Take another photo' : 'Take a photo of the tile'}
          </button>
          {tilePhoto && (
            <img
              src={tilePhoto}
              alt="The tile"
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
          Identify it
        </button>
        {tileReading && (
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">Size</span>
              <span className="text-ink-100 tnum">
                {tileReading.lengthMm > 0
                  ? `${formatInches(tileReading.lengthMm, project.units, { withUnit: false })}" x ${formatInches(
                      tileReading.widthMm,
                      project.units,
                      { withUnit: false },
                    )}"`
                  : 'not sure'}
              </span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">Material</span>
              <span className="text-ink-100">{tileReading.material || 'not sure'}</span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">Finish</span>
              <span className="text-ink-100">{tileReading.finish || 'not sure'}</span>
            </div>
            <div className="flex justify-between border-b border-ink-800/70 py-1">
              <span className="text-ink-400">The size it was sold as</span>
              <span className="text-ink-100">
                {tileReading.isNominal ? 'yes' : 'no, it is smaller'}
              </span>
            </div>
            <p className="text-xs text-ink-400">{tileReading.notes}</p>
          </div>
        )}
      </Card>

      <Card
        title="Three designs"
        action={busy === 'design' ? <Badge tone="neutral">working</Badge> : undefined}
      >
        <p className="text-xs leading-relaxed text-ink-400">
          Say what you want and three complete designs come back, each one a tile the app can lay.
        </p>
        <textarea
          className="field mt-3 min-h-20"
          placeholder="Warm and modern, and it has to hide dirt."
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
          Propose three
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
                  <Badge tone="neutral">{proposal.patternId.replace('-', ' ')}</Badge>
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
                    title={`grout ${proposal.groutColor}`}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-300">{proposal.whyItWorks}</p>
                <button
                  type="button"
                  className="btn btn-ghost mt-2 w-full"
                  onClick={() => applyProposal(proposal)}
                >
                  Use this
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card
        title="See the room with the tile in it"
        action={busy === 'render' ? <Badge tone="neutral">working</Badge> : undefined}
      >
        <p className="text-xs leading-relaxed text-ink-400">
          Your photo of the room, with the floor you chose drawn in. It is a picture the model
          made, so check it against the drawing before you order.
        </p>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={render}
          disabled={busy !== '' || !roomPhoto}
          data-testid="render-room"
        >
          Draw it
        </button>
        {renderUrl && (
          <img
            src={renderUrl}
            alt="The room with the new floor"
            className="mt-3 w-full rounded-lg border border-ink-700"
            data-testid="render-picture"
          />
        )}
        {result.totals.tiles > 0 && (
          <p className="mt-3 text-xs text-ink-400">
            The app says {result.totals.tiles} tiles in {result.totals.boxes} boxes. The
            picture is what it might look like, not what will be ordered.
          </p>
        )}
      </Card>

      <Card title="Under it">
        <p className="text-xs leading-relaxed text-ink-400">
          The waterproofing and the underlayment are set on the materials screen, because they
          are a job rather than a room.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('materials')}
          >
            Go to the materials
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('advisor')}
            data-testid="go-to-advisor"
          >
            Ask the advisor
          </button>
        </div>
      </Card>
    </div>
  )
}

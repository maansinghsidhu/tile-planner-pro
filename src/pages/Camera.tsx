import { useRef, useState } from 'react'
import { formatInches, formatLength } from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { useAuth } from '@/auth/AuthContext'
import { preparePhoto } from '@/lib/photo'
import { countTiles, type TileCount } from '@/lib/tileCount'
import { confidencePercent, KNOWN_LENGTHS, lengthFromCount, sizeFromCount } from '@/lib/scale'
import { cloudIdentify, cloudMeasure } from '@/lib/ai'
import { Badge, Callout, Card, NumberField, SelectField } from '@/components/ui'

/**
 * The camera.
 *
 * Two ways to get the size of a room out of a photograph. The phone counts
 * the joints itself, which is free and works with no signal, and the AI looks
 * at it, which is quicker but costs a model call.
 *
 * Neither one can give scale on its own, so both ask how long something in
 * the picture is. The user confirms whatever comes back.
 */
export function CameraPage({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { project, updateArea, updateTile } = useProject()
  const { flavor, entitlement } = useAuth()

  const [photo, setPhoto] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [count, setCount] = useState<TileCount | null>(null)
  const [knownId, setKnownId] = useState(KNOWN_LENGTHS[0].id)
  const [tilesAcrossKnown, setTilesAcrossKnown] = useState(3)
  const [tilesAlongRoom, setTilesAlongRoom] = useState(0)
  const [tileMm, setTileMm] = useState(0)

  const [aiLengthMm, setAiLengthMm] = useState(0)
  const [aiWidthMm, setAiWidthMm] = useState(0)

  const fileRef = useRef<HTMLInputElement>(null)
  const area = project.areas[0]
  const known = KNOWN_LENGTHS.find((k) => k.id === knownId) ?? KNOWN_LENGTHS[0]

  const takePhoto = async (file: File) => {
    setBusy('photo')
    setError('')
    setNotice('')
    try {
      const prepared = await preparePhoto(file)
      setPhoto(prepared.dataUrl)
      // Count the joints on the phone, straight away.
      const image = await loadPixels(prepared.dataUrl)
      if (image) {
        const found = countTiles(image)
        setCount(found)
        setTilesAcrossKnown(found.lines > 0 ? Math.max(1, found.lines) : 3)
        setNotice(
          found.lines > 0
            ? `The phone can see ${found.lines} joints in the picture.`
            : 'The phone could not find the joints in this picture. Try a straight-on photo with more light.',
        )
      }
    } catch {
      setError('That photo could not be read.')
    } finally {
      setBusy('')
    }
  }

  // ---- the phone's way ----
  const workOutTheTile = () => {
    const size = sizeFromCount(known.mm, tilesAcrossKnown)
    if (size <= 0) {
      setError('Say how many tiles the known length spans.')
      return
    }
    setTileMm(size)
    setError('')
  }

  const useTheTile = () => {
    if (tileMm <= 0) {
      setError('Work out the size of the tile first.')
      return
    }
    const tile = project.tiles.find((t) => t.id === area?.tileId)
    if (tile) updateTile(tile.id, { lengthMm: tileMm, widthMm: tileMm })

    const length = lengthFromCount(tileMm, tilesAlongRoom)
    if (area && length > 0) {
      updateArea(area.id, { lengthMm: length })
      setNotice(
        `The room is ${Math.round(length)} mm long and the tile is ${Math.round(tileMm)} mm. Check it before you order.`,
      )
    } else {
      setNotice(`The tile is ${Math.round(tileMm)} mm. Check it before you order.`)
    }
  }

  // ---- the AI's way ----
  const askTheAi = async () => {
    if (!photo) {
      setError('Take a photo first.')
      return
    }
    setBusy('ai')
    setError('')
    setNotice('')
    try {
      const room = await cloudMeasure.measure({
        imageBase64: photo,
        referenceMm: known.mm,
        reference: known.label,
      })
      setAiLengthMm(room.lengthMm)
      setAiWidthMm(room.widthMm)
      if (room.lengthMm > 0 && area) {
        updateArea(area.id, { lengthMm: room.lengthMm, widthMm: room.widthMm })
        setNotice(`The room is ${Math.round(room.lengthMm)} by ${Math.round(room.widthMm)} mm.`)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The AI could not be reached.')
    } finally {
      setBusy('')
    }
  }

  const identifyTheTile = async () => {
    if (!photo) {
      setError('Take a photo first.')
      return
    }
    setBusy('ai')
    setError('')
    try {
      const tile = await cloudIdentify.identify({
        imageBase64: photo,
        referenceMm: known.mm,
        reference: known.label,
      })
      if (tile.lengthMm > 0) {
        setTileMm(tile.lengthMm)
        const own = project.tiles.find((t) => t.id === area?.tileId)
        if (own) updateTile(own.id, { lengthMm: tile.lengthMm, widthMm: tile.widthMm })
        setNotice(`The tile is ${Math.round(tile.lengthMm)} mm long. Check it before you order.`)
      } else {
        setNotice('The AI could not tell the size of that tile.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The AI could not be reached.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="space-y-3">
      <Card title="The camera">
        <p className="text-xs leading-relaxed text-ink-400">
          A photograph cannot give scale on its own, so everything here asks how long one
          thing in the picture is. The phone counts the joints itself, which is free and works
          with no signal. The AI looks at it, which is quicker.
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

      <Card title="A photo">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          data-testid="camera-photo-input"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void takePhoto(file)
          }}
        />
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => fileRef.current?.click()}
            disabled={busy !== ''}
          >
            {photo ? 'Take another photo' : 'Take a photo'}
          </button>
          {busy === 'photo' && <Badge tone="neutral">working</Badge>}
        </div>
        {photo && (
          <img
            src={photo}
            alt="The room"
            className="mt-3 max-h-80 w-full rounded-lg border border-ink-700 object-contain"
            data-testid="camera-photo"
          />
        )}

        <div className="mt-3">
          <SelectField
            label="What do you know the size of?"
            value={knownId}
            onChange={setKnownId}
            options={KNOWN_LENGTHS.map((k) => ({
              value: k.id,
              label: `${k.label} (${k.mm} mm)`,
            }))}
          />
        </div>
      </Card>

      <Card
        title="Count it on this phone"
        action={
          count && count.lines > 0 ? (
            <Badge tone={count.confidence > 0.6 ? 'good' : 'warn'}>
              {confidencePercent(count.confidence)}% sure
            </Badge>
          ) : undefined
        }
      >
        {count && count.lines > 0 ? (
          <>
            <p className="text-sm text-ink-300">
              The phone can see <span className="font-semibold text-ink-100">{count.lines}</span>{' '}
              joints, about{' '}
              <span className="font-semibold text-ink-100">{Math.round(count.spacingPx)}</span>{' '}
              pixels apart.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NumberField
                label={`How many tiles does the ${known.label.toLowerCase()} span?`}
                value={tilesAcrossKnown}
                onChange={setTilesAcrossKnown}
                min={1}
                step={1}
              />
              <NumberField
                label="So one tile is (mm)"
                value={Math.round(tileMm)}
                onChange={setTileMm}
                min={10}
                step={1}
                disabled={tileMm === 0}
              />
            </div>
            <button type="button" className="btn btn-ghost mt-2 w-full" onClick={workOutTheTile}>
              Work it out
            </button>

            <div className="mt-4">
              <NumberField
                label="How many tiles along the room?"
                value={tilesAlongRoom}
                onChange={setTilesAlongRoom}
                min={0}
                step={1}
                hint="Count the joints along the length of the room. Leave it at zero if you do not know."
              />
            </div>

            <button
              type="button"
              className="btn btn-primary mt-3 w-full"
              onClick={useTheTile}
              data-testid="use-phone-measurement"
            >
              Use this
            </button>
          </>
        ) : (
          <p className="text-sm text-ink-300">
            Take a photo of a tiled floor or wall and the phone will count the joints in it.
          </p>
        )}
      </Card>

      {flavor === 'play' && (
        <Card
          title="Or ask the AI"
          action={busy === 'ai' ? <Badge tone="neutral">working</Badge> : undefined}
        >
          <p className="text-xs leading-relaxed text-ink-400">
            The AI reads the whole picture, so it can find the room's edges and the openings in
            it. It costs a model call and it needs the same known length.
          </p>
          {!entitlement.cloudAI && (
            <div className="mt-3 space-y-2">
              <Callout tone="info" title="Cloud AI is for subscribers">
                On-device joint counting above stays free and offline. Cloud AI room measurement
                and tile identification require Studio Pro.
              </Callout>
              <button
                type="button"
                className="btn btn-primary w-full"
                onClick={() => onNavigate('subscription')}
              >
                View Studio Pro plans
              </button>
            </div>
          )}
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={askTheAi}
              disabled={!entitlement.cloudAI || busy !== '' || !photo}
              data-testid="measure-with-ai"
            >
              Measure the room
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={identifyTheTile}
              disabled={!entitlement.cloudAI || busy !== '' || !photo}
              data-testid="identify-with-ai"
            >
              Identify the tile
            </button>
          </div>
          {aiLengthMm > 0 && (
            <div className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between border-b border-ink-800/70 py-1">
                <span className="text-ink-400">Room length</span>
                <span className="text-ink-100 tnum">{formatLength(aiLengthMm, project.units)}</span>
              </div>
              <div className="flex justify-between border-b border-ink-800/70 py-1">
                <span className="text-ink-400">Room width</span>
                <span className="text-ink-100 tnum">{formatLength(aiWidthMm, project.units)}</span>
              </div>
            </div>
          )}
        </Card>
      )}

      <Card title="What the app has now">
        <div className="space-y-1 text-sm">
          <div className="flex justify-between border-b border-ink-800/70 py-1">
            <span className="text-ink-400">Room</span>
            <span className="text-ink-100 tnum">
              {area ? `${formatLength(area.lengthMm, project.units)} by ${formatLength(area.widthMm, project.units)}` : 'none'}
            </span>
          </div>
          <div className="flex justify-between border-b border-ink-800/70 py-1">
            <span className="text-ink-400">Tile</span>
            <span className="text-ink-100 tnum">
              {project.tiles.find((t) => t.id === area?.tileId)
                ? `${formatInches(
                    project.tiles.find((t) => t.id === area?.tileId)!.lengthMm,
                    project.units,
                    { withUnit: false },
                  )}" x ${formatInches(
                    project.tiles.find((t) => t.id === area?.tileId)!.widthMm,
                    project.units,
                    { withUnit: false },
                  )}"`
                : 'none'}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={() => onNavigate('calculator')}
        >
          Back to the numbers
        </button>
      </Card>
    </div>
  )
}

/**
 * Load a photo into the pixels the counter reads.
 *
 * The picture is scaled down first, because counting the joints only needs to
 * see them and not the detail.
 */
async function loadPixels(dataUrl: string): Promise<{
  width: number
  height: number
  data: Uint8ClampedArray
} | null> {
  const image = new Image()
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('That photo could not be read.'))
    image.src = dataUrl
  })

  const width = 320
  const height = Math.max(1, Math.round((image.height / image.width) * width))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(image, 0, 0, width, height)
  const data = ctx.getImageData(0, 0, width, height)
  return { width, height, data: data.data }
}

import { useRef, useState } from 'react'
import { formatInches, formatLength } from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { useAuth } from '@/auth/AuthContext'
import { preparePhoto } from '@/lib/photo'
import { countTiles, type TileCount } from '@/lib/tileCount'
import { confidencePercent, KNOWN_LENGTHS, lengthFromCount, sizeFromCount } from '@/lib/scale'
import { cloudIdentify, cloudMeasure } from '@/lib/ai'
import { useI18n } from '@/i18n'
import { knownLengthLabel } from '@/i18n/engineDisplay'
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
  const { t } = useI18n()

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
  const knownText = knownLengthLabel(known.id, known.label, t)

  const takePhoto = async (file: File) => {
    setBusy('photo')
    setError('')
    setNotice('')
    try {
      const prepared = await preparePhoto(file)
      setPhoto(prepared.dataUrl)
      const image = await loadPixels(prepared.dataUrl)
      if (image) {
        const found = countTiles(image)
        setCount(found)
        setTilesAcrossKnown(found.lines > 0 ? Math.max(1, found.lines) : 3)
        setNotice(
          found.lines > 0
            ? t('cameraJointsSeenNotice', { lines: found.lines })
            : t('cameraNoJointsNotice'),
        )
      }
    } catch {
      setError(t('cameraPhotoError'))
    } finally {
      setBusy('')
    }
  }

  const workOutTheTile = () => {
    const size = sizeFromCount(known.mm, tilesAcrossKnown)
    if (size <= 0) {
      setError(t('cameraSpanErr'))
      return
    }
    setTileMm(size)
    setError('')
  }

  const useTheTile = () => {
    if (tileMm <= 0) {
      setError(t('cameraTileSizeFirstErr'))
      return
    }
    const tile = project.tiles.find((item) => item.id === area?.tileId)
    if (tile) updateTile(tile.id, { lengthMm: tileMm, widthMm: tileMm })

    const length = lengthFromCount(tileMm, tilesAlongRoom)
    if (area && length > 0) {
      updateArea(area.id, { lengthMm: length })
      setNotice(
        t('cameraRoomAndTileNotice', {
          length: Math.round(length),
          tile: Math.round(tileMm),
        }),
      )
    } else {
      setNotice(t('cameraTileOnlyNotice', { tile: Math.round(tileMm) }))
    }
  }

  const askTheAi = async () => {
    if (!photo) {
      setError(t('cameraTakePhotoFirstErr'))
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
        setNotice(
          t('cameraAiRoomNotice', {
            length: Math.round(room.lengthMm),
            width: Math.round(room.widthMm),
          }),
        )
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('cameraAiFailedErr'))
    } finally {
      setBusy('')
    }
  }

  const identifyTheTile = async () => {
    if (!photo) {
      setError(t('cameraTakePhotoFirstErr'))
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
        const own = project.tiles.find((item) => item.id === area?.tileId)
        if (own) updateTile(own.id, { lengthMm: tile.lengthMm, widthMm: tile.widthMm })
        setNotice(t('cameraAiTileNotice', { tile: Math.round(tile.lengthMm) }))
      } else {
        setNotice(t('cameraAiTileUnknownNotice'))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('cameraAiFailedErr'))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="space-y-3">
      <Card title={t('cameraTitle')}>
        <p className="text-xs leading-relaxed text-ink-400">{t('cameraIntro')}</p>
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

      <Card title={t('aPhotoTitle')}>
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
            {photo ? t('takeAnotherPhotoBtn') : t('takePhotoBtn')}
          </button>
          {busy === 'photo' && <Badge tone="neutral">{t('workingBadge')}</Badge>}
        </div>
        {photo && (
          <img
            src={photo}
            alt={t('theRoomAlt')}
            className="mt-3 max-h-80 w-full rounded-lg border border-ink-700 object-contain"
            data-testid="camera-photo"
          />
        )}

        <div className="mt-3">
          <SelectField
            label={t('knownSizeLabel')}
            value={knownId}
            onChange={setKnownId}
            options={KNOWN_LENGTHS.map((k) => ({
              value: k.id,
              label: `${knownLengthLabel(k.id, k.label, t)} (${k.mm} mm)`,
            }))}
          />
        </div>
      </Card>

      <Card
        title={t('countOnPhoneTitle')}
        action={
          count && count.lines > 0 ? (
            <Badge tone={count.confidence > 0.6 ? 'good' : 'warn'}>
              {t('confidenceSureBadge', { pct: confidencePercent(count.confidence) })}
            </Badge>
          ) : undefined
        }
      >
        {count && count.lines > 0 ? (
          <>
            <p className="text-sm text-ink-300">
              {t('phoneCanSeePrefix')}
              <span className="font-semibold text-ink-100">{count.lines}</span>
              {t('jointsAboutMiddle')}
              <span className="font-semibold text-ink-100">{Math.round(count.spacingPx)}</span>
              {t('pixelsApartSuffix')}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NumberField
                label={t('tilesSpanQuestion', { label: knownText.toLowerCase() })}
                value={tilesAcrossKnown}
                onChange={setTilesAcrossKnown}
                min={1}
                step={1}
              />
              <NumberField
                label={t('soOneTileIsLabel')}
                value={Math.round(tileMm)}
                onChange={setTileMm}
                min={10}
                step={1}
                disabled={tileMm === 0}
              />
            </div>
            <button type="button" className="btn btn-ghost mt-2 w-full" onClick={workOutTheTile}>
              {t('workItOutBtn')}
            </button>

            <div className="mt-4">
              <NumberField
                label={t('tilesAlongRoomLabel')}
                value={tilesAlongRoom}
                onChange={setTilesAlongRoom}
                min={0}
                step={1}
                hint={t('tilesAlongRoomHint')}
              />
            </div>

            <button
              type="button"
              className="btn btn-primary mt-3 w-full"
              onClick={useTheTile}
              data-testid="use-phone-measurement"
            >
              {t('useThisBtn')}
            </button>
          </>
        ) : (
          <p className="text-sm text-ink-300">{t('cameraEmptyPrompt')}</p>
        )}
      </Card>

      {flavor === 'play' && (
        <Card
          title={t('orAskAiTitle')}
          action={busy === 'ai' ? <Badge tone="neutral">{t('workingBadge')}</Badge> : undefined}
        >
          <p className="text-xs leading-relaxed text-ink-400">{t('orAskAiBody')}</p>
          {!entitlement.cloudAI && (
            <div className="mt-3 space-y-2">
              <Callout tone="info" title={t('cloudAiSubscribersTitle')}>
                {t('cloudAiSubscribersBody')}
              </Callout>
              <button
                type="button"
                className="btn btn-primary w-full"
                onClick={() => onNavigate('subscription')}
              >
                {t('viewStudioProPlansBtn')}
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
              {t('measureRoomBtn')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={identifyTheTile}
              disabled={!entitlement.cloudAI || busy !== '' || !photo}
              data-testid="identify-with-ai"
            >
              {t('identifyTileBtn')}
            </button>
          </div>
          {aiLengthMm > 0 && (
            <div className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between border-b border-ink-800/70 py-1">
                <span className="text-ink-400">{t('roomLengthTitle')}</span>
                <span className="text-ink-100 tnum">{formatLength(aiLengthMm, project.units)}</span>
              </div>
              <div className="flex justify-between border-b border-ink-800/70 py-1">
                <span className="text-ink-400">{t('roomWidthTitle')}</span>
                <span className="text-ink-100 tnum">{formatLength(aiWidthMm, project.units)}</span>
              </div>
            </div>
          )}
        </Card>
      )}

      <Card title={t('whatAppHasNowTitle')}>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between border-b border-ink-800/70 py-1">
            <span className="text-ink-400">{t('roomLabel')}</span>
            <span className="text-ink-100 tnum">
              {area
                ? t('byConnector', {
                    a: formatLength(area.lengthMm, project.units),
                    b: formatLength(area.widthMm, project.units),
                  })
                : t('noneLabel')}
            </span>
          </div>
          <div className="flex justify-between border-b border-ink-800/70 py-1">
            <span className="text-ink-400">{t('tileLabel')}</span>
            <span dir="ltr" className="text-ink-100 tnum">
              {project.tiles.find((item) => item.id === area?.tileId)
                ? `${formatInches(
                    project.tiles.find((item) => item.id === area?.tileId)!.lengthMm,
                    project.units,
                    { withUnit: false },
                  )}" x ${formatInches(
                    project.tiles.find((item) => item.id === area?.tileId)!.widthMm,
                    project.units,
                    { withUnit: false },
                  )}"`
                : t('noneLabel')}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={() => onNavigate('calculator')}
        >
          {t('backToNumbersBtn')}
        </button>
      </Card>
    </div>
  )
}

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

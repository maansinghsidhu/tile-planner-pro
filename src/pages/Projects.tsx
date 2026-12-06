import { useState } from 'react'
import { formatArea } from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { useProjects } from '@/lib/useProjects'
import { saveLocalProject, type SavedProject } from '@/lib/projects'
import { saveCloudProject } from '@/lib/projects'
import { useAuth } from '@/auth/AuthContext'
import { useI18n } from '@/i18n'
import { areaDisplayName, patternName } from '@/i18n/engineDisplay'
import { Callout, Card, TextField } from '@/components/ui'

/**
 * The saved jobs.
 *
 * They live on the device, and in the cloud for a signed-in account, so a
 * job saved on the phone is on the laptop when the account is signed in.
 */
export function ProjectsPage({ onNavigate }: { onNavigate: (r: string) => void }) {
  const { project, result, loadProject } = useProject()
  const { user, flavor } = useAuth()
  const { projects, syncState, syncsToCloud, load, remove, projectLimit, atLimit } = useProjects()
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [notice, setNotice] = useState('')

  const save = async () => {
    if (atLimit) {
      setNotice(t('projectLimitNotice', { limit: projectLimit }))
      return
    }
    const fallbackAreaName = project.areas[0]?.name ? areaDisplayName(project.areas[0].name, t) : ''
    const title = name.trim() || fallbackAreaName || 'Tile job'
    const saved: SavedProject = {
      id: `project-${Date.now().toString(36)}`,
      name: title,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      input: project,
      summary: {
        tiles: result.totals.tiles,
        boxes: result.totals.boxes,
        areaSqm: result.totals.areaSqm,
        costLow: result.totals.tileCostLow,
        costHigh: result.totals.tileCostHigh,
        pattern: project.areas[0]?.patternId ?? 'stack',
      },
    }
    saveLocalProject(saved)
    setName('')
    setNotice(t('savedNotice', { name: title }))
    if (syncsToCloud && user) {
      try {
        await saveCloudProject(user.uid, saved)
      } catch {
        setNotice(t('savedLocalCloudFailNotice', { name: title }))
      }
    }
    await load()
  }

  const load_ = (id: string) => {
    const found = projects.find((p) => p.id === id)
    if (!found) return
    loadProject(found.input)
    setNotice(t('loadedNotice', { name: found.name }))
    onNavigate('calculator')
  }

  return (
    <div className="space-y-3">
      <Card title={t('saveThisJobTitle')}>
        <TextField
          id="project-name-input"
          label={t('areaNameLabel')}
          value={name}
          onChange={setName}
          hint={t('saveNameHint')}
        />
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={save}
          data-testid="save-project"
        >
          {atLimit ? t('atLimitBtn') : t('saveItBtn')}
        </button>
        {notice && (
          <div className="mt-3">
            <Callout tone="warn">{notice}</Callout>
          </div>
        )}
      </Card>

      <Card
        key={`saved-projects-${projects.length}`}
        title={t('savedJobsTitle')}
        action={
          <span className="text-xs text-ink-400">
            {t('onThisDeviceCount', { count: projects.length })}
            {syncsToCloud ? t('andInCloudSuffix') : ''}
          </span>
        }
      >
        {flavor === 'play' && user && !syncsToCloud && (
          <div className="mb-3">
            <Callout tone="info" title={t('cloudSubscribersTitle')}>
              {t('cloudSubscribersBody')}
            </Callout>
          </div>
        )}

        {flavor === 'play' && syncState === 'error' && (
          <div className="mb-3">
            <Callout tone="warn" title={t('cloudUnavailableTitle')}>
              {t('cloudUnavailableBody')}
            </Callout>
          </div>
        )}

        {projects.length === 0 && (
          <p className="text-sm text-ink-300">{t('nothingSavedYet')}</p>
        )}

        <ul className="space-y-2">
          {projects.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-ink-800 bg-ink-850 p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-100">{p.name}</p>
                <p className="text-xs text-ink-400 tnum">
                  {t('qtyTilesInBoxes', { tiles: p.summary.tiles, boxes: p.summary.boxes })} ·{' '}
                  {formatArea(p.summary.areaSqm, p.input?.units ?? project.units)} ·{' '}
                  {patternName(p.summary.pattern, p.summary.pattern.replace('-', ' '), t)}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => load_(p.id)}
                  data-testid={`load-${p.id}`}
                >
                  {t('loadBtn')}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => void remove(p.id)}
                  data-testid={`delete-${p.id}`}
                >
                  {t('deleteBtn')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

import { useState } from 'react'
import { formatArea } from '@/engine'
import { useProject } from '@/state/ProjectContext'
import { useProjects } from '@/lib/useProjects'
import { saveLocalProject, type SavedProject } from '@/lib/projects'
import { saveCloudProject } from '@/lib/projects'
import { useAuth } from '@/auth/AuthContext'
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
  const [name, setName] = useState('')
  const [notice, setNotice] = useState('')

  const save = async () => {
    if (atLimit) {
      setNotice(
        `You have ${projectLimit} projects on this device, which is as many as the free tier keeps. Delete one, or subscribe to keep as many as you like.`,
      )
      return
    }
    const title = name.trim() || project.areas[0]?.name || 'Tile job'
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
    setNotice(`Saved "${title}".`)
    if (syncsToCloud && user) {
      try {
        await saveCloudProject(user.uid, saved)
      } catch {
        setNotice(`Saved "${title}" on this device. The cloud copy could not be written.`)
      }
    }
    await load()
  }

  const load_ = (id: string) => {
    const found = projects.find((p) => p.id === id)
    if (!found) return
    // The project is put back exactly as it was, so the drawing is the same.
    loadProject(found.input)
    setNotice(`Loaded "${found.name}".`)
    onNavigate('calculator')
  }

  return (
    <div className="space-y-3">
      <Card title="Save this job">
        <TextField
          label="Name"
          value={name}
          onChange={setName}
          hint="Leave it empty and it is called after the first surface."
        />
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={save}
          data-testid="save-project"
        >
          {atLimit ? 'At the limit' : 'Save it'}
        </button>
        {notice && (
          <div className="mt-3">
            <Callout tone="warn">{notice}</Callout>
          </div>
        )}
      </Card>

      <Card
        title="Saved jobs"
        action={
          <span className="text-xs text-ink-400">
            {projects.length} on this device{syncsToCloud ? ', and in the cloud' : ''}
          </span>
        }
      >
        {flavor === 'play' && user && !syncsToCloud && (
          <div className="mb-3">
            <Callout tone="info" title="The cloud is for subscribers">
              The jobs below are on this device only. A Studio Pro account syncs projects across
              every device.
            </Callout>
          </div>
        )}

        {flavor === 'play' && syncState === 'error' && (
          <div className="mb-3">
            <Callout tone="warn" title="The cloud is not available">
              The jobs below are the ones on this device. They will go up when the cloud comes
              back.
            </Callout>
          </div>
        )}

        {projects.length === 0 && (
          <p className="text-sm text-ink-300">Nothing saved yet.</p>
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
                  {p.summary.tiles} tiles in {p.summary.boxes} boxes ·{' '}
                  {formatArea(p.summary.areaSqm, p.input?.units ?? project.units)} ·{' '}
                  {p.summary.pattern.replace('-', ' ')}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => load_(p.id)}
                  data-testid={`load-${p.id}`}
                >
                  Load
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => void remove(p.id)}
                  data-testid={`delete-${p.id}`}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

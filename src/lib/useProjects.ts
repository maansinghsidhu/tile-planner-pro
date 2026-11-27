import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import {
  deleteCloudProject,
  deleteLocalProject,
  listCloudProjects,
  listLocalProjects,
  mergeProjects,
  type SavedProject,
} from '@/lib/projects'

/**
 * The user's saved projects.
 *
 * The list lives on the device and, for a signed-in account, in the cloud.
 * The two are merged, newest copy wins, so a project saved on one device
 * shows up on the other.
 */

export type SyncState = 'idle' | 'syncing' | 'error'

export function useProjects() {
  const { user } = useAuth()
  const [projects, setProjects] = useState<SavedProject[]>(() => listLocalProjects())
  const [syncState, setSyncState] = useState<SyncState>(() => (user ? 'syncing' : 'idle'))
  const syncsToCloud = user !== null

  const load = useCallback(async () => {
    if (!syncsToCloud || !user) {
      setProjects(listLocalProjects())
      return
    }
    setSyncState('syncing')
    try {
      const cloud = await listCloudProjects(user.uid)
      setProjects(mergeProjects(listLocalProjects(), cloud))
      setSyncState('idle')
    } catch {
      // The device copy still works. The cloud copy is not available right
      // now, so say so rather than showing a stale list as if it were
      // current.
      setProjects(listLocalProjects())
      setSyncState('error')
    }
  }, [syncsToCloud, user])

  // Pull the cloud copy in the background. The state changes happen in the
  // promise callbacks, so the list renders the device copy straight away.
  useEffect(() => {
    if (!syncsToCloud || !user) return
    let cancelled = false
    listCloudProjects(user.uid)
      .then((cloud) => {
        if (cancelled) return
        setProjects(mergeProjects(listLocalProjects(), cloud))
        setSyncState('idle')
      })
      .catch(() => {
        if (cancelled) return
        setProjects(listLocalProjects())
        setSyncState('error')
      })
    return () => {
      cancelled = true
    }
  }, [syncsToCloud, user])

  const remove = useCallback(
    async (id: string) => {
      deleteLocalProject(id)
      setProjects((prev) => prev.filter((p) => p.id !== id))
      if (!syncsToCloud || !user) return
      try {
        await deleteCloudProject(user.uid, id)
      } catch {
        // Leaving a copy behind in the cloud is better than losing the delete.
      }
    },
    [syncsToCloud, user],
  )

  return { projects, syncState, syncsToCloud, load, remove }
}

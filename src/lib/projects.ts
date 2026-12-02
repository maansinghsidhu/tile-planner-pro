import { backend } from '@backend'
import type { SavedProject, ProjectSummary } from '@/backend/types'

export type { SavedProject, ProjectSummary }

/**
 * The saved projects.
 *
 * The list lives on the device and, for a signed-in account, in the cloud.
 * The two are merged newest-wins, so a project saved on one device shows up
 * on the other, and a project that is only on this device is never thrown
 * away.
 */

const LOCAL_KEY = 'tpp.projects.v1'

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

/** The projects saved on this device, newest first. */
export function listLocalProjects(): SavedProject[] {
  const all = safeParse<SavedProject[]>(localStorage.getItem(LOCAL_KEY)) ?? []
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

/** Keep a project on this device. */
export function saveLocalProject(project: SavedProject): void {
  const all = listLocalProjects().filter((p) => p.id !== project.id)
  all.push(project)
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(all))
  } catch {
    // Storage can be unavailable in private mode, which is not fatal.
  }
}

/** Forget a project on this device. */
export function deleteLocalProject(id: string): void {
  try {
    localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify(listLocalProjects().filter((p) => p.id !== id)),
    )
  } catch {
    // Nothing to do.
  }
}

/** One project on this device. */
export function getLocalProject(id: string): SavedProject | undefined {
  return listLocalProjects().find((p) => p.id === id)
}

/**
 * Combine the projects on this device with the ones in the cloud.
 *
 * The cloud copy wins because it is the one the customer can reach from
 * another device, and it is the copy that was saved most recently. Projects
 * that only exist on this device are kept, so switching devices never throws
 * work away.
 */
export function mergeProjects(local: SavedProject[], cloud: SavedProject[]): SavedProject[] {
  const byId = new Map<string, SavedProject>()
  for (const project of local) byId.set(project.id, project)
  for (const project of cloud) {
    const existing = byId.get(project.id)
    if (!existing || project.updatedAt >= existing.updatedAt) byId.set(project.id, project)
  }
  return [...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt)
}

// ---------------------------------------------------------------- cloud

/** The projects in the cloud, newest first. */
export async function listCloudProjects(uid: string): Promise<SavedProject[]> {
  return backend.listCloudProjects(uid)
}

/** Put a project in the cloud so it follows the account. */
export async function saveCloudProject(uid: string, project: SavedProject): Promise<void> {
  await backend.saveCloudProject(uid, project)
}

/** Take a project out of the cloud. */
export async function deleteCloudProject(uid: string, id: string): Promise<void> {
  await backend.deleteCloudProject(uid, id)
}

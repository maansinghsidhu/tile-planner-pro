import { createHash } from 'node:crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { adminDb } from './admin'

/**
 * Keeping the AI inside its budget.
 *
 * Two counters are kept: one for the day as a whole, which is the hard
 * ceiling on what the AI can cost, and one for each address, so a single
 * caller cannot take the lot. Both are counted in a transaction, so two calls
 * arriving together cannot both slip past the cap.
 *
 * The check happens before the model is called. Google does not charge for a
 * request that does not answer with a 200, so every refusal is free.
 */

/** What the caller is asking for. */
export type AiKind = 'advisor' | 'photo' | 'measure' | 'design' | 'render'

export type AiRefusal = 'busy' | 'used-up'

export interface AiClaim {
  ok: boolean
  reason?: AiRefusal
}

/** How many calls of each kind the whole project may make in a day. */
const DAILY_BUDGET: Record<AiKind, number> = {
  advisor: Number(process.env.AI_DAILY_BUDGET_ADVISOR ?? 2000),
  photo: Number(process.env.AI_DAILY_BUDGET_PHOTO ?? 400),
  measure: Number(process.env.AI_DAILY_BUDGET_MEASURE ?? 200),
  design: Number(process.env.AI_DAILY_BUDGET_DESIGN ?? 200),
  render: Number(process.env.AI_DAILY_BUDGET_RENDER ?? 100),
}

/** How many calls of each kind one address may make in a day. */
const PER_ADDRESS: Record<AiKind, number> = {
  advisor: Number(process.env.AI_PER_ADDRESS_ADVISOR ?? 40),
  photo: Number(process.env.AI_PER_ADDRESS_PHOTO ?? 10),
  measure: Number(process.env.AI_PER_ADDRESS_MEASURE ?? 10),
  design: Number(process.env.AI_PER_ADDRESS_DESIGN ?? 10),
  render: Number(process.env.AI_PER_ADDRESS_RENDER ?? 6),
}

/**
 * The salt for the address hash.
 *
 * It is hashed rather than stored so the counters are not a list of
 * everyone's addresses. Changing it makes the old counters unreachable,
 * which is how the salt is rotated.
 */
const SALT = process.env.AI_ADDRESS_SALT ?? 'tile-planner-pro'

function hashAddress(address: string): string {
  return createHash('sha256').update(`${SALT}:${address}`).digest('hex').slice(0, 32)
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Take one call out of the budget, if there is one left.
 */
export async function claimAiCall(kind: AiKind, address: string): Promise<AiClaim> {
  const day = today()
  const budgetRef = adminDb.collection('aiBudget').doc(day)
  const addressRef = adminDb
    .collection('aiAddress')
    .doc(hashAddress(address || 'unknown'))
    .collection('days')
    .doc(day)

  return adminDb.runTransaction(async (tx) => {
    const [budget, mine] = await Promise.all([tx.get(budgetRef), tx.get(addressRef)])

    const used = Number(budget.data()?.[kind] ?? 0)
    if (used >= DAILY_BUDGET[kind]) return { ok: false, reason: 'busy' }

    const usedHere = Number(mine.data()?.[kind] ?? 0)
    if (usedHere >= PER_ADDRESS[kind]) return { ok: false, reason: 'used-up' }

    tx.set(
      budgetRef,
      { [kind]: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    tx.set(
      addressRef,
      { [kind]: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    return { ok: true }
  })
}

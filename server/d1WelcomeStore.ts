import crypto from 'node:crypto';
import { hashUserIdForStorage } from './eitaaAuth.ts';
import type { WelcomeClaimResult, WelcomeStore } from './welcomeStoreTypes.ts';

/**
 * Default lease window for a `pending` welcome-message claim.
 * Must stay comfortably higher than the outbound Eitaa fetch timeout (7s)
 * plus edge network latency so active requests never lose ownership mid-flight.
 */
export const DEFAULT_STALE_PENDING_MS = 90_000;

const MAX_CLAIM_ATTEMPTS = 3;

interface WelcomeRow {
  status: string;
  claim_id: string | null;
  claimed_at: number;
}

/**
 * Minimal structural interface matching Cloudflare's D1Database binding so this module
 * can be unit-tested cleanly with an in-memory SQLite/D1 mock as well as real D1.
 */
export interface D1LikePreparedStatement {
  bind(...values: unknown[]): D1LikePreparedStatement;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<{ meta: { changes?: number } }>;
}

export interface D1LikeDatabase {
  prepare(query: string): D1LikePreparedStatement;
}

export interface D1WelcomeStoreOptions {
  stalePendingMs?: number;
  now?: () => number;
  createClaimId?: () => string;
}

/**
 * Strongly consistent, concurrency-safe welcome-message store backed by Cloudflare D1.
 *
 * Concurrency & ownership guarantees:
 * 1. Only SHA-256 hashed user IDs are persisted (never raw user IDs or PII).
 * 2. Initial claim uses `INSERT ... ON CONFLICT(user_hash) DO NOTHING` and checks `meta.changes === 1`.
 * 3. Every active claim carries a unique `claim_id` ownership token.
 * 4. Reclaiming an expired `pending` lease uses an atomic compare-and-swap `UPDATE`
 *    matching BOTH the previous `claimed_at` timestamp AND the previous `claim_id`.
 * 5. `markSent` and `releaseClaim` strictly require `status = 'pending' AND claim_id = ?`,
 *    so a delayed or failing request can NEVER overwrite or delete another request's record.
 */
export function createD1WelcomeStore(
  db: D1LikeDatabase,
  options: D1WelcomeStoreOptions = {}
): WelcomeStore {
  const stalePendingMs = options.stalePendingMs ?? DEFAULT_STALE_PENDING_MS;
  const now = options.now ?? (() => Date.now());
  const createClaimId = options.createClaimId ?? (() => crypto.randomUUID());

  async function hasSent(userId: number): Promise<boolean> {
    const userHash = hashUserIdForStorage(userId);
    const row = await db
      .prepare('SELECT status FROM welcome_messages WHERE user_hash = ?')
      .bind(userHash)
      .first<{ status: string }>();
    return row?.status === 'sent';
  }

  async function claim(userId: number): Promise<WelcomeClaimResult> {
    const userHash = hashUserIdForStorage(userId);

    for (let attempt = 0; attempt < MAX_CLAIM_ATTEMPTS; attempt += 1) {
      const ts = now();
      const claimId = createClaimId();

      const insertRes = await db
        .prepare(
          `INSERT INTO welcome_messages (user_hash, status, claim_id, claimed_at, sent_at, updated_at)
           VALUES (?, 'pending', ?, ?, NULL, ?)
           ON CONFLICT(user_hash) DO NOTHING`
        )
        .bind(userHash, claimId, ts, ts)
        .run();

      if ((insertRes.meta?.changes ?? 0) === 1) {
        return { state: 'claimed', claimId };
      }

      const existing = await db
        .prepare(
          `SELECT status, claim_id, claimed_at
           FROM welcome_messages
           WHERE user_hash = ?`
        )
        .bind(userHash)
        .first<WelcomeRow>();

      // Row was deleted right between INSERT and SELECT (e.g., previous owner failed and released).
      if (!existing) {
        continue;
      }

      if (existing.status === 'sent') {
        return { state: 'already-sent' };
      }

      if (existing.status === 'pending') {
        if (ts - existing.claimed_at < stalePendingMs) {
          return { state: 'in-flight' };
        }

        // Atomic lease takeover guarded by BOTH previous claim_id AND previous claimed_at.
        const takeOverRes = await db
          .prepare(
            `UPDATE welcome_messages
             SET claim_id = ?, claimed_at = ?, updated_at = ?
             WHERE user_hash = ?
               AND status = 'pending'
               AND claimed_at = ?
               AND ((claim_id IS NULL AND ? IS NULL) OR claim_id = ?)`
          )
          .bind(
            claimId,
            ts,
            ts,
            userHash,
            existing.claimed_at,
            existing.claim_id,
            existing.claim_id
          )
          .run();

        if ((takeOverRes.meta?.changes ?? 0) === 1) {
          return { state: 'claimed', claimId };
        }

        // Another isolate beat us to reclaiming or marking it sent; re-read on next loop pass.
        continue;
      }

      return { state: 'in-flight' };
    }

    return { state: 'in-flight' };
  }

  async function markSent(userId: number, claimId: string): Promise<boolean> {
    const userHash = hashUserIdForStorage(userId);
    const ts = now();
    const res = await db
      .prepare(
        `UPDATE welcome_messages
         SET status = 'sent', claim_id = NULL, sent_at = ?, updated_at = ?
         WHERE user_hash = ?
           AND status = 'pending'
           AND claim_id = ?`
      )
      .bind(ts, ts, userHash, claimId)
      .run();
    return (res.meta?.changes ?? 0) === 1;
  }

  async function releaseClaim(userId: number, claimId: string): Promise<boolean> {
    const userHash = hashUserIdForStorage(userId);
    const res = await db
      .prepare(
        `DELETE FROM welcome_messages
         WHERE user_hash = ?
           AND status = 'pending'
           AND claim_id = ?`
      )
      .bind(userHash, claimId)
      .run();
    return (res.meta?.changes ?? 0) === 1;
  }

  return {
    hasSent,
    claim,
    markSent,
    releaseClaim,
  };
}

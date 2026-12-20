import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashUserIdForStorage } from './eitaaAuth.ts';
import type { WelcomeClaimResult, WelcomeStore } from './welcomeStoreTypes.ts';

/**
 * Welcome-message deduplication store.
 * Stores only SHA-256 hashes of user IDs in `.data/welcome-sent.json` plus an in-memory Set.
 *
 * Deployment note (Render Free):
 * Local disk storage and process memory on Render Free are ephemeral.
 * Any server restart, redeploy, or spin-down clears `.data/welcome-sent.json` and `sentHashes`,
 * so users who already granted `allows_write_to_pm` may receive the welcome message again
 * on their next visit until persistent storage is attached in a future phase.
 */
const BASE_DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.resolve(BASE_DATA_DIR, 'welcome-sent.json');

// Strict path confinement check
if (!STORE_FILE.startsWith(BASE_DATA_DIR + path.sep)) {
  throw new Error('Invalid welcome store path');
}

const sentHashes = new Set<string>();
const inFlightUsers = new Map<string, Promise<boolean>>();
let loaded = false;

function ensureLoaded(): void {
  if (loaded) return;
  loaded = true;
  try {
    if (!fs.existsSync(STORE_FILE)) return;
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string' && /^[0-9a-f]{64}$/.test(item)) {
          sentHashes.add(item);
        }
      }
    }
  } catch {
    // Proceed cleanly with in-memory set if disk store is unavailable
  }
}

function persistAtomically(): void {
  try {
    if (!fs.existsSync(BASE_DATA_DIR)) {
      fs.mkdirSync(BASE_DATA_DIR, { recursive: true, mode: 0o700 });
    }
    const tmpFile = path.resolve(BASE_DATA_DIR, `welcome-sent.${process.pid}.tmp`);
    if (!tmpFile.startsWith(BASE_DATA_DIR + path.sep)) return;
    const payload = JSON.stringify(Array.from(sentHashes));
    fs.writeFileSync(tmpFile, payload, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpFile, STORE_FILE);
  } catch {
    // On read-only serverless filesystems the in-memory set still prevents duplicates per instance
  }
}

export function hasWelcomeBeenSent(userId: number): boolean {
  ensureLoaded();
  return sentHashes.has(hashUserIdForStorage(userId));
}

export function markWelcomeSent(userId: number): void {
  ensureLoaded();
  const key = hashUserIdForStorage(userId);
  if (sentHashes.has(key)) return;
  sentHashes.add(key);
  persistAtomically();
}

/**
 * Serializes concurrent welcome-message sends for the same user so duplicate messages
 * cannot be dispatched by simultaneous requests.
 */
export async function runWithWelcomeLock<T>(
  userId: number,
  task: () => Promise<{ sent: boolean; value: T }>
): Promise<T | 'already-in-flight'> {
  const key = hashUserIdForStorage(userId);
  const existing = inFlightUsers.get(key);
  if (existing) {
    await existing;
    return 'already-in-flight';
  }

  let resolveLock!: (ok: boolean) => void;
  const lockPromise = new Promise<boolean>((resolve) => {
    resolveLock = resolve;
  });
  inFlightUsers.set(key, lockPromise);

  try {
    const result = await task();
    if (result.sent) {
      markWelcomeSent(userId);
    }
    resolveLock(result.sent);
    return result.value;
  } catch (err) {
    resolveLock(false);
    throw err;
  } finally {
    inFlightUsers.delete(key);
  }
}

const activeLocalClaims = new Map<string, string>();

/**
 * Adapter conforming to WelcomeStore so server.ts can share createEitaaApp with the Worker.
 */
export function createLocalWelcomeStore(): WelcomeStore {
  return {
    async hasSent(userId: number): Promise<boolean> {
      return hasWelcomeBeenSent(userId);
    },
    async claim(userId: number): Promise<WelcomeClaimResult> {
      if (hasWelcomeBeenSent(userId)) {
        return { state: 'already-sent' };
      }
      const key = hashUserIdForStorage(userId);
      if (activeLocalClaims.has(key)) {
        return { state: 'in-flight' };
      }
      const claimId = crypto.randomUUID();
      activeLocalClaims.set(key, claimId);
      return { state: 'claimed', claimId };
    },
    async markSent(userId: number, claimId: string): Promise<boolean> {
      const key = hashUserIdForStorage(userId);
      if (activeLocalClaims.get(key) !== claimId) return false;
      activeLocalClaims.delete(key);
      markWelcomeSent(userId);
      return true;
    },
    async releaseClaim(userId: number, claimId: string): Promise<boolean> {
      const key = hashUserIdForStorage(userId);
      if (activeLocalClaims.get(key) !== claimId) return false;
      activeLocalClaims.delete(key);
      return true;
    },
  };
}


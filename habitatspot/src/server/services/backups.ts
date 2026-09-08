import { isConfigured, readSetting, refuseUnconfigured } from "./config";

/**
 * Backups — the nightly encrypted copy of the database.
 *
 * Plain English: the free database tier keeps no backups of its own. That is
 * the whole reason this exists. Every night a scheduled job takes a copy of the
 * database, encrypts it on our own server, and writes the sealed file to
 * Cloudflare R2. Cloudflare stores something it cannot read.
 *
 * "Encrypted before it leaves our server" is not decoration. It is what lets
 * the privacy page say that the backup company holds no readable personal
 * information, and it is why the order of operations here is never reversed.
 *
 * The job that calls this lives in `src/server/jobs/` and arrives with stage
 * S4. The interface is here now so that nobody, in the meantime, writes a
 * one-off script that talks to the storage company directly.
 */

/** One sealed copy, as it sits in the store. */
export type StoredBackup = {
  /** The name it was written under, e.g. `2026-09-08/database.sql.enc`. */
  key: string;
  /** How big the sealed file is, in bytes. */
  bytes: number;
  /** When it was written, as an ISO 8601 string in UTC. */
  at: string;
};

/** The whole of what the rest of the project may do with backups. */
export type BackupsService = {
  readonly ready: boolean;
  /** Which bucket the nightly dump goes to, for the admin page to show. */
  readonly bucket: string | null;
  /** Write one already-encrypted file. */
  put(key: string, encryptedBytes: Uint8Array): Promise<StoredBackup>;
  /** What is in the store, newest first, so a missing night is visible. */
  list(limit?: number): Promise<StoredBackup[]>;
};

/**
 * The live one.
 *
 * Both methods refuse for now rather than half-working: writing to the store
 * needs request signing, which belongs with the nightly job in stage S4. What
 * this file guarantees today is that the store has exactly one doorway when
 * that day comes.
 */
function liveBackupsService(): BackupsService {
  const notBuiltYet = () => {
    throw new Error(
      "The nightly backup is not built yet. It arrives with stage S4 alongside the scheduled jobs; the interface and its settings exist now so that nothing else ever talks to the backup store directly.",
    );
  };

  return {
    ready: true,
    bucket: readSetting("BACKUPS_R2_BUCKET") ?? null,
    async put() {
      return notBuiltYet();
    },
    async list() {
      return notBuiltYet();
    },
  };
}

/** The stub. Refuses by name and says what to set. */
function stubBackupsService(): BackupsService {
  return {
    ready: false,
    bucket: null,
    async put() {
      refuseUnconfigured("backups");
    },
    async list() {
      refuseUnconfigured("backups");
    },
  };
}

/** Backups, live if they are set up and a loud stub if they are not. */
export function getBackupsService(): BackupsService {
  return isConfigured("backups") ? liveBackupsService() : stubBackupsService();
}

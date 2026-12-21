/**
 * Fails a backup whose three source settings do not name the same Supabase
 * project. The workflow takes `SOURCE_DATABASE_URL`, `SOURCE_STORAGE_ENDPOINT`
 * and `SUPABASE_PROJECT_REF` from separate environment secrets, and the last
 * one only labels the manifest. A value pasted from another deployment (the
 * runbook's step 6 table was written for GT Sales) would otherwise dump that
 * deployment's database under this deployment's name without an error.
 *
 * The check runs before any connection is made. Messages carry project refs
 * only, which already appear in the manifest and the docs, never the URL, the
 * user's password or a key.
 */
export class BackupSourceMismatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupSourceMismatchError';
  }
}

export interface BackupSourceIdentity {
  databaseUrl: string;
  storageEndpoint: string;
  projectRef: string;
}

function parseUrl(value: string, what: string): URL {
  try {
    return new URL(value);
  } catch {
    // Never echo the value: the database URL holds a password.
    throw new BackupSourceMismatchError(`${what} is not a valid URL`);
  }
}

/**
 * The project a pooler login belongs to: `<role>.<ref>` (the runbook's
 * `backup_reader.<ref>` through the session pooler). A direct connection
 * (`db.<ref>.supabase.co`) carries it in the host instead.
 */
function databaseProjectRef(databaseUrl: string): string {
  const url = parseUrl(databaseUrl, 'SOURCE_DATABASE_URL');
  let user = url.username;
  try {
    user = decodeURIComponent(user);
  } catch {
    // Keep the raw user: only the part after the first dot is used.
  }
  const dot = user.indexOf('.');
  if (dot > 0 && dot < user.length - 1) return user.slice(dot + 1).toLowerCase();
  const direct = /^db\.([a-z0-9]+)\.supabase\.co$/i.exec(url.hostname);
  if (direct?.[1]) return direct[1].toLowerCase();
  throw new BackupSourceMismatchError(
    'SOURCE_DATABASE_URL does not name a Supabase project: use the pooler login backup_reader.<project-ref>',
  );
}

/**
 * The project a Supabase Storage S3 endpoint belongs to:
 * `<ref>.storage.supabase.co` (or `<ref>.supabase.co`). A deployment whose
 * documents live in Cloudflare R2 (canadian-plans, docs/CANADIAN_PLANS.md:
 * "R2_*, still Cloudflare R2") points at `<account>.r2.cloudflarestorage.com`,
 * which names no Supabase project: that endpoint returns null and only the
 * database is compared. Any other host still fails closed.
 */
function storageProjectRef(storageEndpoint: string): string | null {
  const url = parseUrl(storageEndpoint, 'SOURCE_STORAGE_ENDPOINT');
  const match = /^([a-z0-9]+)\.(?:storage\.)?supabase\.co$/i.exec(url.hostname);
  if (match?.[1]) return match[1].toLowerCase();
  if (/^[a-z0-9]+\.(?:[a-z]+\.)?r2\.cloudflarestorage\.com$/i.test(url.hostname)) return null;
  throw new BackupSourceMismatchError(
    'SOURCE_STORAGE_ENDPOINT does not name a Supabase project or a Cloudflare R2 account: expected https://<project-ref>.storage.supabase.co/storage/v1/s3 or https://<account-id>.r2.cloudflarestorage.com',
  );
}

export function assertSourcesMatchProject(identity: BackupSourceIdentity): void {
  const expected = identity.projectRef.trim().toLowerCase();
  const database = databaseProjectRef(identity.databaseUrl);
  const storage = storageProjectRef(identity.storageEndpoint);
  if (database !== expected || (storage !== null && storage !== expected)) {
    throw new BackupSourceMismatchError(
      `source_project_mismatch: SUPABASE_PROJECT_REF is ${expected}, SOURCE_DATABASE_URL names ${database}, SOURCE_STORAGE_ENDPOINT names ${storage ?? 'a Cloudflare R2 account'}`,
    );
  }
}

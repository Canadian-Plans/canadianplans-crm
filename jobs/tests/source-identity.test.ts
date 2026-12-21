import { describe, expect, it } from 'vitest';

import { buildBackupDependencies } from '../src/backup/cli.js';
import {
  assertSourcesMatchProject,
  BackupSourceMismatchError,
} from '../src/backup/source-identity.js';

const GOOD = {
  databaseUrl:
    'postgresql://backup_reader.ixprojref:p%40ss@aws-0-us-west-2.pooler.supabase.com:5432/postgres',
  storageEndpoint: 'https://ixprojref.storage.supabase.co/storage/v1/s3',
  projectRef: 'ixprojref',
};

describe('assertSourcesMatchProject', () => {
  it('accepts a pooler login, a storage endpoint and a ref of one project', () => {
    expect(() => assertSourcesMatchProject(GOOD)).not.toThrow();
  });

  it('compares refs without regard to case or surrounding space', () => {
    expect(() => assertSourcesMatchProject({ ...GOOD, projectRef: ' IXPROJREF ' })).not.toThrow();
  });

  it('accepts a direct connection that names the project in its host', () => {
    expect(() =>
      assertSourcesMatchProject({
        ...GOOD,
        databaseUrl: 'postgresql://postgres:pw@db.ixprojref.supabase.co:5432/postgres',
      }),
    ).not.toThrow();
  });

  it('fails when the database belongs to another project (a pasted GT Sales URL)', () => {
    const error = catchError(() =>
      assertSourcesMatchProject({
        ...GOOD,
        databaseUrl: 'postgresql://backup_reader.otherref:pw@host.example:5432/postgres',
      }),
    );
    expect(error).toBeInstanceOf(BackupSourceMismatchError);
    expect(error.message).toContain('SOURCE_DATABASE_URL names otherref');
    expect(error.message).toContain('SUPABASE_PROJECT_REF is ixprojref');
  });

  it('fails when the storage endpoint belongs to another project', () => {
    const error = catchError(() =>
      assertSourcesMatchProject({
        ...GOOD,
        storageEndpoint: 'https://otherref.storage.supabase.co/storage/v1/s3',
      }),
    );
    expect(error.message).toContain('SOURCE_STORAGE_ENDPOINT names otherref');
  });

  it('fails when the ref label itself is the one that is wrong', () => {
    const error = catchError(() => assertSourcesMatchProject({ ...GOOD, projectRef: 'otherref' }));
    expect(error).toBeInstanceOf(BackupSourceMismatchError);
  });

  it('fails closed when the database login names no project', () => {
    const error = catchError(() =>
      assertSourcesMatchProject({
        ...GOOD,
        databaseUrl: 'postgresql://postgres:pw@host.example:5432/postgres',
      }),
    );
    expect(error.message).toContain('does not name a Supabase project');
  });

  it('accepts a Cloudflare R2 storage endpoint and still checks the database', () => {
    const r2 = 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com';
    expect(() => assertSourcesMatchProject({ ...GOOD, storageEndpoint: r2 })).not.toThrow();
    expect(() =>
      assertSourcesMatchProject({
        ...GOOD,
        storageEndpoint: 'https://0123456789abcdef0123456789abcdef.eu.r2.cloudflarestorage.com',
      }),
    ).not.toThrow();
    const error = catchError(() =>
      assertSourcesMatchProject({
        ...GOOD,
        storageEndpoint: r2,
        databaseUrl: 'postgresql://backup_reader.otherref:pw@host.example:5432/postgres',
      }),
    );
    expect(error.message).toContain('SOURCE_DATABASE_URL names otherref');
  });

  it('does not take a look-alike R2 host', () => {
    const error = catchError(() =>
      assertSourcesMatchProject({
        ...GOOD,
        storageEndpoint: 'https://acct.r2.cloudflarestorage.com.evil.example',
      }),
    );
    expect(error.message).toContain('does not name a Supabase project');
  });

  it('fails closed when the storage endpoint is not a Supabase one', () => {
    const error = catchError(() =>
      assertSourcesMatchProject({ ...GOOD, storageEndpoint: 'https://s3.example.com/bucket' }),
    );
    expect(error.message).toContain('does not name a Supabase project');
  });

  it('never puts the password or the URL in a message', () => {
    const secret = 'hunter2-secret';
    for (const databaseUrl of [
      `postgresql://backup_reader.otherref:${secret}@host.example:5432/postgres`,
      `postgresql://postgres:${secret}@host.example:5432/postgres`,
      'not a url',
    ]) {
      const error = catchError(() => assertSourcesMatchProject({ ...GOOD, databaseUrl }));
      expect(error.message).not.toContain(secret);
      expect(error.message).not.toContain('host.example');
    }
  });
});

describe('buildBackupDependencies with a mismatched source', () => {
  it('stops before any dependency is built', () => {
    const env: Record<string, string> = {
      BACKUP_DEPLOYMENT: 'canadian-plans',
      SOURCE_DATABASE_URL:
        'postgresql://backup_reader.otherref:pw@aws-1-ap-south-1.pooler.supabase.com:5432/postgres',
      SOURCE_STORAGE_ENDPOINT: 'https://ixprojref.storage.supabase.co/storage/v1/s3',
      SOURCE_STORAGE_REGION: 'us-west-2',
      SOURCE_STORAGE_BUCKET: 'documents',
      SOURCE_STORAGE_ACCESS_KEY_ID: 'storage-key-id',
      SOURCE_STORAGE_SECRET_ACCESS_KEY: 'storage-secret',
      SUPABASE_PROJECT_REF: 'ixprojref',
      RECOVERY_AGE_RECIPIENT: 'age1recipientexample',
      B2_ARCHIVE_ENDPOINT: 'https://s3.eu-central-003.backblazeb2.com',
      B2_ARCHIVE_REGION: 'eu-central-003',
      B2_ARCHIVE_BUCKET: 'canadian-plans-backups',
      B2_ARCHIVE_WRITER_KEY_ID: 'b2-writer-key-id',
      B2_ARCHIVE_WRITER_APPLICATION_KEY: 'b2-writer-secret',
    };
    expect(() => buildBackupDependencies(env, new Date('2026-12-19T06:17:00.000Z'))).toThrow(
      BackupSourceMismatchError,
    );
  });
});

function catchError(fn: () => void): Error {
  try {
    fn();
  } catch (error: unknown) {
    if (error instanceof Error) return error;
  }
  throw new Error('expected the call to throw');
}

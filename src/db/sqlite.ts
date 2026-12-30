import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import {
  CURRENT_SCHEMA_VERSION,
  DATABASE_NAME,
  SCHEMA_MIGRATIONS,
} from './schema';

const sqlite = new SQLiteConnection(CapacitorSQLite);
let dbInstance: SQLiteDBConnection | null = null;
let initPromise: Promise<SQLiteDBConnection> | null = null;
let jeepElementReady = false;

async function ensureWebStoreReady(): Promise<void> {
  if (Capacitor.getPlatform() !== 'web') return;

  if (!jeepElementReady) {
    const { defineCustomElements: jeepSqliteDefineCustomElements } =
      await import('jeep-sqlite/loader');
    jeepSqliteDefineCustomElements(window);

    let jeepEl = document.querySelector('jeep-sqlite');
    if (!jeepEl) {
      jeepEl = document.createElement('jeep-sqlite');
      jeepEl.setAttribute('wasmPath', '/assets');
      document.body.appendChild(jeepEl);
    }

    await customElements.whenDefined('jeep-sqlite');
    jeepElementReady = true;
  }

  await sqlite.initWebStore();
}

async function readUserVersion(db: SQLiteDBConnection): Promise<number> {
  const result = await db.query('PRAGMA user_version;');
  const row = result.values?.[0] as { user_version?: number } | undefined;
  return Number(row?.user_version ?? 0);
}

async function runMigrations(db: SQLiteDBConnection): Promise<void> {
  const currentVersion = await readUserVersion(db);
  const pending = SCHEMA_MIGRATIONS.filter((m) => m.version > currentVersion).sort(
    (a, b) => a.version - b.version,
  );

  for (const migration of pending) {
    await db.beginTransaction();
    try {
      await db.execute(migration.statements, false);
      if (migration.migrateData) {
        await migration.migrateData(
          {
            query: async (sql, values) => {
              const res = await db.query(sql, values);
              return (res.values ?? []) as Record<string, unknown>[];
            },
            run: async (sql, values) => {
              await db.run(sql, values, false);
            },
          },
          generateId,
        );
      }
      await db.execute(`PRAGMA user_version = ${migration.version};`, false);
      await db.commitTransaction();
    } catch (err) {
      await db.rollbackTransaction().catch(() => {});
      throw err;
    }
  }

  if (pending.length > 0 && Capacitor.getPlatform() === 'web') {
    await sqlite.saveToStore(DATABASE_NAME);
  }
}

export async function initDatabase(): Promise<SQLiteDBConnection> {
  if (dbInstance) {
    return dbInstance;
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    await ensureWebStoreReady();

    const consistency = await sqlite.checkConnectionsConsistency();
    const isConn = (await sqlite.isConnection(DATABASE_NAME, false)).result;

    let db: SQLiteDBConnection;
    if (consistency.result && isConn) {
      db = await sqlite.retrieveConnection(DATABASE_NAME, false);
    } else {
      db = await sqlite.createConnection(
        DATABASE_NAME,
        false,
        'no-encryption',
        CURRENT_SCHEMA_VERSION,
        false,
      );
    }

    const isOpen = (await db.isDBOpen()).result;
    if (!isOpen) {
      await db.open();
    }

    await db.execute('PRAGMA foreign_keys = ON;');
    await runMigrations(db);

    dbInstance = db;
    return db;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    dbInstance = null;
    throw err;
  }
}

export async function getDatabase(): Promise<SQLiteDBConnection> {
  if (dbInstance) {
    return dbInstance;
  }
  return initDatabase();
}

/**
 * Menyimpan perubahan database ke IndexedDB saat berjalan di browser (jeep-sqlite).
 */
export async function persistWebStore(): Promise<void> {
  if (Capacitor.getPlatform() === 'web') {
    await sqlite.saveToStore(DATABASE_NAME);
  }
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

import * as SQLite from 'expo-sqlite';
import { ALL_DATA_TABLES, OFFLINE_DB_NAME, SCHEMA_STATEMENTS } from './schema';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Opens (or returns the cached) SQLite database and ensures all offline tables
 * and indexes are created before any read or write runs.
 */
export async function getOfflineDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = await SQLite.openDatabaseAsync(OFFLINE_DB_NAME);
    for (const statement of SCHEMA_STATEMENTS) {
      await db.execAsync(statement);
    }
    dbInstance = db;
    return db;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

/**
 * Clears all local offline tables (subjects, students, attendance, exams, marks,
 * syncMetadata, outbox). Called on logout or account switch so cached data
 * never leaks across users.
 */
export async function clearAllOfflineData(): Promise<void> {
  try {
    const db = await getOfflineDb();
    await db.withTransactionAsync(async () => {
      for (const table of ALL_DATA_TABLES) {
        await db.runAsync(`DELETE FROM ${table}`);
      }
    });
  } catch (err) {
    console.warn('[OfflineDB] Failed to clear all offline data:', err);
  }
}

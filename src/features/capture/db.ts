import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RawCapture, ParseStatus } from "./types";

const FALLBACK_STORAGE_KEY = "@zenny:raw_captures";

let sqliteDb: any = null;

async function getDb() {
  if (Platform.OS === "web") return null;
  if (sqliteDb) return sqliteDb;

  try {
    // Dynamic import to avoid jest/web crash
    const SQLite = await import("expo-sqlite");
    if (SQLite && typeof SQLite.openDatabaseAsync === "function") {
      sqliteDb = await SQLite.openDatabaseAsync("zenny_captures.db");
      await sqliteDb.execAsync(`
        CREATE TABLE IF NOT EXISTS raw_captures (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          source TEXT NOT NULL,
          sender TEXT,
          title TEXT,
          body TEXT NOT NULL,
          received_at INTEGER NOT NULL,
          parse_status TEXT NOT NULL DEFAULT 'new',
          parsed_json TEXT,
          transaction_id TEXT,
          error TEXT
        );
        CREATE INDEX IF NOT EXISTS raw_captures_status_idx ON raw_captures (parse_status, received_at);
      `);
      return sqliteDb;
    }
  } catch (err) {
    // Fallback to AsyncStorage for testing / unsupported environment
    if (process.env.NODE_ENV !== "test") {
      console.warn("expo-sqlite not initialized, falling back to local storage", err);
    }
  }
  return null;
}

// Fallback helpers for Jest / Web
async function getFallbackCaptures(): Promise<RawCapture[]> {
  try {
    const raw = await AsyncStorage.getItem(FALLBACK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function saveFallbackCaptures(captures: RawCapture[]): Promise<void> {
  await AsyncStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(captures));
}

/**
 * Inserts a new raw capture record.
 */
export async function insertRawCapture(
  capture: Omit<RawCapture, "id" | "parse_status"> & { parse_status?: ParseStatus }
): Promise<RawCapture> {
  const db = await getDb();
  const parseStatus = capture.parse_status || "new";

  if (db) {
    try {
      const result = await db.runAsync(
        `INSERT INTO raw_captures (source, sender, title, body, received_at, parse_status, parsed_json, transaction_id, error)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          capture.source,
          capture.sender || null,
          capture.title || null,
          capture.body,
          capture.received_at,
          parseStatus,
          capture.parsed_json || null,
          capture.transaction_id || null,
          capture.error || null,
        ]
      );
      return {
        id: result.lastInsertRowId,
        ...capture,
        parse_status: parseStatus,
      };
    } catch (err) {
      console.warn("SQLite insert failed, falling back", err);
    }
  }

  // Fallback
  const list = await getFallbackCaptures();
  const newRow: RawCapture = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    ...capture,
    parse_status: parseStatus,
  };
  list.unshift(newRow);
  await saveFallbackCaptures(list);
  return newRow;
}

/**
 * Queries raw captures with optional status filter.
 */
export async function getRawCaptures(statusFilter?: ParseStatus | "all"): Promise<RawCapture[]> {
  const db = await getDb();
  if (db) {
    try {
      if (statusFilter && statusFilter !== "all") {
        return await db.getAllAsync(
          `SELECT * FROM raw_captures WHERE parse_status = ? ORDER BY received_at DESC`,
          [statusFilter]
        );
      }
      return await db.getAllAsync(`SELECT * FROM raw_captures ORDER BY received_at DESC`);
    } catch (err) {
      console.warn("SQLite query failed, falling back", err);
    }
  }

  const list = await getFallbackCaptures();
  if (statusFilter && statusFilter !== "all") {
    return list.filter((c) => c.parse_status === statusFilter);
  }
  return list;
}

/**
 * Updates a raw capture's parse status, parsed JSON payload, and linked transaction ID.
 */
export async function updateRawCaptureStatus(
  id: number | string,
  update: {
    parse_status: ParseStatus;
    parsed_json?: string | null;
    transaction_id?: string | null;
    error?: string | null;
  }
): Promise<void> {
  const db = await getDb();
  if (db) {
    try {
      await db.runAsync(
        `UPDATE raw_captures
         SET parse_status = ?, parsed_json = coalesce(?, parsed_json), transaction_id = coalesce(?, transaction_id), error = coalesce(?, error)
         WHERE id = ?`,
        [
          update.parse_status,
          update.parsed_json !== undefined ? update.parsed_json : null,
          update.transaction_id !== undefined ? update.transaction_id : null,
          update.error !== undefined ? update.error : null,
          id,
        ]
      );
      return;
    } catch (err) {
      console.warn("SQLite update failed, falling back", err);
    }
  }

  const list = await getFallbackCaptures();
  const idx = list.findIndex((c) => String(c.id) === String(id));
  if (idx >= 0) {
    list[idx] = {
      ...list[idx],
      parse_status: update.parse_status,
      parsed_json: update.parsed_json !== undefined ? update.parsed_json : list[idx].parsed_json,
      transaction_id: update.transaction_id !== undefined ? update.transaction_id : list[idx].transaction_id,
      error: update.error !== undefined ? update.error : list[idx].error,
    };
    await saveFallbackCaptures(list);
  }
}

/**
 * Deletes captures older than retention days (default 90 days).
 */
export async function purgeOldCaptures(retentionDays = 90): Promise<void> {
  const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  const db = await getDb();
  if (db) {
    try {
      await db.runAsync(`DELETE FROM raw_captures WHERE received_at < ? AND parse_status = 'ignored'`, [cutoff]);
      return;
    } catch (err) {
      console.warn("SQLite purge failed", err);
    }
  }

  const list = await getFallbackCaptures();
  const filtered = list.filter((c) => !(c.received_at < cutoff && c.parse_status === "ignored"));
  await saveFallbackCaptures(filtered);
}

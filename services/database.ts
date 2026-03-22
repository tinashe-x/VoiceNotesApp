import * as SQLite from 'expo-sqlite';

export type RecordingItem = {
  id: number;
  uri: string;
  duration: number;
  timestamp: number;
  transcript: string | null;
  summary: string | null;
};

let db: SQLite.SQLiteDatabase | null = null;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('voicenotes.db');
  }
  return db;
}

export async function initDb() {
  const database = await getDb();
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS recordings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uri TEXT NOT NULL,
      duration INTEGER NOT NULL,
      timestamp INTEGER NOT NULL,
      transcript TEXT,
      summary TEXT
    );
  `);
}

export async function insertRecording(uri: string, duration: number): Promise<number> {
  const database = await getDb();
  const res = await database.runAsync(
    'INSERT INTO recordings (uri, duration, timestamp) VALUES (?, ?, ?)',
    uri,
    duration,
    Date.now()
  );
  return res.lastInsertRowId;
}

export async function updateRecordingTranscript(id: number, transcript: string, summary: string) {
  const database = await getDb();
  await database.runAsync(
    'UPDATE recordings SET transcript = ?, summary = ? WHERE id = ?',
    transcript,
    summary,
    id
  );
}

export async function getAllRecordings(): Promise<RecordingItem[]> {
  const database = await getDb();
  const allRows = await database.getAllAsync<RecordingItem>(
    'SELECT * FROM recordings ORDER BY timestamp DESC'
  );
  return allRows;
}

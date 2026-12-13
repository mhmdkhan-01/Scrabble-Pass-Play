import SQLite from 'react-native-sqlite-storage';

SQLite.enablePromise(true);

let dbInstance = null;
let dbInitPromise = null;

export const getDBConnection = async () => {
  if (dbInstance) {
    return dbInstance;
  }
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      const db = await SQLite.openDatabase({
        name: 'scrabble_pass_play.db',
        location: 'default',
      });
      await initDatabase(db);
      dbInstance = db;
      return db;
    })().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
};

const initDatabase = async (db) => {
  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL, -- 'in_progress' | 'completed'
      level INTEGER NOT NULL,
      player_count INTEGER NOT NULL,
      current_round INTEGER NOT NULL,
      current_turn_index INTEGER NOT NULL,
      time_limit_minutes INTEGER NOT NULL,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      total_turns INTEGER NOT NULL DEFAULT 0,
      words_played INTEGER NOT NULL DEFAULT 0,
      consecutive_passes INTEGER NOT NULL DEFAULT 0,
      winner_id TEXT,
      board_json TEXT NOT NULL,
      bag_json TEXT NOT NULL,
      players_json TEXT NOT NULL,
      rules_snapshot_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  // Migration: add winner_id & consecutive_passes columns to older databases
  const [cols] = await db.executeSql(`PRAGMA table_info(games);`);
  let hasWinnerId = false;
  let hasConsecutivePasses = false;
  for (let i = 0; i < cols.rows.length; i += 1) {
    const colName = cols.rows.item(i).name;
    if (colName === 'winner_id') {
      hasWinnerId = true;
    } else if (colName === 'consecutive_passes') {
      hasConsecutivePasses = true;
    }
  }
  if (!hasWinnerId) {
    try {
      await db.executeSql(`ALTER TABLE games ADD COLUMN winner_id TEXT;`);
    } catch {
      // Column already exists
    }
  }
  if (!hasConsecutivePasses) {
    try {
      await db.executeSql(
        `ALTER TABLE games ADD COLUMN consecutive_passes INTEGER NOT NULL DEFAULT 0;`
      );
    } catch {
      // Column already exists
    }
  }

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS level_dictionaries (
      level INTEGER NOT NULL,
      word TEXT NOT NULL,
      PRIMARY KEY (level, word)
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS dictionary_meta (
      level INTEGER PRIMARY KEY,
      file_name TEXT NOT NULL,
      word_count INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
};
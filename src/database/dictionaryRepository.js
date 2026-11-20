import { getDBConnection } from './db';

export const importLevelDictionary = async (level, fileName, rawTextContent) => {
  const db = await getDBConnection();
  const words = Array.from(
    new Set(
      rawTextContent
        .split(/\r?\n/)
        .map((w) => w.trim().toUpperCase())
        .filter((w) => /^[A-Z]{2,15}$/.test(w))
    )
  );

  const BATCH_SIZE = 450;

  await db.transaction((tx) => {
    tx.executeSql('DELETE FROM level_dictionaries WHERE level = ?;', [level]);

    for (let i = 0; i < words.length; i += BATCH_SIZE) {
      const chunk = words.slice(i, i + BATCH_SIZE);
      const placeholders = chunk.map(() => '(?, ?)').join(', ');
      const params = [];
      chunk.forEach((word) => {
        params.push(level, word);
      });
      tx.executeSql(
        `INSERT INTO level_dictionaries (level, word) VALUES ${placeholders};`,
        params
      );
    }

    tx.executeSql(
      'INSERT OR REPLACE INTO dictionary_meta (level, file_name, word_count, updated_at) VALUES (?, ?, ?, ?);',
      [level, fileName, words.length, Date.now()]
    );
  });

  return { level, fileName, wordCount: words.length };
};

export const getDictionaryMetaForLevel = async (level) => {
  const db = await getDBConnection();
  const [results] = await db.executeSql(
    'SELECT * FROM dictionary_meta WHERE level = ?;',
    [level]
  );
  if (results.rows.length === 0) return null;
  return results.rows.item(0);
};

export const isWordValidForLevel = async (level, word) => {
  const db = await getDBConnection();
  const normalized = word.trim().toUpperCase();

  // Check if a custom dictionary has been uploaded for this level
  const [metaRes] = await db.executeSql(
    'SELECT word_count FROM dictionary_meta WHERE level = ?;',
    [level]
  );

  // If no custom dictionary uploaded yet for this level, allow valid alphabetic words
  // until the admin uploads a level dictionary in Settings
  if (metaRes.rows.length === 0 || metaRes.rows.item(0).word_count === 0) {
    return /^[A-Z]{2,15}$/.test(normalized);
  }

  const [wordRes] = await db.executeSql(
    'SELECT 1 FROM level_dictionaries WHERE level = ? AND word = ? LIMIT 1;',
    [level, normalized]
  );
  return wordRes.rows.length > 0;
};
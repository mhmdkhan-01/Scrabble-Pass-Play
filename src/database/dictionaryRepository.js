import { Platform } from 'react-native';
import RNFS from 'react-native-fs';
import { getDBConnection } from './db';

const bundledWordsByLevel = new Map();

const loadBundledWordsForLevel = (level) => {
  if (!bundledWordsByLevel.has(level)) {
    bundledWordsByLevel.set(
      level,
      (async () => {
        try {
          if (Platform.OS !== 'android') return null;
          const content = await RNFS.readFileAssets(
            `dict_level_${level}.txt`,
            'utf8'
          );
          return new Set(
            content
              .split(/\r?\n/)
              .map((w) => w.trim().toUpperCase())
              .filter((w) => /^[A-Z]{2,15}$/.test(w))
          );
        } catch {
          return null;
        }
      })()
    );
  }
  return bundledWordsByLevel.get(level);
};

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

  if (metaRes.rows.length === 0 || metaRes.rows.item(0).word_count === 0) {
    const bundledWords = await loadBundledWordsForLevel(level);
    if (!bundledWords) return /^[A-Z]{2,15}$/.test(normalized);
    return bundledWords.has(normalized);
  }

  const [wordRes] = await db.executeSql(
    'SELECT 1 FROM level_dictionaries WHERE level = ? AND word = ? LIMIT 1;',
    [level, normalized]
  );
  return wordRes.rows.length > 0;
};
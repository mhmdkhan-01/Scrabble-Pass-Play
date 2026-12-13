import { Platform } from 'react-native';
import RNFS from 'react-native-fs';
import { getDBConnection } from './db';

const bundledWordsByLevel = new Map();
const levelWordCache = new Map();
const levelWordCachePromises = new Map();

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

export const preloadLevelDictionary = async (level) => {
  if (levelWordCache.has(level)) {
    return levelWordCache.get(level);
  }
  if (levelWordCachePromises.has(level)) {
    return levelWordCachePromises.get(level);
  }

  const loadPromise = (async () => {
    try {
      const db = await getDBConnection();
      const [metaRes] = await db.executeSql(
        'SELECT word_count FROM dictionary_meta WHERE level = ?;',
        [level]
      );

      if (metaRes.rows.length === 0 || metaRes.rows.item(0).word_count === 0) {
        const bundledWords = await loadBundledWordsForLevel(level);
        if (bundledWords) {
          levelWordCache.set(level, bundledWords);
        }
        return bundledWords;
      }

      const [wordsRes] = await db.executeSql(
        'SELECT word FROM level_dictionaries WHERE level = ?;',
        [level]
      );
      const wordSet = new Set();
      for (let i = 0; i < wordsRes.rows.length; i += 1) {
        wordSet.add(wordsRes.rows.item(i).word);
      }
      levelWordCache.set(level, wordSet);
      return wordSet;
    } finally {
      levelWordCachePromises.delete(level);
    }
  })();

  levelWordCachePromises.set(level, loadPromise);
  return loadPromise;
};

export const isWordValidSync = (level, word) => {
  const normalized = (word || '').trim().toUpperCase();
  if (!/^[A-Z]{2,15}$/.test(normalized)) return false;
  const cachedSet = levelWordCache.get(level);
  if (!cachedSet) return true;
  return cachedSet.has(normalized);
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

  levelWordCache.set(level, new Set(words));
  levelWordCachePromises.delete(level);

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
  const normalized = (word || '').trim().toUpperCase();
  if (!/^[A-Z]{2,15}$/.test(normalized)) return false;

  const wordSet = await preloadLevelDictionary(level);
  if (!wordSet) return true;
  return wordSet.has(normalized);
};

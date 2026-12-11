import { getDBConnection } from './db';
import { DEFAULT_GAME_RULES } from '../constants/defaultRules';

const RULES_KEY = 'active_game_rules';
const LEVEL_RULES_KEY = 'level_game_rules';
const PREFS_KEY = 'device_preferences';

const ALL_LEVELS = DEFAULT_GAME_RULES.levels || [1, 2, 3, 4, 5, 6, 7, 8];

const cloneRules = (r) => JSON.parse(JSON.stringify(r));

const buildSeedLevelRules = (seedRules) => {
  const map = {};
  ALL_LEVELS.forEach((lvl) => {
    map[lvl] = cloneRules(seedRules);
  });
  return map;
};

export const loadLevelRules = async () => {
  const db = await getDBConnection();
  const [results] = await db.executeSql(
    'SELECT value FROM app_settings WHERE key = ?;',
    [LEVEL_RULES_KEY]
  );

  if (results.rows.length > 0) {
    const stored = JSON.parse(results.rows.item(0).value);
    // Fill any missing levels with defaults so older saves keep working
    ALL_LEVELS.forEach((lvl) => {
      if (!stored[lvl]) stored[lvl] = cloneRules(DEFAULT_GAME_RULES);
    });
    return stored;
  }

  // Migration: seed every level from the legacy global rules if present,
  // otherwise from the standard defaults.
  const legacyRules = await loadActiveRules();
  const seeded = buildSeedLevelRules(legacyRules);
  await saveLevelRules(seeded);
  return seeded;
};

export const saveLevelRules = async (rulesByLevel) => {
  const db = await getDBConnection();
  await db.executeSql(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?);',
    [LEVEL_RULES_KEY, JSON.stringify(rulesByLevel)]
  );
  return rulesByLevel;
};

const DEFAULT_PREFERENCES = {
  soundEnabled: true,
  vibrationEnabled: false,
  playerTimeMinutes: 0, // 0 = No limit
};

export const loadActiveRules = async () => {
  const db = await getDBConnection();
  const [results] = await db.executeSql(
    'SELECT value FROM app_settings WHERE key = ?;',
    [RULES_KEY]
  );

  if (results.rows.length > 0) {
    return JSON.parse(results.rows.item(0).value);
  }

  await saveActiveRules(DEFAULT_GAME_RULES);
  return DEFAULT_GAME_RULES;
};

export const saveActiveRules = async (rulesConfig) => {
  const db = await getDBConnection();
  await db.executeSql(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?);',
    [RULES_KEY, JSON.stringify(rulesConfig)]
  );
  return rulesConfig;
};

export const loadDevicePreferences = async () => {
  const db = await getDBConnection();
  const [results] = await db.executeSql(
    'SELECT value FROM app_settings WHERE key = ?;',
    [PREFS_KEY]
  );

  if (results.rows.length > 0) {
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(results.rows.item(0).value) };
  }

  await saveDevicePreferences(DEFAULT_PREFERENCES);
  return DEFAULT_PREFERENCES;
};

export const saveDevicePreferences = async (prefs) => {
  const db = await getDBConnection();
  await db.executeSql(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?);',
    [PREFS_KEY, JSON.stringify(prefs)]
  );
  return prefs;
};
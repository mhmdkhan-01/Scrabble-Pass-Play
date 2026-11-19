import { getDBConnection } from './db';
import { DEFAULT_GAME_RULES } from '../constants/defaultRules';

const RULES_KEY = 'active_game_rules';
const PREFS_KEY = 'device_preferences';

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
import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  loadLevelRules,
  saveLevelRules,
  loadDevicePreferences,
  saveDevicePreferences,
} from '../database/rulesRepository';
import { DEFAULT_GAME_RULES } from '../constants/defaultRules';
import { setSoundEnabled } from '../audio/soundManager';

const SettingsContext = createContext(null);

const ALL_LEVELS = DEFAULT_GAME_RULES.levels || [1, 2, 3, 4, 5, 6, 7, 8];

const buildDefaultLevelRules = () => {
  const map = {};
  ALL_LEVELS.forEach((lvl) => {
    map[lvl] = JSON.parse(JSON.stringify(DEFAULT_GAME_RULES));
  });
  return map;
};

export const SettingsProvider = ({ children }) => {
  const [rulesByLevel, setRulesByLevel] = useState(buildDefaultLevelRules);
  const [preferences, setPreferences] = useState({
    soundEnabled: true,
    vibrationEnabled: false,
    playerTimeMinutes: 0,
  });
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const hydrate = async () => {
      const [storedLevelRules, storedPrefs] = await Promise.all([
        loadLevelRules(),
        loadDevicePreferences(),
      ]);
      setRulesByLevel(storedLevelRules);
      setPreferences(storedPrefs);
      setSoundEnabled(storedPrefs.soundEnabled);
      setIsLoaded(true);
    };
    hydrate();
  }, []);

  const getRulesForLevel = (level) =>
    rulesByLevel[level] || DEFAULT_GAME_RULES;

  // applyToAll=true -> the same rules are written to every level.
  // Otherwise only the given level is updated.
  const updateRulesForLevel = async (level, updatedRules, applyToAll = false) => {
    let next = { ...rulesByLevel };
    if (applyToAll) {
      ALL_LEVELS.forEach((lvl) => {
        next[lvl] = JSON.parse(JSON.stringify(updatedRules));
      });
    } else {
      next[level] = updatedRules;
    }
    const saved = await saveLevelRules(next);
    setRulesByLevel(saved);
    return saved;
  };

  // Backwards-compatible helper: applies rules to every level.
  const updateRules = async (updatedRules) =>
    updateRulesForLevel(ALL_LEVELS[0], updatedRules, true);

  const updatePreferences = async (partialPrefs) => {
    const next = { ...preferences, ...partialPrefs };
    const saved = await saveDevicePreferences(next);
    setPreferences(saved);
    setSoundEnabled(saved.soundEnabled);
  };

  // Compatibility: existing reference screens (Letters, How to Play, level
  // lists) read `rules`. It now reflects Level 1's rules; gameplay creation
  // uses getRulesForLevel(selectedLevel) instead.
  const rules = getRulesForLevel(ALL_LEVELS[0]);

  return (
    <SettingsContext.Provider
      value={{
        rules,
        rulesByLevel,
        getRulesForLevel,
        updateRulesForLevel,
        preferences,
        isLoaded,
        updateRules,
        updatePreferences,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);

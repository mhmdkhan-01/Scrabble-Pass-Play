import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  loadActiveRules,
  saveActiveRules,
  loadDevicePreferences,
  saveDevicePreferences,
} from '../database/rulesRepository';
import { DEFAULT_GAME_RULES } from '../constants/defaultRules';

const SettingsContext = createContext(null);

export const SettingsProvider = ({ children }) => {
  const [rules, setRules] = useState(DEFAULT_GAME_RULES);
  const [preferences, setPreferences] = useState({
    soundEnabled: true,
    vibrationEnabled: false,
    playerTimeMinutes: 0,
  });
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const hydrate = async () => {
      const [storedRules, storedPrefs] = await Promise.all([
        loadActiveRules(),
        loadDevicePreferences(),
      ]);
      setRules(storedRules);
      setPreferences(storedPrefs);
      setIsLoaded(true);
    };
    hydrate();
  }, []);

  const updateRules = async (updatedRules) => {
    const saved = await saveActiveRules(updatedRules);
    setRules(saved);
  };

  const updatePreferences = async (partialPrefs) => {
    const next = { ...preferences, ...partialPrefs };
    const saved = await saveDevicePreferences(next);
    setPreferences(saved);
  };

  return (
    <SettingsContext.Provider
      value={{
        rules,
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
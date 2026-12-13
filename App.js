import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { SettingsProvider, useSettings } from './src/context/SettingsContext';
import AppNavigator from './src/navigation/AppNavigator';
import ScrabbleLoader from './src/components/common/ScrabbleLoader';

const AppContent = () => {
  const { isLoaded } = useSettings();

  if (!isLoaded) {
    return <ScrabbleLoader subtitle="Loading game rules..." />;
  }

  return (
    <NavigationContainer>
      <AppNavigator />
    </NavigationContainer>
  );
};

const App = () => {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <AppContent />
      </SettingsProvider>
    </SafeAreaProvider>
  );
};

export default App;

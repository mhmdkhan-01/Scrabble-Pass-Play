import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import WelcomeScreen from '../screens/WelcomeScreen';
import HowToPlayScreen from '../screens/HowToPlayScreen';
import LettersScreen from '../screens/LettersScreen';
import BottomTabNavigator from './BottomTabNavigator';
import GameModeScreen from '../screens/GameModeScreen';
import PlayersSetupScreen from '../screens/PlayersSetupScreen';
import PassDeviceScreen from '../screens/PassDeviceScreen';
import GameScreen from '../screens/GameScreen';
import ExchangeTilesScreen from '../screens/ExchangeTilesScreen';
import InGameSettingsScreen from '../screens/InGameSettingsScreen';
import ResultsScreen from '../screens/ResultsScreen';
import SummaryScreen from '../screens/SummaryScreen';
import RulesEditorScreen from '../screens/RulesEditorScreen';
const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  return (
    <Stack.Navigator
      initialRouteName="Welcome"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="HowToPlay" component={HowToPlayScreen} />
      <Stack.Screen name="Letters" component={LettersScreen} />
      <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
      <Stack.Screen name="GameMode" component={GameModeScreen} />
      <Stack.Screen name="PlayersSetup" component={PlayersSetupScreen} />
      <Stack.Screen name="PassDevice" component={PassDeviceScreen} />
      <Stack.Screen name="Game" component={GameScreen} />
      <Stack.Screen name="ExchangeTiles" component={ExchangeTilesScreen} />
      <Stack.Screen name="InGameSettings" component={InGameSettingsScreen} />
      <Stack.Screen name="Results" component={ResultsScreen} />
      <Stack.Screen name="Summary" component={SummaryScreen} />
      <Stack.Screen name="RulesEditor" component={RulesEditorScreen} />
    </Stack.Navigator>
  );
};

export default AppNavigator;
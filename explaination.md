# Scrabble Pass & Play — Code Explanation

Step-by-step walkthrough of every folder and file, with code snippets.

## Root Folder

### File: App.js
App root composing providers and navigation.
```js
const App = () => {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </SettingsProvider>
    </SafeAreaProvider>
  );
};
```
Purpose: Provide safe-area insets, settings context, and navigation to all screens.

### File: index.js
React Native bootstrap.
```js
AppRegistry.registerComponent(appName, () => App);
```
Purpose: Register the app component so native launchers render it.

### File: package.json
Manifest listing dependencies: React Native, navigation, SQLite, vector icons, document picker, FS, Jest, etc.

### File: App.tsx
Unused default template (dead code).

## Folder: src/context

### File: SettingsContext.js
Settings provider hydrating rules/preferences from SQLite.
```js
const SettingsContext = createContext(null);
export const SettingsProvider = ({ children }) => { ... }
```
Purpose: Global access to game rules and device preferences across the app.

### File: GameContext.js
Empty placeholder (unused).

## Folder: src/navigation

### File: AppNavigator.js
Root stack navigator with all screens.
```js
const Stack = createNativeStackNavigator();
<Stack.Navigator initialRouteName="Welcome" ...>
```

### File: BottomTabNavigator.js
Bottom tabs: Home, MyGames, Settings.
```js
const Tab = createBottomTabNavigator();
```

## Folder: src/engine

### File: bagManager.js
Tile bag creation, shuffling, drawing, exchange.
```js
export const createShuffledBag = (tilesConfig) => { ... Fisher-Yates ... }
export const drawTilesFromBag = (bag, count) => { ... }
export const exchangeRackTiles = (bag, rack, selectedTileIds) => { ... }
```

### File: wordValidator.js
Board move geometry + dictionary validation.
```js
export const analyzeBoardMove = (lockedBoard, placements, rules) => { ... }
export const validateTurnSubmission = async (...) => { ... }
```

### File: scoreCalculator.js
Turn scoring with multipliers and bingo.
```js
export const scoreSingleWord = (wordObj) => { ... }
export const calculateTurnScore = (formedWords, placementsCount, rules) => { ... }
```

## Folder: src/database

### File: db.js
SQLite singleton + schema init.
```js
export const getDBConnection = async () => { ... }
export const initDatabase = async () => { ... }
```

### File: gamesRepository.js
Match CRUD.
```js
export const saveMatch = async (match) => { ... }
export const getMatchById = async (id) => { ... }
```

### File: dictionaryRepository.js
Custom dictionary import + validation.
```js
export const importLevelDictionary = async (level, fileName, rawTextContent) => { ... }
export const isWordValidForLevel = async (level, word) => { ... }
```

### File: rulesRepository.js
Active rules + device preferences key/value.
```js
export const loadActiveRules = async () => { ... }
export const saveActiveRules = async (rules) => { ... }
```

## Folder: src/constants

### File: defaultRules.js
Standard English tile distribution and defaults.
```js
export const DEFAULT_GAME_RULES = { ... }
export const getTotalTilesCount = () => { ... }
```

### File: boardLayout.js
Board size and multiplier map.
```js
export const BOARD_SIZE = 15;
export const CENTER_COORD = { row: 7, col: 7 };
export const BOARD_MULTIPLIERS = [ ... ];
```

## Folder: src/theme

### File: colors.js
Design tokens palette.

### File: typography.js
Text scales and spacing.

## Folder: src/components/game

### File: ScrabbleBoard.js
Renders 15x15 grid, handles cell press.

### File: TileRack.js
Renders rack slots and selection.

### File: WordPreviewBar.js
Shows current word + points preview.

### File: ScoreHeader.js
Top bar with scores and controls.

### File: BoardCell.js
Empty placeholder (unused).

## Folder: src/components/common

### File: ScreenHeader.js
Reusable header.

### File: PrimaryButton.js
Empty placeholder (unused).

### File: PlayerAvatar.js
Empty placeholder (unused).

## Folder: src/components/modals

### File: PassTurnModal.js
Pass turn confirmation dialog.

### File: PauseGameModal.js
Pause confirmation dialog.

### File: BlankTileModal.js
Blank tile letter assignment grid.

## Folder: src/screens

### File: WelcomeScreen.js
Landing page with Play / How to Play.

### File: HomeScreen.js
Dashboard with saved games and resume.

### File: MyGamesScreen.js
Saved matches library.

### File: SettingsScreen.js
Settings, dictionary upload, clear games.

### File: GameModeScreen.js
Level + player count selection.

### File: PlayersSetupScreen.js
Player names, bag init, save match.

### File: PassDeviceScreen.js
Privacy hand-off screen.

### File: GameScreen.js
Main gameplay loop.

### File: ExchangeTilesScreen.js
Tile exchange flow.

### File: InGameSettingsScreen.js
In-match settings + end game.

### File: ResultsScreen.js
Final results and winner.

### File: SummaryScreen.js
Match details.

### File: RulesEditorScreen.js
Custom rule editor.

### File: HowToPlayScreen.js
Tutorial.

### File: LettersScreen.js
Letter reference grid.

## Folder: src

### File: (root of src)
Contains subfolders above.

---

End of explanation.

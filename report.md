# Scrabble Pass & Play — Comprehensive Project Report

**Project:** ScrabblePassAndPlay
**Platform:** React Native (0.88.1), React 19.3.0
**Worktree:** D:\Uni project\ScrabblePassAndPlay
**Analysis date:** 2026-12-03
**Scope:** All source files under src/ (excluding node_modules), plus root entry/config files
**Status:** Read-only analysis. No files were modified.

## 1. Executive Summary (Non-Technical)

Scrabble Pass & Play is an offline, local multiplayer word game for one shared mobile device. Two to four players sit around a single phone/tablet and take turns placing letter tiles on a 15x15 Scrabble board. After each move, pass, or exchange, the active player passes the device to the next player; a dedicated "Pass Device" privacy screen hides tiles so opponents cannot see the incoming player's rack.

The app is entirely offline — no accounts, no network, no cloud sync. All game state persists in a local SQLite database on the device, so matches can be resumed later. Players can customize game rules (tile values, quantities, rack size, bonuses) and upload custom per-level dictionaries for word validation.

### High-level user journey
1. Welcome -> choose Play (Home tab stack) or How to Play.
2. Home -> view saved in-progress/completed games; tap New Game.
3. Game Mode -> choose level (1-8) and player count (2 or 4).
4. Players Setup -> enter names; game is initialized (shuffled bag, dealt racks, empty board) and saved to SQLite.
5. Pass Device -> privacy screen naming the next player; tap Continue.
6. Game -> the main play screen: place tiles, submit word, pass, exchange, shuffle, undo, pause.
7. Results / Summary -> final scores, winner, stats, highest words; option to play again.
8. Settings (tab) -> sound/vibration, player time limit, dictionary upload per level, rules editor, clear saved games.

## 2. App Flow

### Navigation topology
- Root stack navigator (AppNavigator.js, createNativeStackNavigator) — initial route Welcome, headerShown false, slide_from_right animation.
- Bottom tab navigator (BottomTabNavigator.js, createBottomTabNavigator) — three tabs: Home, MyGames, Settings. Nested inside the stack as the MainTabs route.

### Route map (stack screens)
| Screen | File | Role |
|---|---|---|
| Welcome | src/screens/WelcomeScreen.js | Splash/landing with Play & How to Play buttons |
| HowToPlay | src/screens/HowToPlayScreen.js | Rules tutorial; links to Letters screen |
| Letters | src/screens/LettersScreen.js | Letter point/quantity reference grid |
| MainTabs | src/navigation/BottomTabNavigator.js | Bottom tabs: Home / MyGames / Settings |
| GameMode | src/screens/GameModeScreen.js | Level + player count selection |
| PlayersSetup | src/screens/PlayersSetupScreen.js | Name entry; initializes & saves new match |
| PassDevice | src/screens/PassDeviceScreen.js | Privacy hand-off screen (tiles hidden) |
| Game | src/screens/GameScreen.js | Main gameplay board/rack |
| ExchangeTiles | src/screens/ExchangeTilesScreen.js | Tile exchange flow |
| InGameSettings | src/screens/InGameSettingsScreen.js | In-match prefs + end-game confirmation |
| Results | src/screens/ResultsScreen.js | Final scores + winner |
| Summary | src/screens/SummaryScreen.js | Match details (in-progress or completed) |
| RulesEditor | src/screens/RulesEditorScreen.js | Custom rule/tile configuration |

### Key flow transitions
- Welcome -> MainTabs (Play) or HowToPlay
- Home -> GameMode (New Game)
- GameMode -> PlayersSetup (params: level, playerCount)
- PlayersSetup -> PassDevice via navigation.replace (params: gameId, isResuming: false)
- PassDevice -> Game (Continue)
- Game -> ExchangeTiles -> PassDevice (exchange ends turn)
- Game -> Results (game over) or PassDevice (next turn)
- Game -> InGameSettings (pause/settings)
- InGameSettings -> Results (End Game)
- Results -> GameMode (Play Again) / Summary / MainTabs Home
- Home -> PassDevice (Resume in-progress game) or Summary (recent completed games)

## 3. Navigation Architecture

### src/navigation/AppNavigator.js
A native-stack navigator (@react-navigation/native-stack). All screens share headerShown: false and slide_from_right animation. The MainTabs screen hosts the bottom-tab navigator as a nested navigator.

### src/navigation/BottomTabNavigator.js
A bottom-tab navigator (@react-navigation/bottom-tabs) with Feather icons:
- Home (home icon) — HomeScreen
- MyGames (grid icon) — MyGamesScreen
- Settings (settings icon) — SettingsScreen

Platform-aware tab bar height (iOS 84px, Android 64px). Active tint = primary green; inactive = muted text.

### Entry wiring
index.js registers App (from App.js). App.js composes:
SafeAreaProvider -> SettingsProvider -> NavigationContainer -> AppNavigator
Note: App.tsx is the unused default RN template (references @react-native/new-app-screen); the real app logic lives in App.js.

## 4. State Management

There is no global state library (no Redux, Zustand, or Context for game state). State is managed via:

### 4.1 React Context — Settings only
src/context/SettingsContext.js (SettingsProvider) wraps the whole app. It provides:
- rules — active game rules config (loaded from SQLite app_settings or defaults)
- preferences — device preferences (sound, vibration, playerTimeMinutes)
- isLoaded — hydration flag
- updateRules(rules) — persists + sets rules
- updatePreferences(partial) — merges + persists preferences

Hydration happens once on mount via useEffect. Custom rule edits in RulesEditorScreen mark ruleSetName = 'Custom Rules' and apply to new games only; in-progress games keep their rulesSnapshot.

### 4.2 Local component state
Every screen manages its own UI state with useState:
- GameScreen: match, selectedTileId, pendingPlacements, blankTargetCoord, modals visibility, feedbackBanner, isSubmitting, livePreview
- PlayersSetupScreen: names, errors, isStarting
- ExchangeTilesScreen: match, selectedIds
- SettingsScreen: selectedLevel, levelDropdownOpen, dictMeta, showClearConfirm
- MyGamesScreen / HomeScreen: inProgressGames, completedGames, activeTab (with useFocusEffect refetch on focus)

### 4.3 Persistence layer (source of truth)
SQLite database (react-native-sqlite-storage) is the persistent store. Matches are loaded on demand via getMatchById and saved via saveMatch (INSERT OR REPLACE). The GameContext.js file exists but is empty (0 lines) — unused.

## 5. Database Layer

All under src/database/, built on react-native-sqlite-storage (promises enabled). Database file: scrabble_pass_play.db.

### src/database/db.js
Singleton connection manager (getDBConnection). initDatabase creates four tables:
- app_settings — key/value store (active rules, device preferences)
- games — one row per match; stores full match state as JSON blobs (board_json, bag_json, players_json, rules_snapshot_json) plus scalar metadata (status, level, player_count, rounds, turn index, timers, counters, timestamps)
- level_dictionaries — custom words per level (composite PK: level + word)
- dictionary_meta — per-level import metadata (file_name, word_count, updated_at)

### src/database/gamesRepository.js
- saveMatch(match) — upsert a full match (JSON-serializes board/bag/players/rules)
- getMatchById(id) — load single match, parses JSON blobs back to objects
- getAllMatches() — all matches ordered by updated_at DESC
- clearAllMatches() — delete all games (used by Settings "Clear Saved Games")

### src/database/dictionaryRepository.js
- importLevelDictionary(level, fileName, rawTextContent) — parses uploaded .txt (split lines, trim, uppercase, validate ^[A-Z]{2,15}$, dedupe), batch-inserts in chunks of 450 inside a transaction, upserts dictionary_meta
- getDictionaryMetaForLevel(level) — import metadata
- isWordValidForLevel(level, word) — if no custom dictionary for the level, accepts any 2-15 letter alphabetic word; otherwise checks level_dictionaries

### src/database/rulesRepository.js
- loadActiveRules / saveActiveRules — app_settings key active_game_rules (falls back to DEFAULT_GAME_RULES)
- loadDevicePreferences / saveDevicePreferences — key device_preferences (soundEnabled, vibrationEnabled, playerTimeMinutes)

### Data model summary
games: id, status, level, player_count, current_round, current_turn_index, time_limit_minutes, duration_seconds, total_turns, words_played, board_json, bag_json, players_json, rules_snapshot_json, created_at, updated_at
players: {id, name, score, wordsCount, highestWord, rack[], remainingSeconds}
board: 15x15 array of {id, letter, points, isBlank, isNew} or null
bag: [{id, letter, points, isBlank}, ...]

## 6. Game Engine (Scrabble Logic)

All under src/engine/. Pure functions (no React), easy to unit test.

### src/engine/bagManager.js
- createShuffledBag(tilesConfig) — expands tile config into individual tile objects (id: tile_<letter>_<uid>, letter, isBlank, points), then Fisher-Yates shuffles
- shuffleArray(items) — Fisher-Yates shuffle (used for bag creation, rack shuffle, and returning exchanged tiles)
- drawTilesFromBag(bag, count) — takes from front of bag; returns {drawn, remainingBag}
- exchangeRackTiles(bag, rack, selectedTileIds) — removes selected tiles from rack, returns them to bag, draws replacements, reshuffles bag back; resets blank tile letter to '' when returned

### src/engine/wordValidator.js
- isBoardEmpty(board) — true if no locked tiles
- extractContiguousWord(mergedBoard, startRow, startCol, isHorizontal) — walks a row/column to extract the full contiguous word and its cells
- analyzeBoardMove(lockedBoard, placements, rules) — geometry validation:
  1. At least one placement
  2. No placement on occupied square
  3. First move must cover center square (if mustCoverCenterOnFirstMove)
  4. All tiles in a single row or column
  5. Contiguity (no gaps between min/max coordinates)
  6. Connectivity: non-first moves must touch an existing locked tile
  7. Collects the main word + all perpendicular cross-words (length >= 2)
- validateTurnSubmission(...) — runs geometry analysis, then asynchronously checks every formed word against the level dictionary via SQLite; returns isValid, error info, and formedWords

### src/engine/scoreCalculator.js
- scoreSingleWord(wordObj) — sums letter points; applies DL/TL only to newly placed tiles (isNew === true); DW/TW multiply the word total only when first covered
- calculateTurnScore(formedWords, placementsCount, rules) — sums all formed words; adds bingo bonus if placementsCount >= rackSize; returns totalPoints, primaryWord, bestWordEntry, bingoApplied

### Scoring rules
- Standard Hasbro distribution (100 tiles: A x9/1pt ... Z x1/10pt, BLANK x2/0pt)
- Multipliers applied only on squares newly covered this turn
- Bingo (50pt bonus) when all rack tiles used in one turn

## 7. Components Inventory

### Game components (src/components/game/)
| File | Lines | Purpose |
|---|---|---|
| ScrabbleBoard.js | 188 | Renders 15x15 grid. Computes cell size from window width. Shows locked tiles, pending placements (highlighted border), premium squares (TW/DW/TL/DL) with colors. Handles cell press -> onCellPress(row, col, isPending) |
| TileRack.js | 97 | Renders the active player's rack as fixed slots (rackSize). Shows placed tiles as empty slots. Highlights selected tile (golden, lifted). Blank shows star. |
| WordPreviewBar.js | 59 | Small pill bar showing the current main word and +points preview; null when no word |
| ScoreHeader.js | 289 | Top in-game bar: back arrow, Game title, Pass & Play pill, Level, bag count, settings gear, and per-player score cards (compact for 4 players) |
| BoardCell.js | 0 | Empty file (placeholder, unused) |

### Common components (src/components/common/)
| File | Lines | Purpose |
|---|---|---|
| ScreenHeader.js | 70 | Reusable header: optional back arrow, title, subtitle, optional right element |
| PrimaryButton.js | 0 | Empty file (placeholder, unused) |
| PlayerAvatar.js | 0 | Empty file (placeholder, unused) |

### Modals (src/components/modals/)
| File | Lines | Purpose |
|---|---|---|
| PassTurnModal.js | 128 | Confirmation dialog (coral "Pass Turn" / mint "Continue Playing") with overlay backdrop |
| PauseGameModal.js | 161 | Pause confirmation with info note ("can be resumed from Home Screen") |
| BlankTileModal.js | 111 | A-Z grid to assign a letter to a blank tile |

## 8. Screens Inventory (16 files)

| File | Lines | Purpose | How it works |
|---|---|---|---|
| WelcomeScreen.js | 274 | Landing page | Static hero with tilted "GAME" tiles, mini multiplier board banner, Play -> MainTabs, How to Play -> HowToPlay |
| HomeScreen.js | 420 | Dashboard (tab) | useFocusEffect reloads matches via getAllMatches. Shows hero banner, New Game button, active saved-game resume card (with scores/next turn), recent completed games (tap -> Summary) |
| MyGamesScreen.js | 358 | Saved matches library (tab) | Segmented tabs (In Progress / Completed). useFocusEffect refetches. Each game card shows players, scores, next player/winner, Details (-> Summary) and Resume/Results buttons |
| SettingsScreen.js | 590 | App settings (tab) | Sound/vibration toggles, player time chips (±5 min), dictionary upload per level (@react-native-documents/picker + RNFS fetch -> importLevelDictionary), RulesEditor nav link, Clear Saved Games (-> clearAllMatches) |
| GameModeScreen.js | 417 | New game config | Level dropdown (from rules.levels), 2 vs 4 player cards with avatar badges, Continue -> PlayersSetup |
| PlayersSetupScreen.js | 369 | Player name entry | Validates non-empty names, builds shuffled bag, deals rackSize tiles per player, creates empty 15x15 board, saves match via saveMatch, navigation.replace to PassDevice |
| PassDeviceScreen.js | 338 | Privacy hand-off | Shows active player avatar, "Pass to {name}", score cards for all players, hardware back button blocked (BackHandler), Continue -> Game |
| GameScreen.js | 638 | Main gameplay | Loads match via getMatchById. Live preview effect re-runs validation+scoring on every placement change. Handles tile select/place/recall, blank letter assignment, rack shuffle, undo, submit word (full validation -> lock tiles -> refill rack -> advance turn -> save -> PassDevice or Results), pass turn, pause, exchange open |
| ExchangeTilesScreen.js | 366 | Tile exchange | Select rack tiles, confirm -> exchangeRackTiles, advance turn, save, -> PassDevice. Guarded by allowExchangeMinBag |
| InGameSettingsScreen.js | 334 | In-match settings | Sound/vibration toggles, current player summary, End Game confirmation -> sets status completed, saves, -> Results |
| ResultsScreen.js | 405 | Final results | Ranks players by score, detects ties, winner trophy card, duration/words-played stats, Play Again / Home / Summary actions. Exports formatDurationLabel |
| SummaryScreen.js | 382 | Match details | Re-uses formatDurationLabel from ResultsScreen. Shows status banner, player score/words cards, highest-word cards (gold/mint alternating), totals (turns/duration/words), Resume (in-progress) or Results (completed) |
| RulesEditorScreen.js | 626 | Rule customization | Draft rules (deep copy), steppers for rackSize/bingoBonus/allowExchangeMinBag, toggle for center-start, per-letter points & quantity steppers, validation (bag >= rackSizex2), Save -> updateRules, Reset to standard defaults |
| HowToPlayScreen.js | 283 | Tutorial | 5 rule cards (place words, letter values -> Letters, premium squares, score turn, pass/exchange), privacy callout. Uses active rules for sample tile points/bingo |
| LettersScreen.js | 129 | Letter reference | 3-column grid of all letters from active rules with points & quantity; summary of total tiles, blanks |

## 9. File-by-File Detailed Reference

### Root / configuration
| Path | Purpose |
|---|---|
| /App.js | Actual app entry. Composes SafeAreaProvider, SettingsProvider, NavigationContainer, AppNavigator. |
| /index.js | AppRegistry.registerComponent bootstrapping App from App.js. |
| /App.tsx | Unused default RN template (references @react-native/new-app-screen). |
| /package.json | Dependencies: RN 0.88.1, React 19, @react-navigation/* (native, native-stack, bottom-tabs), react-native-sqlite-storage, react-native-safe-area-context, react-native-vector-icons (Feather), @react-native-documents/picker, react-native-fs. Jest + Prettier + ESLint dev deps. |
| /tsconfig.json | Extends @react-native/typescript-config; project is predominantly .js despite TS config. |
| /app.json | App manifest (name used by index.js). |
| /README.md | Generic RN getting-started docs (not project-specific). |

### Context
| Path | Purpose |
|---|---|
| /src/context/SettingsContext.js | Settings provider: hydrates rules + preferences from SQLite, exposes update functions. |
| /src/context/GameContext.js | Empty (0 lines) — unused placeholder. |

### Navigation
| Path | Purpose |
|---|---|
| /src/navigation/AppNavigator.js | Root stack navigator with all 14 screens; Welcome initial route. |
| /src/navigation/BottomTabNavigator.js | Bottom tabs: Home, MyGames, Settings. |

### Engine
| Path | Purpose |
|---|---|
| /src/engine/bagManager.js | Tile bag creation/shuffling, drawing, and exchange logic. |
| /src/engine/wordValidator.js | Board move geometry validation + dictionary-backed word validation. |
| /src/engine/scoreCalculator.js | Turn scoring with DL/TL/DW/TW and bingo bonus. |

### Database
| Path | Purpose |
|---|---|
| /src/database/db.js | SQLite singleton + schema init (4 tables). |
| /src/database/gamesRepository.js | CRUD for matches (save/get/getAll/clearAll). |
| /src/database/dictionaryRepository.js | Custom dictionary import + per-level word validation. |
| /src/database/rulesRepository.js | Active rules + device preferences key/value storage. |

### Constants
| Path | Purpose |
|---|---|
| /src/constants/defaultRules.js | Standard English tile distribution (100 tiles), default game rules, getTotalTilesCount(). |
| /src/constants/boardLayout.js | BOARD_SIZE=15, CENTER_COORD={7,7}, full 15x15 multiplier map (TW/DW/TL/DL). |

### Theme
| Path | Purpose |
|---|---|
| /src/theme/colors.js | Design tokens: primary green, secondary mint, coral, golden, wood/tile backgrounds, premium square colors, neutrals, danger, overlay, 4 pastel player avatar backgrounds. |
| /src/theme/typography.js | Text scales (display/heading/subHeading/bodyBold/body/caption) and spacing scale (xs-xxxl). |

### Screens (detail above in section 8)

### Components (detail above in section 7)

## 10. Design System

- Palette: Forest green primary (#287A50), soft mint secondary (#DFF0E3), warm cream background (#FFFDF7), wood (#E9D5B3), tile (#F7E9CF), coral accent (#F47C5B), golden highlight (#F4C95D), danger red (#B83A2D), overlay rgba(26,28,27,0.72).
- Premium square colors: DL #BFE3F4, TL #72B9DE, DW #F5B8B0, TW #EA746C.
- Player avatars: 4 pastel circles (mint, blush pink, soft yellow, sky blue) cycled by player index.
- Typography: Display 32/800 -> caption 11/500; spacing xs(4) to xxxl(40).
- Modals: Transparent fade modals with dark overlay, white rounded dialog (24px radius), coral confirm / mint cancel pattern.

## 11. Technical Assessment & Observations

### Strengths
- Clean separation of concerns: engine (pure logic), database (repository pattern), navigation (stack + tabs), theme (design tokens), context (settings only).
- Offline-first: SQLite persists full match state; resume works across app restarts.
- Pass-and-play privacy: Dedicated PassDevice screen + blocked hardware back button prevents cheating between turns.
- Customizable: Rule editor + per-level dictionary import make it adaptable.
- Live preview: GameScreen recomputes validity + score on every placement change via an effect.

### Notable gaps / risks
1. Three empty placeholder files exist but are unused: src/components/game/BoardCell.js, src/components/common/PrimaryButton.js, src/components/common/PlayerAvatar.js, and src/context/GameContext.js. These suggest planned refactoring that was never completed.
2. App.tsx (default template) is the file referenced by tsconfig, but App.js is the actual runtime entry. The .tsx file is dead code that could confuse contributors.
3. SettingsScreen.js line 24 has a malformed import: import {getTotalTilesCount} from '../constants/defaultRules' (no space, on its own line) — works syntactically but inconsistent with the rest of the codebase.
4. No automated tests exist for the engine (despite Jest being configured and @types/jest installed). The pure engine functions (wordValidator, scoreCalculator, bagManager) are ideal unit-test candidates but have no __tests__ coverage under src/. (__tests__/ exists at root but was not part of the src/ scope.)
5. Timer/turn time limit is stored in match metadata and player remainingSeconds, but no active countdown UI or auto-forfeit logic appears in the screens — the time limit field is informational only.
6. SettingsScreen imports RNFS but only uses fetch(file.uri) to read the chosen file; RNFS is imported but not visibly used in the read path (may be used implicitly by the picker integration).
7. Navigation uses navigation.replace for turn handoffs (Game -> PassDevice, PlayersSetup -> PassDevice), which keeps the stack clean and prevents back-navigation into mid-game screens — good UX for pass-and-play.
8. Blank tile handling: letter assignment happens in GameScreen via BlankTileModal; the assigned letter is stored on the tile object but the tile remains isBlank: true (letter is derived for scoring/display). Dictionary validation uppercases letters, so blanks assigned a letter validate correctly.

## 12. Complete Source File Inventory (absolute paths)

### Root (3 used + 1 unused template)
1. D:\Uni project\ScrabblePassAndPlay\App.js — app root (navigation + providers)
2. D:\Uni project\ScrabblePassAndPlay\index.js — AppRegistry entry
3. D:\Uni project\ScrabblePassAndPlay\App.tsx — unused default template
4. D:\Uni project\ScrabblePassAndPlay\package.json — manifest/dependencies
5. D:\Uni project\ScrabblePassAndPlay\tsconfig.json — TS config
6. D:\Uni project\ScrabblePassAndPlay\app.json — app manifest
7. D:\Uni project\ScrabblePassAndPlay\README.md — generic RN docs

### src/context (2)
8. D:\Uni project\ScrabblePassAndPlay\src\context\SettingsContext.js — settings provider
9. D:\Uni project\ScrabblePassAndPlay\src\context\GameContext.js — empty (unused)

### src/navigation (2)
10. D:\Uni project\ScrabblePassAndPlay\src\navigation\AppNavigator.js — root stack
11. D:\Uni project\ScrabblePassAndPlay\src\navigation\BottomTabNavigator.js — bottom tabs

### src/engine (3)
12. D:\Uni project\ScrabblePassAndPlay\src\engine\bagManager.js
13. D:\Uni project\ScrabblePassAndPlay\src\engine\wordValidator.js
14. D:\Uni project\ScrabblePassAndPlay\src\engine\scoreCalculator.js

### src/database (4)
15. D:\Uni project\ScrabblePassAndPlay\src\database\db.js
16. D:\Uni project\ScrabblePassAndPlay\src\database\gamesRepository.js
17. D:\Uni project\ScrabblePassAndPlay\src\database\dictionaryRepository.js
18. D:\Uni project\ScrabblePassAndPlay\src\database\rulesRepository.js

### src/constants (2)
19. D:\Uni project\ScrabblePassAndPlay\src\constants\defaultRules.js
20. D:\Uni project\ScrabblePassAndPlay\src\constants\boardLayout.js

### src/theme (2)
21. D:\Uni project\ScrabblePassAndPlay\src\theme\colors.js
22. D:\Uni project\ScrabblePassAndPlay\src\theme\typography.js

### src/components/game (5)
23. D:\Uni project\ScrabblePassAndPlay\src\components\game\ScrabbleBoard.js
24. D:\Uni project\ScrabblePassAndPlay\src\components\game\TileRack.js
25. D:\Uni project\ScrabblePassAndPlay\src\components\game\WordPreviewBar.js
26. D:\Uni project\ScrabblePassAndPlay\src\components\game\ScoreHeader.js
27. D:\Uni project\ScrabblePassAndPlay\src\components\game\BoardCell.js — empty (unused)

### src/components/common (3)
28. D:\Uni project\ScrabblePassAndPlay\src\components\common\ScreenHeader.js
29. D:\Uni project\ScrabblePassAndPlay\src\components\common\PrimaryButton.js — empty (unused)
30. D:\Uni project\ScrabblePassAndPlay\src\components\common\PlayerAvatar.js — empty (unused)

### src/components/modals (3)
31. D:\Uni project\ScrabblePassAndPlay\src\components\modals\PassTurnModal.js
32. D:\Uni project\ScrabblePassAndPlay\src\components\modals\PauseGameModal.js
33. D:\Uni project\ScrabblePassAndPlay\src\components\modals\BlankTileModal.js

### src/screens (16)
34. D:\Uni project\ScrabblePassAndPlay\src\screens\WelcomeScreen.js
35. D:\Uni project\ScrabblePassAndPlay\src\screens\HomeScreen.js
36. D:\Uni project\ScrabblePassAndPlay\src\screens\MyGamesScreen.js
37. D:\Uni project\ScrabblePassAndPlay\src\screens\SettingsScreen.js
38. D:\Uni project\ScrabblePassAndPlay\src\screens\GameModeScreen.js
39. D:\Uni project\ScrabblePassAndPlay\src\screens\PlayersSetupScreen.js
40. D:\Uni project\ScrabblePassAndPlay\src\screens\PassDeviceScreen.js
41. D:\Uni project\ScrabblePassAndPlay\src\screens\GameScreen.js
42. D:\Uni project\ScrabblePassAndPlay\src\screens\ExchangeTilesScreen.js
43. D:\Uni project\ScrabblePassAndPlay\src\screens\InGameSettingsScreen.js
44. D:\Uni project\ScrabblePassAndPlay\src\screens\ResultsScreen.js
45. D:\Uni project\ScrabblePassAndPlay\src\screens\SummaryScreen.js
46. D:\Uni project\ScrabblePassAndPlay\src\screens\RulesEditorScreen.js
47. D:\Uni project\ScrabblePassAndPlay\src\screens\HowToPlayScreen.js
48. D:\Uni project\ScrabblePassAndPlay\src\screens\LettersScreen.js

Total source files under src/: 35 (4 empty/unused placeholders + 31 active).

This report is suitable for saving as report.md. No files were modified during this analysis.

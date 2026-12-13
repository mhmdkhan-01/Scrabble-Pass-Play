Analyzed rulesRepository.js:L1-105
Analyzed BottomTabNavigator.js:L1-64

Here is the complete architecture and walkthrough of **ScrabblePassAndPlay**, based on the actual codebase.

---

### 1. SQLite Database Tables (`scrabble_pass_play.db`)
Defined and migrated in [db.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/database/db.js):

#### 1) `app_settings`
- **Why it exists:** Stores app-wide configuration as key-value JSON pairs so custom rules and device preferences survive app restarts without needing a rigid column for every rule field.
- **Columns:**
  - `key` (`TEXT PRIMARY KEY`): Identifier (`'level_game_rules'`, `'device_preferences'`, or legacy `'active_game_rules'`).
  - `value` (`TEXT NOT NULL`): JSON-serialized object (e.g., per-level rules map for Levels `1–8`, or `{ soundEnabled, vibrationEnabled, playerTimeMinutes }`).

#### 2) `games`
- **Why it exists:** Persists every Pass & Play match (both `in_progress` and `completed`) so players can pause, resume, or review match summaries offline.
- **Columns:**
  - `id` (`TEXT PRIMARY KEY`): Unique match ID.
  - `status` (`TEXT NOT NULL`): `'in_progress'` or `'completed'`.
  - `level` (`INTEGER NOT NULL`): Selected difficulty/rule level (`1–8`).
  - `player_count` (`INTEGER NOT NULL`): `2` or `4`.
  - `current_round` (`INTEGER NOT NULL`): Current round number.
  - `current_turn_index` (`INTEGER NOT NULL`): Index into `players` for whose turn it is.
  - `time_limit_minutes` (`INTEGER NOT NULL`): Snapshot of per-player time limit (`0` = no limit).
  - `duration_seconds` (`INTEGER NOT NULL DEFAULT 0`): Total elapsed match time.
  - `total_turns` (`INTEGER NOT NULL DEFAULT 0`): Total turns taken.
  - `words_played` (`INTEGER NOT NULL DEFAULT 0`): Total valid words formed.
  - `consecutive_passes` (`INTEGER NOT NULL DEFAULT 0`): Consecutive pass turns (used to trigger game end on `Auto` or custom pass limit).
  - `winner_id` (`TEXT`): Winning player's ID (if determined, e.g., by resignation).
  - `board_json` (`TEXT NOT NULL`): JSON 15×15 2D array of placed tiles (or `null` cells).
  - `bag_json` (`TEXT NOT NULL`): JSON array of remaining tile objects in the bag.
  - `players_json` (`TEXT NOT NULL`): JSON array of player objects (`id`, `name`, `score`, `rack`, `wordsCount`, `highestWord`, `hasResigned`).
  - `rules_snapshot_json` (`TEXT NOT NULL`): JSON snapshot of the level's rules at match creation so editing rules later does not break active matches.
  - `created_at` (`INTEGER NOT NULL`): Unix timestamp (ms).
  - `updated_at` (`INTEGER NOT NULL`): Unix timestamp (ms) of last save.

#### 3) `level_dictionaries`
- **Why it exists:** Stores custom user-uploaded `.txt` word lists per level for fast offline SQLite word lookup.
- **Columns:**
  - `level` (`INTEGER NOT NULL`): Level `1–8`.
  - `word` (`TEXT NOT NULL`): Uppercase word (`A–Z`, length `2–15`).
  - `PRIMARY KEY (level, word)`

#### 4) `dictionary_meta`
- **Why it exists:** Tracks whether a level has a custom uploaded dictionary and stores its filename and word count without scanning `level_dictionaries`.
- **Columns:**
  - `level` (`INTEGER PRIMARY KEY`): Level `1–8`.
  - `file_name` (`TEXT NOT NULL`): Uploaded `.txt` filename.
  - `word_count` (`INTEGER NOT NULL`): Number of valid unique words imported.
  - `updated_at` (`INTEGER NOT NULL`): Import timestamp (ms).

---

### 2. Where Else Data Is Stored, Why, and in What Form
1. **React Context (`SettingsContext`)** — [SettingsContext.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/context/SettingsContext.js)
   - **Form:** In-memory React state (`rulesByLevel`, `preferences`, `isLoaded`).
   - **Why:** Hydrated once from SQLite (`app_settings`) on app startup so every screen reads rules/preferences synchronously without repeated DB queries.
2. **Bundled Default Dictionaries** — [src/assets/dictionaries/](file:///D:/Uni%20project/ScrabblePassAndPlay/src/assets/dictionaries/level_1_default.txt) (`level_1_default.txt` … `level_8_default.txt`) & Android `dict_level_<n>.txt`
   - **Form:** Plain-text newline-delimited `.txt` files, lazily loaded by [dictionaryRepository.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/database/dictionaryRepository.js) into an in-memory `Map<level, Promise<Set<string>>>` (`bundledWordsByLevel`).
   - **Why:** Provides instant offline word validation per level out of the box without pre-populating thousands of SQLite rows on first install.
3. **Static App Constants** — [defaultRules.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/constants/defaultRules.js), [boardLayout.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/constants/boardLayout.js), [colors.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/theme/colors.js), [typography.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/theme/typography.js)
   - **Form:** Immutable JS objects/arrays (`DEFAULT_GAME_RULES`, `DEFAULT_TILE_DISTRIBUTION`, `BOARD_MULTIPLIERS`, `COLORS`, `SPACING`).
   - **Why:** Fallback defaults, 15×15 multiplier layout, and design tokens.
4. **Audio Assets & Player Cache** — [src/assets/audio/](file:///D:/Uni%20project/ScrabblePassAndPlay/src/assets/audio/tile_place.wav) & [soundManager.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/audio/soundManager.js)
   - **Form:** `.wav` files resolved via `Image.resolveAssetSource` and cached in an in-memory `players` object (`react-native-sound` instances).
   - **Why:** Preloads and reuses native audio players for low-latency SFX.

---

### 3. Step-by-Step Order to Explain the Project
If you are presenting or explaining the codebase from start to finish, walk through it in this exact order:

1. **App Entry & Hydration**
   - [App.js](file:///D:/Uni%20project/ScrabblePassAndPlay/App.js) → wraps the app in `SafeAreaProvider` and `SettingsProvider`, showing [ScrabbleLoader.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/components/common/ScrabbleLoader.js) until `isLoaded` is true.
   - [SettingsContext.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/context/SettingsContext.js) → calls [db.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/database/db.js) and [rulesRepository.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/database/rulesRepository.js) to load level rules and device preferences.
2. **Navigation Structure**
   - [AppNavigator.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/navigation/AppNavigator.js) → Stack navigator starting at `Welcome`, leading to `MainTabs` ([BottomTabNavigator.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/navigation/BottomTabNavigator.js): `Home`, `MyGames`, `Settings`) and all match/editor screens.
3. **Configuration & Admin Rules**
   - [SettingsScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/SettingsScreen.js) → sound/vibration/timer preferences, clear saved games, and entry to `RulesEditor`.
   - [RulesEditorScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/RulesEditorScreen.js) → level-by-level editor (`Start`, `Letters`, `Rules`, `Dictionary` tabs) saving back to `SettingsContext` / SQLite and [dictionaryRepository.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/database/dictionaryRepository.js).
4. **Match Setup Flow**
   - [HomeScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/HomeScreen.js) → "New Game" / resume match.
   - [GameModeScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/GameModeScreen.js) → choose Level (`1–8`) and player count (`2` or `4`).
   - [PlayersSetupScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/PlayersSetupScreen.js) → enters player names, creates shuffled tile bag via [bagManager.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/engine/bagManager.js), snapshots the level's rules, saves the initial match via [gamesRepository.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/database/gamesRepository.js), and navigates to `PassDevice`.
5. **Core Gameplay Loop & Engine**
   - [PassDeviceScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/PassDeviceScreen.js) → hides tiles between turns, then opens `Game`.
   - [GameScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/GameScreen.js) → loads match by `gameId`, renders [ScrabbleBoard.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/components/game/ScrabbleBoard.js), [TileRack.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/components/game/TileRack.js), and [WordPreviewBar.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/components/game/WordPreviewBar.js).
   - Engine on word submit: [wordValidator.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/engine/wordValidator.js) (geometry + dictionary check) → [scoreCalculator.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/engine/scoreCalculator.js) (DL/TL/DW/TW + first-move + bingo) → [turnManager.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/engine/turnManager.js) (next active player & pass-limit check) → `saveMatch` → `PassDevice` or `Results`.
   - Side actions during a turn: [ExchangeTilesScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/ExchangeTilesScreen.js) and [InGameSettingsScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/InGameSettingsScreen.js) (including resignations).
6. **End-Game & History**
   - [ResultsScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/ResultsScreen.js) → final winner/rankings & stats.
   - [MyGamesScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/MyGamesScreen.js) & [SummaryScreen.js](file:///D:/Uni%20project/ScrabblePassAndPlay/src/screens/SummaryScreen.js) → browse and inspect saved/completed matches.
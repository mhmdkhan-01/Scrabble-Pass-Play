import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../components/common/ScreenHeader';
import { COLORS } from '../theme/colors';
import { SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';
import { BOARD_SIZE } from '../constants/boardLayout';
import { createShuffledBag, drawTilesFromBag } from '../engine/bagManager';
import { saveMatch } from '../database/gamesRepository';

const PlayersSetupScreen = ({ route, navigation }) => {
  const { level, playerCount } = route.params;
  const { getRulesForLevel, preferences } = useSettings();

  const [names, setNames] = useState(Array(playerCount).fill(''));
  const [errors, setErrors] = useState(Array(playerCount).fill(false));
  const [isStarting, setIsStarting] = useState(false);

  const timeLimitLabel =
    preferences.playerTimeMinutes > 0
      ? `${preferences.playerTimeMinutes} min`
      : 'No time limit';

  const handleNameChange = (index, value) => {
    const updatedNames = [...names];
    updatedNames[index] = value;
    setNames(updatedNames);

    if (errors[index] && value.trim().length > 0) {
      const updatedErrors = [...errors];
      updatedErrors[index] = false;
      setErrors(updatedErrors);
    }
  };

  const handleStartGame = async () => {
    if (isStarting) return;

    const validationErrors = names.map((n) => n.trim().length === 0);
    if (validationErrors.some(Boolean)) {
      setErrors(validationErrors);
      return;
    }

    setIsStarting(true);

    // Rules are per-level: this match uses the rules saved for its level.
    const rules = getRulesForLevel(level);

    // Build real shuffled bag from active configurable rules
    let currentBag = createShuffledBag(rules.tiles);
    const rackSize = Number(rules.rackSize || 7);

    const initializedPlayers = names.map((rawName, idx) => {
      const { drawn, remainingBag } = drawTilesFromBag(currentBag, rackSize);
      currentBag = remainingBag;
      return {
        id: `player_${idx + 1}`,
        name: rawName.trim(),
        score: 0,
        wordsCount: 0,
        highestWord: null,
        hasResigned: false,
        rack: drawn,
        remainingSeconds:
          preferences.playerTimeMinutes > 0
            ? preferences.playerTimeMinutes * 60
            : null,
      };
    });

    const emptyBoard = Array.from({ length: BOARD_SIZE }, () =>
      Array(BOARD_SIZE).fill(null)
    );

    const newMatchId = `match_${Date.now()}`;
    const newMatch = {
      id: newMatchId,
      status: 'in_progress',
      level,
      playerCount,
      currentRound: 1,
      currentTurnIndex: 0,
      timeLimitMinutes: preferences.playerTimeMinutes || 0,
      durationSeconds: 0,
      totalTurns: 0,
      wordsPlayed: 0,
      winnerId: null,
      board: emptyBoard,
      bag: currentBag,
      players: initializedPlayers,
      rulesSnapshot: rules,
      createdAt: Date.now(),
    };

    await saveMatch(newMatch);
    setIsStarting(false);

    navigation.replace('PassDevice', {
      gameId: newMatchId,
      isResuming: false,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title="Players"
        subtitle="Enter names for this game."
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.stepLabel}>NEW GAME · 2 OF 2</Text>

          {/* Your Table Mint Card */}
          <View style={styles.tableCard}>
            <Text style={styles.tableTitle}>Your table</Text>

            <View style={styles.tableRow}>
              <Text style={styles.tableKey}>Mode</Text>
              <Text style={styles.tableVal}>
                {playerCount} Players · Pass & Play
              </Text>
            </View>

            <View style={styles.tableRow}>
              <Text style={styles.tableKey}>Settings</Text>
              <Text style={styles.tableVal}>
                Level {level} · {timeLimitLabel}
              </Text>
            </View>
          </View>

          {/* Player Name Inputs */}
          <View style={styles.playersList}>
            {names.map((playerName, idx) => {
              const avatarColors =
                COLORS.playerAvatars[idx % COLORS.playerAvatars.length];
              const trimmed = playerName.trim();
              const initial =
                trimmed.length > 0
                  ? trimmed[0].toUpperCase()
                  : `P${idx + 1}`;
              const hasError = errors[idx];

              return (
                <View key={idx} style={styles.playerRow}>
                  <View style={styles.avatarCol}>
                    <View
                      style={[
                        styles.avatarCircle,
                        { backgroundColor: avatarColors.bg },
                      ]}
                    >
                      <Text style={styles.avatarText}>{initial}</Text>
                    </View>
                    <Text style={styles.turnCaption}>Turn {idx + 1}</Text>
                  </View>

                  <View style={styles.inputCol}>
                    <Text style={styles.inputLabel}>Player {idx + 1}</Text>
                    <TextInput
                      style={[
                        styles.nameInput,
                        trimmed.length > 0 && styles.nameInputFilled,
                        hasError && styles.nameInputError,
                      ]}
                      placeholder={`Enter Player ${idx + 1} name`}
                      placeholderTextColor={COLORS.textMuted}
                      value={playerName}
                      onChangeText={(text) => handleNameChange(idx, text)}
                      autoCapitalize="words"
                      maxLength={20}
                    />
                    {hasError && (
                      <Text style={styles.errorText}>
                        Enter a player name.
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>

        {/* Bottom Buttons */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.startBtn}
            activeOpacity={0.85}
            onPress={handleStartGame}
          >
            <Text style={styles.startBtnText}>
              {isStarting ? 'Starting...' : 'Start Game'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backOutlineBtn}
            activeOpacity={0.8}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backOutlineBtnText}>Back</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.6,
    marginBottom: SPACING.md,
  },
  tableCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
    padding: SPACING.xl,
    marginBottom: SPACING.xl,
    gap: 10,
  },
  tableTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tableKey: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  tableVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  playersList: {
    gap: SPACING.lg,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  avatarCol: {
    alignItems: 'center',
    paddingTop: 18,
    width: 52,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  turnCaption: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  nameInput: {
    height: 50,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  nameInputFilled: {
    borderColor: COLORS.primary,
  },
  nameInputError: {
    borderColor: COLORS.danger,
  },
  errorText: {
    fontSize: 11.5,
    color: COLORS.danger,
    marginTop: 4,
  },
  footer: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
  },
  startBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  backOutlineBtn: {
    backgroundColor: COLORS.white,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backOutlineBtnText: {
    color: COLORS.primary,
    fontSize: 15.5,
    fontWeight: '700',
  },
});

export default PlayersSetupScreen;
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../components/common/ScreenHeader';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';
import { getMatchById, saveMatch } from '../database/gamesRepository';
import {
  getActivePlayers,
  getNextActivePlayerIndex,
  getSoleSurvivor,
} from '../engine/turnManager';
import { playSound } from '../audio/soundManager';

const InGameSettingsScreen = ({ route, navigation }) => {
  const { gameId } = route.params;
  const { preferences, updatePreferences } = useSettings();

  const [match, setMatch] = useState(null);
  const [showResignConfirm, setShowResignConfirm] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      const data = await getMatchById(gameId);
      if (isMounted) setMatch(data);
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [gameId]);

  if (!match) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ScrabbleLoader subtitle="Loading match settings..." />
      </SafeAreaView>
    );
  }

  const currentPlayer = match.players[match.currentTurnIndex];
  const avatarColors =
    COLORS.playerAvatars[match.currentTurnIndex % COLORS.playerAvatars.length];
  const initial = currentPlayer.name
    ? currentPlayer.name.trim()[0].toUpperCase()
    : 'P';

  const timeLimitText =
    match.timeLimitMinutes > 0
      ? `${match.timeLimitMinutes} min`
      : 'No limit';

  const handleConfirmResign = async () => {
    const updatedPlayers = match.players.map((p, idx) =>
      idx === match.currentTurnIndex ? { ...p, hasResigned: true } : p
    );

    const survivor = getSoleSurvivor(updatedPlayers);

    if (survivor) {
      // 2-player game, or last active player standing in a 4-player game:
      // the survivor wins automatically, regardless of score.
      const completedMatch = {
        ...match,
        players: updatedPlayers,
        status: 'completed',
        winnerId: survivor.id,
      };
      await saveMatch(completedMatch);
      playSound('gameWin');
      navigation.replace('Results', { gameId: match.id });
      return;
    }

    // More than one active player remains: this player is out as a loser,
    // and the turn moves on to the next active player (skipping the resigner).
    const nextTurnIndex = getNextActivePlayerIndex(
      updatedPlayers,
      match.currentTurnIndex
    );
    const nextRound =
      nextTurnIndex <= match.currentTurnIndex
        ? match.currentRound + 1
        : match.currentRound;

    const updatedMatch = {
      ...match,
      players: updatedPlayers,
      status: 'in_progress',
      currentTurnIndex: nextTurnIndex,
      currentRound: nextRound,
    };
    await saveMatch(updatedMatch);
    playSound('turnPass');
    navigation.replace('PassDevice', { gameId: match.id });
  };

  const activePlayersAfterResign = Math.max(
    0,
    getActivePlayers(match.players).length - 1
  );
  const resignEndsGame = activePlayersAfterResign <= 1;
  const survivorAfterResign = resignEndsGame
    ? match.players.find(
        (p, idx) => idx !== match.currentTurnIndex && !p.hasResigned
      )
    : null;
  const resignDesc = resignEndsGame
    ? `${currentPlayer.name} will be marked as the loser. ${survivorAfterResign?.name || 'The remaining player'} wins the game immediately.`
    : `${currentPlayer.name} will be marked as the loser. The other players keep playing without them, and their turns will be skipped.`;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title="Settings"
        subtitle="Offline match · Tiles hidden"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        {/* Current Player Mint Card */}
        <View style={styles.playerSummaryCard}>
          <View style={styles.playerInnerBox}>
            <View style={styles.playerLeft}>
              <View
                style={[styles.avatar, { backgroundColor: avatarColors.bg }]}
              >
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
              <View>
                <Text style={styles.playerName}>{currentPlayer.name}</Text>
                <Text style={styles.playerMeta}>
                  Current player · Level {match.level}
                </Text>
              </View>
            </View>
            <Text style={styles.playerScore}>{currentPlayer.score}</Text>
          </View>

          <Text style={styles.matchSubInfo}>
            {match.playerCount} Players · Turn {match.totalTurns + 1} ·{' '}
            {timeLimitText}
          </Text>
        </View>

        {/* Sound & Vibration Card */}
        <View style={styles.togglesCard}>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Sound</Text>
            <Switch
              value={preferences.soundEnabled}
              onValueChange={(val) =>
                updatePreferences({ soundEnabled: val })
              }
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Vibration</Text>
            <Switch
              value={preferences.vibrationEnabled}
              onValueChange={(val) =>
                updatePreferences({ vibrationEnabled: val })
              }
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>
        </View>

        {/* Resign Outline Trigger */}
        <TouchableOpacity
          style={styles.resignOutlineBtn}
          activeOpacity={0.8}
          onPress={() => setShowResignConfirm(true)}
        >
          <Text style={styles.resignOutlineText}>Resign Game</Text>
        </TouchableOpacity>

        {/* Resign Confirmation Card (Slide 11) */}
        {showResignConfirm && (
          <View style={styles.confirmCard}>
            <Text style={styles.confirmOverline}>CONFIRMATION PREVIEW</Text>
            <Text style={styles.confirmTitle}>
              Resign, {currentPlayer.name}?
            </Text>
            <Text style={styles.confirmDesc}>{resignDesc}</Text>

            <View style={styles.confirmBtnsRow}>
              <TouchableOpacity
                style={styles.cancelMintBtn}
                activeOpacity={0.8}
                onPress={() => setShowResignConfirm(false)}
              >
                <Text style={styles.cancelMintText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmDangerBtn}
                activeOpacity={0.85}
                onPress={handleConfirmResign}
              >
                <Text style={styles.confirmDangerText}>Resign</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  playerSummaryCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 18,
    padding: SPACING.md,
  },
  playerInnerBox: {
    borderWidth: 1.2,
    borderColor: COLORS.primary,
    borderRadius: 14,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  playerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  playerName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  playerMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  playerScore: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  matchSubInfo: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    paddingHorizontal: 4,
  },
  togglesCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  toggleLabel: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  resignOutlineBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resignOutlineText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  confirmCard: {
    backgroundColor: '#FBF1D6',
    borderRadius: 20,
    padding: SPACING.xl,
  },
  confirmOverline: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  confirmDesc: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: SPACING.lg,
  },
  confirmBtnsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  cancelMintBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelMintText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  confirmDangerBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDangerText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default InGameSettingsScreen;
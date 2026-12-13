import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';
import { getMatchById } from '../database/gamesRepository';

const PassDeviceScreen = ({ route, navigation }) => {
  const { gameId } = route.params;
  const [match, setMatch] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const loadMatch = async () => {
      const data = await getMatchById(gameId);
      if (isMounted) {
        setMatch(data);
      }
    };
    loadMatch();

    // Prevent hardware back button during private device handoff
    const backSub = BackHandler.addEventListener(
      'hardwareBackPress',
      () => true
    );

    return () => {
      isMounted = false;
      backSub.remove();
    };
  }, [gameId]);

  if (!match) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ScrabbleLoader subtitle="Preparing next turn..." />
      </SafeAreaView>
    );
  }

  const activePlayer = match.players[match.currentTurnIndex];
  const activeAvatarColors =
    COLORS.playerAvatars[match.currentTurnIndex % COLORS.playerAvatars.length];
  const activeInitial = activePlayer?.name
    ? activePlayer.name.trim()[0].toUpperCase()
    : 'P';

  const handleContinue = () => {
    navigation.replace('Game', { gameId: match.id });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={styles.centerContent}>
        {/* Top Privacy Pill */}
        <View style={styles.privacyPill}>
          <Text style={styles.privacyPillText}>
            PASS & PLAY · TILES HIDDEN
          </Text>
        </View>

        {/* Large Player Avatar */}
        <View
          style={[
            styles.largeAvatar,
            { backgroundColor: activeAvatarColors.bg },
          ]}
        >
          <Text style={styles.largeAvatarText}>{activeInitial}</Text>
        </View>

        {/* Pass Headline & Turn Meta */}
        <Text style={styles.headline}>Pass to {activePlayer.name}</Text>
        <Text style={styles.subMeta}>
          Level {match.level} · Round {match.currentRound} · Player{' '}
          {match.currentTurnIndex + 1} of {match.playerCount}
        </Text>

        {/* Mode & Level Chips */}
        <View style={styles.chipsRow}>
          <View style={styles.outlineChip}>
            <Text style={styles.outlineChipText}>
              {match.playerCount} Players
            </Text>
          </View>
          <View style={styles.filledChip}>
            <Text style={styles.filledChipText}>Level {match.level}</Text>
          </View>
        </View>

        {/* Player Score Comparison Cards */}
        <View style={styles.scoreCardsGrid}>
          {match.players.map((player, idx) => {
            const isCurrent = idx === match.currentTurnIndex;
            const pAvatar =
              COLORS.playerAvatars[idx % COLORS.playerAvatars.length];
            const pInitial = player.name
              ? player.name.trim()[0].toUpperCase()
              : `P${idx + 1}`;

            return (
              <View
                key={player.id}
                style={[
                  styles.playerCard,
                  isCurrent && styles.playerCardActive,
                  player.hasResigned && styles.playerCardResigned,
                ]}
              >
                <View style={styles.playerCardLeft}>
                  <View
                    style={[
                      styles.smallAvatar,
                      { backgroundColor: pAvatar.bg },
                    ]}
                  >
                    <Text style={styles.smallAvatarText}>{pInitial}</Text>
                  </View>
                  <View style={styles.playerNameBlock}>
                    <Text style={styles.playerName} numberOfLines={1}>
                      {player.name}
                    </Text>
                    <Text
                      style={[
                        styles.playerStatus,
                        isCurrent && styles.playerStatusActive,
                        player.hasResigned && styles.playerStatusResigned,
                      ]}
                    >
                      {player.hasResigned
                        ? 'RESIGNED'
                        : isCurrent
                        ? 'YOUR TURN'
                        : match.totalTurns > 0
                        ? 'PLAYED PLAYER'
                        : 'WAITING'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.playerScore}>{player.score}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Bottom Continue Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.continueBtn}
          activeOpacity={0.85}
          onPress={handleContinue}
        >
          <Text style={styles.continueBtnText}>Continue</Text>
        </TouchableOpacity>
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
    paddingHorizontal: SPACING.xl,
    justifyContent: 'space-between',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    paddingTop: SPACING.xxl,
  },
  privacyPill: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    marginBottom: SPACING.xl,
  },
  privacyPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.7,
  },
  largeAvatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  largeAvatarText: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  headline: {
    ...TYPOGRAPHY.display,
    fontSize: 30,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
  },
  subMeta: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: SPACING.xl,
  },
  outlineChip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
  },
  outlineChipText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  filledChip: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
  },
  filledChipText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.white,
  },
  scoreCardsGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  playerCard: {
    width: '48.5%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerCardActive: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  playerCardResigned: {
    opacity: 0.55,
  },
  playerCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  smallAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallAvatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  playerNameBlock: {
    flex: 1,
  },
  playerName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  playerStatus: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
  },
  playerStatusActive: {
    color: COLORS.textSecondary,
  },
  playerStatusResigned: {
    color: COLORS.danger,
  },
  playerScore: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginLeft: 6,
  },
  footer: {
    paddingBottom: SPACING.lg,
  },
  continueBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});

export default PassDeviceScreen;
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  // loader
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';
import { getMatchById } from '../database/gamesRepository';

const BANNER_TILES = [
  { letter: 'G', isGolden: false },
  { letter: 'A', isGolden: false },
  { letter: 'M', isGolden: true },
  { letter: 'E', isGolden: false },
];

export const formatDurationLabel = (totalSeconds) => {
  const mins = Math.floor((totalSeconds || 0) / 60);
  const secs = (totalSeconds || 0) % 60;
  return `${mins} min ${secs} sec`;
};

const getOrdinalLabel = (rank) => {
  if (rank === 1) return '1st · Winner';
  if (rank === 2) return '2nd place';
  if (rank === 3) return '3rd place';
  return `${rank}th place`;
};

const ResultsScreen = ({ route, navigation }) => {
  const { gameId } = route.params;
  const [match, setMatch] = useState(null);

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
        <ScrabbleLoader subtitle="Calculating final scores..." />
      </SafeAreaView>
    );
  }

  const activePlayers = match.players.filter((p) => !p.hasResigned);
  const rankedPlayers = [...match.players]
    .map((p, originalIdx) => ({ ...p, originalIdx }))
    .sort((a, b) => {
      // Resigned players always rank below active players, whatever their score.
      if (a.hasResigned !== b.hasResigned) return a.hasResigned ? 1 : -1;
      return b.score - a.score;
    });

  const winnerById = match.winnerId
    ? match.players.find((p) => p.id === match.winnerId)
    : null;
  const topActive = [...activePlayers].sort((a, b) => b.score - a.score);
  const winner = winnerById || topActive[0] || rankedPlayers[0];
  const isTie =
    !winnerById &&
    topActive.length > 1 &&
    topActive[0].score === topActive[1].score;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Results</Text>
        <Text style={styles.subtitle}>
          {match.playerCount} Players · Level {match.level} · Offline
        </Text>

        {/* Winner Trophy Hero Card */}
        <View style={styles.trophyCard}>
          <Icon
            name="award"
            size={34}
            color={COLORS.golden}
            style={styles.trophyIcon}
          />
          <Text style={styles.winnerHeadline}>
            {isTie ? 'Match Tied!' : `${winner.name} wins!`}
          </Text>

          <View style={styles.tilesRow}>
            {BANNER_TILES.map((t, idx) => (
              <View
                key={idx}
                style={[styles.miniTile, t.isGolden && styles.miniTileGolden]}
              >
                <Text style={styles.miniTileText}>{t.letter}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.trophyCaption}>
            A great game around one device.
          </Text>
        </View>

        {/* Match Stats Card */}
        <View style={styles.statsCard}>
          <View style={styles.statRow}>
            <Text style={styles.statKey}>Duration</Text>
            <Text style={styles.statVal}>
              {formatDurationLabel(match.durationSeconds)}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statKey}>Words played</Text>
            <Text style={styles.statVal}>{match.wordsPlayed}</Text>
          </View>
        </View>

        {/* Ranked Leaderboard */}
        <View style={styles.ranksList}>
          {rankedPlayers.map((player, idx) => {
            const isWinner = winner && player.id === winner.id;
            const isFirst = isWinner;
            const avatarColors =
              COLORS.playerAvatars[
                player.originalIdx % COLORS.playerAvatars.length
              ];
            const initial = player.name
              ? player.name.trim()[0].toUpperCase()
              : 'P';

            return (
              <View
                key={player.id}
                style={[
                  styles.rankCard,
                  isFirst && styles.rankCardWinner,
                  player.hasResigned && styles.rankCardResigned,
                ]}
              >
                <View style={styles.rankLeft}>
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: avatarColors.bg },
                    ]}
                  >
                    <Text style={styles.avatarText}>{initial}</Text>
                  </View>
                  <View>
                    <Text style={styles.playerName}>{player.name}</Text>
                    <Text
                      style={[
                        styles.placeLabel,
                        isFirst && styles.placeLabelWinner,
                        player.hasResigned && styles.placeLabelResigned,
                      ]}
                    >
                      {player.hasResigned
                        ? 'Resigned'
                        : getOrdinalLabel(idx + 1)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.scoreText}>{player.score}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.primaryBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('GameMode')}
        >
          <Text style={styles.primaryBtnText}>Play Again</Text>
        </TouchableOpacity>

        <View style={styles.secondaryRow}>
          <TouchableOpacity
            style={styles.mintHalfBtn}
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate('MainTabs', { screen: 'Home' })
            }
          >
            <Text style={styles.mintHalfBtnText}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineHalfBtn}
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate('Summary', { gameId: match.id })
            }
          >
            <Text style={styles.outlineHalfBtnText}>Summary</Text>
          </TouchableOpacity>
        </View>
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
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  title: {
    ...TYPOGRAPHY.display,
    color: COLORS.textPrimary,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.lg,
  },
  trophyCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  trophyIcon: {
    marginBottom: 10,
  },
  winnerHeadline: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
    marginBottom: SPACING.md,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  miniTile: {
    width: 38,
    height: 38,
    borderRadius: 9,
    backgroundColor: COLORS.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTileGolden: {
    backgroundColor: COLORS.golden,
  },
  miniTileText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  trophyCaption: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  statsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: 10,
    marginBottom: SPACING.md,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statKey: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  statVal: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  ranksList: {
    gap: 10,
  },
  rankCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rankCardWinner: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  rankCardResigned: {
    opacity: 0.55,
  },
  rankLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
  placeLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  placeLabelWinner: {
    color: COLORS.primary,
  },
  placeLabelResigned: {
    color: COLORS.danger,
    fontWeight: '800',
  },
  scoreText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  footer: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  mintHalfBtn: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mintHalfBtnText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  outlineHalfBtn: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineHalfBtnText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

export default ResultsScreen;
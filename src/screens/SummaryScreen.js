import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../components/common/ScreenHeader';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { SPACING } from '../theme/typography';
import { getMatchById } from '../database/gamesRepository';
import { formatDurationLabel } from './ResultsScreen';

const formatFullTimestamp = (ts) => {
  const d = new Date(ts);
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `Saved here · ${datePart}, ${timePart}`;
};

const SummaryScreen = ({ route, navigation }) => {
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
        <ScrabbleLoader subtitle="Loading match summary..." />
      </SafeAreaView>
    );
  }

  const isInProgress = match.status === 'in_progress';
  const winnerById = match.winnerId
    ? match.players.find((p) => p.id === match.winnerId)
    : null;
  const activeSorted = [...match.players]
    .filter((p) => !p.hasResigned)
    .sort((a, b) => b.score - a.score);
  const winner = winnerById || activeSorted[0] || null;
  const sortedPlayers = [...match.players]
    .map((p, idx) => ({ ...p, originalIdx: idx }))
    .sort((a, b) => {
      if (a.hasResigned !== b.hasResigned) return a.hasResigned ? 1 : -1;
      return isInProgress ? 0 : b.score - a.score;
    });

  const pointDiff = winnerById
    ? 0
    : activeSorted.length > 1
    ? activeSorted[0].score - activeSorted[1].score
    : activeSorted[0]?.score || 0;

  const playersWithHighestWords = match.players.filter((p) => p.highestWord);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title={isInProgress ? 'Details' : 'Summary'}
        subtitle={formatFullTimestamp(match.updatedAt)}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Status Mint Banner */}
        <View style={styles.bannerCard}>
          <Text style={styles.bannerHeadline}>
            {isInProgress
              ? 'Game In Progress'
              : winnerById
              ? `${winner.name} wins`
              : pointDiff === 0
              ? 'Match ended in a tie'
              : `${winner.name} wins by ${pointDiff} points`}
          </Text>
          <Text style={styles.bannerSub}>
            Level {match.level} · {match.playerCount} Players · Pass & Play
          </Text>
        </View>

        {/* Player Score & Words Cards */}
        <View style={styles.playersList}>
          {sortedPlayers.map((player) => {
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
                  styles.playerRowCard,
                  player.hasResigned && styles.playerRowResigned,
                ]}
              >
                <View style={styles.playerLeft}>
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
                        styles.wordsCountSub,
                        player.hasResigned && styles.wordsCountResigned,
                      ]}
                    >
                      {player.hasResigned
                        ? 'Resigned'
                        : `${player.wordsCount || 0} words`}
                    </Text>
                  </View>
                </View>

                <Text style={styles.scoreVal}>{player.score}</Text>
              </View>
            );
          })}
        </View>

        {/* Highest Word Cards (shown when words have been played) */}
        {!isInProgress && playersWithHighestWords.length > 0 && (
          <View style={styles.highestWordsGrid}>
            {playersWithHighestWords.map((player, idx) => (
              <View
                key={player.id}
                style={[
                  styles.highestCard,
                  idx % 2 === 0
                    ? styles.highestCardGold
                    : styles.highestCardMint,
                ]}
              >
                <Text style={styles.highestOverline}>HIGHEST WORD</Text>
                <Text style={styles.highestWordVal} numberOfLines={1}>
                  {player.highestWord.word} · {player.highestWord.points}
                </Text>
                <Text style={styles.highestTurnMeta}>
                  {player.name} · Turn {player.highestWord.turn}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Match Totals Card */}
        <View style={styles.metricsCard}>
          <View style={styles.metricRow}>
            <Text style={styles.metricKey}>Total turns</Text>
            <Text style={styles.metricVal}>{match.totalTurns}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricKey}>Duration</Text>
            <Text style={styles.metricVal}>
              {formatDurationLabel(match.durationSeconds)}
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricKey}>Words played</Text>
            <Text style={styles.metricVal}>{match.wordsPlayed}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Buttons */}
      <View style={styles.footer}>
        {isInProgress ? (
          <TouchableOpacity
            style={styles.mintBtn}
            activeOpacity={0.85}
            onPress={() =>
              navigation.navigate('PassDevice', {
                gameId: match.id,
                isResuming: true,
              })
            }
          >
            <Text style={styles.mintBtnText}>Resume</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.mintBtn}
            activeOpacity={0.85}
            onPress={() =>
              navigation.navigate('Results', { gameId: match.id })
            }
          >
            <Text style={styles.mintBtnText}>Results</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.outlineBtn}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
        >
          <Text style={styles.outlineBtnText}>Home</Text>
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
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
  },
  bannerCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 18,
    padding: SPACING.xl,
  },
  bannerHeadline: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  bannerSub: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  playersList: {
    gap: 10,
  },
  playerRowCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerRowResigned: {
    opacity: 0.55,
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
  wordsCountSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  wordsCountResigned: {
    color: COLORS.danger,
    fontWeight: '800',
  },
  scoreVal: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  highestWordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  highestCard: {
    width: '48.5%',
    borderRadius: 16,
    padding: SPACING.lg,
  },
  highestCardGold: {
    backgroundColor: '#FBF0D1',
  },
  highestCardMint: {
    backgroundColor: COLORS.secondary,
  },
  highestOverline: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  highestWordVal: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  highestTurnMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  metricsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: 12,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricKey: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  metricVal: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
  },
  mintBtn: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mintBtnText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  outlineBtn: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

export default SummaryScreen;
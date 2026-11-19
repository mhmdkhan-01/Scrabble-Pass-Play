import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';
import { getAllMatches } from '../database/gamesRepository';

const PLAY_TILES = [
  { letter: 'P', isGolden: false },
  { letter: 'L', isGolden: false },
  { letter: 'A', isGolden: true },
  { letter: 'Y', isGolden: false },
];

const formatShortDate = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const HomeScreen = ({ navigation }) => {
  const [inProgressGames, setInProgressGames] = useState([]);
  const [completedGames, setCompletedGames] = useState([]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const fetchMatches = async () => {
        const all = await getAllMatches();
        if (!isActive) return;
        setInProgressGames(all.filter((m) => m.status === 'in_progress'));
        setCompletedGames(all.filter((m) => m.status === 'completed'));
      };
      fetchMatches();
      return () => {
        isActive = false;
      };
    }, [])
  );

  const latestActiveGame = inProgressGames[0] || null;

  const formatMatchTitle = (players) => {
    if (players.length === 2) {
      return `${players[0].name} & ${players[1].name}`;
    }
    return players.map((p) => p.name).join(' · ');
  };

  const handleResumeGame = (game) => {
    navigation.navigate('PassDevice', {
      gameId: game.id,
      isResuming: true,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Home</Text>
          <Text style={styles.subtitle}>
            Pass & Play · Offline on this device
          </Text>
        </View>

        {/* Hero Banner Card */}
        <View style={styles.heroCard}>
          <Text style={styles.heroOverline}>
            ONE DEVICE. EVERYONE AT THE TABLE.
          </Text>
          <Text style={styles.heroHeadline}>Make time for a great word.</Text>

          <View style={styles.heroBottomRow}>
            <Text style={styles.heroSubtext}>2 or 4 local players</Text>
            <View style={styles.miniTilesRow}>
              {PLAY_TILES.map((tile, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.miniTile,
                    tile.isGolden && styles.miniTileGolden,
                  ]}
                >
                  <Text style={styles.miniTileText}>{tile.letter}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* New Game Button */}
        <TouchableOpacity
          style={styles.newGameBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('GameMode')}
        >
          <Text style={styles.newGameBtnText}>New Game</Text>
        </TouchableOpacity>

        {/* Active Saved Game Card (shown when an in-progress match exists in SQLite) */}
        {latestActiveGame && (
          <View style={styles.savedCard}>
            <TouchableOpacity
              style={styles.savedTopLink}
              activeOpacity={0.75}
              onPress={() => navigation.navigate('MyGames')}
            >
              <Text style={styles.savedTopLinkText}>See all saved games</Text>
              <Icon name="chevron-right" size={16} color={COLORS.primary} />
            </TouchableOpacity>

            <Text style={styles.savedMatchTitle}>
              {formatMatchTitle(latestActiveGame.players)}
            </Text>

            <View style={styles.metaRows}>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Match</Text>
                <Text style={styles.metaValue}>
                  {latestActiveGame.playerCount} Players · Level{' '}
                  {latestActiveGame.level}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Scores</Text>
                <Text style={styles.metaValue}>
                  {latestActiveGame.players
                    .map((p) => `${p.name} ${p.score}`)
                    .join(' · ')}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Next turn</Text>
                <Text style={styles.metaValue}>
                  {
                    latestActiveGame.players[
                      latestActiveGame.currentTurnIndex
                    ]?.name
                  }{' '}
                  · Round {latestActiveGame.currentRound}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.resumeBtn}
              activeOpacity={0.85}
              onPress={() => handleResumeGame(latestActiveGame)}
            >
              <Text style={styles.resumeBtnText}>Resume Game</Text>
            </TouchableOpacity>

            <Text style={styles.resumeHint}>
              Resume opens the private pass-device screen.
            </Text>
          </View>
        )}

        {/* Recent Games Section */}
        <Text style={styles.sectionTitle}>Recent games</Text>

        {completedGames.length === 0 ? (
          <View style={styles.emptyRecentCard}>
            <Text style={styles.emptyRecentTitle}>No completed matches yet</Text>
            <Text style={styles.emptyRecentSub}>
              Start a new Pass & Play game above to record your match history
              on this device.
            </Text>
          </View>
        ) : (
          completedGames.slice(0, 3).map((game) => (
            <TouchableOpacity
              key={game.id}
              style={styles.recentCard}
              activeOpacity={0.75}
              onPress={() =>
                navigation.navigate('Summary', { gameId: game.id })
              }
            >
              <Text style={styles.recentPlayers}>
                {game.players.map((p) => p.name).join(' · ')}
              </Text>

              <View style={styles.recentMidRow}>
                <Text style={styles.recentMeta}>
                  {game.playerCount} Players · Level {game.level} ·{' '}
                  {formatShortDate(game.updatedAt)}
                </Text>
                <Text style={styles.recentStatus}>Completed</Text>
              </View>

              <Text style={styles.recentScores}>
                {game.players.map((p) => p.score).join(' · ')}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  title: {
    ...TYPOGRAPHY.display,
    color: COLORS.textPrimary,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: SPACING.xl,
    marginBottom: SPACING.md,
  },
  heroOverline: {
    fontSize: 10.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.82)',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  heroHeadline: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
    marginBottom: SPACING.lg,
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroSubtext: {
    fontSize: 13.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  miniTilesRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniTile: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: COLORS.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTileGolden: {
    backgroundColor: COLORS.golden,
  },
  miniTileText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  newGameBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  newGameBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  savedCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
    padding: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  savedTopLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  savedTopLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  savedMatchTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  metaRows: {
    gap: 8,
    marginBottom: SPACING.lg,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  metaValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  resumeBtn: {
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  resumeBtnText: {
    color: COLORS.white,
    fontSize: 15.5,
    fontWeight: '700',
  },
  resumeHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subHeading,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  emptyRecentCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
  },
  emptyRecentTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  emptyRecentSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  recentCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  recentPlayers: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  recentMidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  recentMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  recentStatus: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  recentScores: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});

export default HomeScreen;
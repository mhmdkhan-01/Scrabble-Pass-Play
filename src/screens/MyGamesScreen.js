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
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';
import { getAllMatches } from '../database/gamesRepository';

const formatMatchTimestamp = (ts) => {
  const d = new Date(ts);
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  const timeStr = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  if (isToday) return `Today, ${timeStr}`;

  const dateStr = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `${dateStr}, ${timeStr}`;
};

const MyGamesScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('in_progress');
  const [matches, setMatches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const fetchGames = async () => {
        setIsLoading(true);
        const all = await getAllMatches();
        if (isActive) {
          setMatches(all);
          setIsLoading(false);
        }
      };
      fetchGames();
      return () => {
        isActive = false;
      };
    }, [])
  );

  const inProgressList = matches.filter((m) => m.status === 'in_progress');
  const completedList = matches.filter((m) => m.status === 'completed');
  const displayedList =
    activeTab === 'in_progress' ? inProgressList : completedList;

  const formatNamesHeadline = (players) => {
    if (players.length === 2) {
      return `${players[0].name} & ${players[1].name}`;
    }
    return players.map((p) => p.name).join(' · ');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={styles.header}>
        <Text style={styles.title}>My Games</Text>
        <Text style={styles.subtitle}>
          Saved matches on this device only.
        </Text>
      </View>

      {/* Segmented Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[
            styles.tabPill,
            activeTab === 'in_progress' && styles.tabPillActive,
          ]}
          activeOpacity={0.8}
          onPress={() => setActiveTab('in_progress')}
        >
          <Text
            style={[
              styles.tabPillText,
              activeTab === 'in_progress' && styles.tabPillTextActive,
            ]}
          >
            In Progress ({inProgressList.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabPill,
            activeTab === 'completed' && styles.tabPillActive,
          ]}
          activeOpacity={0.8}
          onPress={() => setActiveTab('completed')}
        >
          <Text
            style={[
              styles.tabPillText,
              activeTab === 'completed' && styles.tabPillTextActive,
            ]}
          >
            Completed ({completedList.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading && matches.length === 0 ? (
          <ScrabbleLoader
            fullScreen={false}
            subtitle="Loading saved matches..."
          />
        ) : displayedList.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {activeTab === 'in_progress'
                ? 'No games in progress'
                : 'No completed games yet'}
            </Text>
            <Text style={styles.emptySub}>
              {activeTab === 'in_progress'
                ? 'Start a new Pass & Play match from the Home tab.'
                : 'Finished games will appear here with full summaries.'}
            </Text>
          </View>
        ) : (
          displayedList.map((game) => {
            const nextPlayer =
              game.players[game.currentTurnIndex]?.name || '';
            const winnerById = game.winnerId
              ? game.players.find((p) => p.id === game.winnerId)
              : null;
            const sortedWinner =
              winnerById ||
              [...game.players]
                .filter((p) => !p.hasResigned)
                .sort((a, b) => b.score - a.score)[0] ||
              game.players[0];

            return (
              <View key={game.id} style={styles.gameCard}>
                <Text style={styles.cardOverline}>
                  {game.playerCount} Players · Level {game.level} ·{' '}
                  {formatMatchTimestamp(game.updatedAt)}
                </Text>

                <Text style={styles.cardTitle}>
                  {formatNamesHeadline(game.players)}
                </Text>

                <Text style={styles.cardScores}>
                  {game.players
                    .map((p) => `${p.name} ${p.score}`)
                    .join(' · ')}
                </Text>

                <View style={styles.nextRow}>
                  <Text style={styles.nextLabel}>
                    {game.status === 'in_progress' ? 'Next player' : 'Winner'}
                  </Text>
                  <Text style={styles.nextValue}>
                    {game.status === 'in_progress'
                      ? nextPlayer
                      : sortedWinner?.name}
                  </Text>
                </View>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.detailsBtn}
                    activeOpacity={0.8}
                    onPress={() =>
                      navigation.navigate('Summary', { gameId: game.id })
                    }
                  >
                    <Text style={styles.detailsBtnText}>Details</Text>
                  </TouchableOpacity>

                  {game.status === 'in_progress' ? (
                    <TouchableOpacity
                      style={styles.resumeBtn}
                      activeOpacity={0.85}
                      onPress={() =>
                        navigation.navigate('PassDevice', {
                          gameId: game.id,
                          isResuming: true,
                        })
                      }
                    >
                      <Text style={styles.resumeBtnText}>Resume</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.resumeBtn}
                      activeOpacity={0.85}
                      onPress={() =>
                        navigation.navigate('Results', { gameId: game.id })
                      }
                    >
                      <Text style={styles.resumeBtnText}>Results</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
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
  header: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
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
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  tabPill: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  tabPillTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  gameCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
  },
  cardOverline: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  cardScores: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  nextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  nextLabel: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  nextValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  detailsBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  resumeBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default MyGamesScreen;
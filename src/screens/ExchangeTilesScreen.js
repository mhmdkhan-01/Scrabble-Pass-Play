import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';
import { getMatchById, saveMatch } from '../database/gamesRepository';
import { exchangeRackTiles } from '../engine/bagManager';
import { getNextActivePlayerIndex } from '../engine/turnManager';
import { playSound } from '../audio/soundManager';

const ExchangeTilesScreen = ({ route, navigation }) => {
  const { gameId } = route.params;
  const [match, setMatch] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isExchanging, setIsExchanging] = useState(false);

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
        <ScrabbleLoader subtitle="Preparing tile rack..." />
      </SafeAreaView>
    );
  }

  const activePlayer = match.players[match.currentTurnIndex];
  const avatarColors =
    COLORS.playerAvatars[match.currentTurnIndex % COLORS.playerAvatars.length];
  const initial = activePlayer.name
    ? activePlayer.name.trim()[0].toUpperCase()
    : 'P';

  const toggleSelectTile = (tileId) => {
    setSelectedIds((prev) =>
      prev.includes(tileId)
        ? prev.filter((id) => id !== tileId)
        : [...prev, tileId]
    );
  };

  const handleConfirmExchange = async () => {
    if (selectedIds.length === 0 || isExchanging) return;
    setIsExchanging(true);

    const { finalRack, finalBag } = exchangeRackTiles(
      match.bag,
      activePlayer.rack,
      selectedIds
    );

    const updatedPlayers = [...match.players];
    updatedPlayers[match.currentTurnIndex] = {
      ...activePlayer,
      rack: finalRack,
    };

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
      currentRound: nextRound,
      currentTurnIndex: nextTurnIndex,
      totalTurns: match.totalTurns + 1,
      bag: finalBag,
      players: updatedPlayers,
    };

    await saveMatch(updatedMatch);
    setIsExchanging(false);
    playSound('turnPass');
    navigation.replace('PassDevice', { gameId: match.id });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      {isExchanging && (
        <ScrabbleLoader overlay compact subtitle="Swapping tiles..." />
      )}

      <View style={styles.content}>
        {/* Top Level Badge */}
        <View style={styles.levelBadge}>
          <Text style={styles.levelBadgeText}>LEVEL {match.level}</Text>
        </View>

        <Text style={styles.title}>Exchange Tiles</Text>
        <Text style={styles.subtitle}>
          Choose tiles to return to the bag and draw new ones.
        </Text>

        {/* Active Player Card */}
        <View style={styles.playerCard}>
          <View style={styles.playerCardLeft}>
            <View
              style={[styles.avatar, { backgroundColor: avatarColors.bg }]}
            >
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View>
              <Text style={styles.playerName}>{activePlayer.name}</Text>
              <Text style={styles.yourTurnText}>YOUR TURN</Text>
            </View>
          </View>
          <Text style={styles.playerScore}>{activePlayer.score}</Text>
        </View>

        {/* Selected Tiles Info Box */}
        <View style={styles.selectedInfoBox}>
          <View style={styles.selectedHeaderRow}>
            <Text style={styles.selectedTitle}>Selected tiles</Text>
            <View style={styles.selectedPill}>
              <Text style={styles.selectedPillText}>
                {selectedIds.length} selected
              </Text>
            </View>
          </View>
          <Text style={styles.selectedCaption}>
            Exchange ends {activePlayer.name}’s turn. After confirming, the game
            will move to the Pass Device privacy screen.
          </Text>
        </View>

        {/* Tappable Rack Tiles Grid */}
        <View style={styles.tilesGrid}>
          {activePlayer.rack.map((tile) => {
            const isSelected = selectedIds.includes(tile.id);
            return (
              <TouchableOpacity
                key={tile.id}
                activeOpacity={0.8}
                onPress={() => toggleSelectTile(tile.id)}
                style={[styles.tileBox, isSelected && styles.tileBoxSelected]}
              >
                <Text style={styles.tileLetter}>
                  {tile.isBlank ? '★' : tile.letter}
                </Text>
                <Text style={styles.tilePoints}>{tile.points}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Bottom Buttons */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.exchangeBtn,
            selectedIds.length === 0 && styles.exchangeBtnDisabled,
          ]}
          activeOpacity={0.85}
          disabled={selectedIds.length === 0}
          onPress={handleConfirmExchange}
        >
          <Text style={styles.exchangeBtnText}>Exchange Selected</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelBtn}
          activeOpacity={0.85}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelBtnText}>Cancel</Text>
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
  content: {
    paddingTop: SPACING.md,
  },
  levelBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: SPACING.md,
  },
  levelBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  title: {
    ...TYPOGRAPHY.display,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    fontSize: 15,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  playerCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  playerCardLeft: {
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
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  yourTurnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
  },
  playerScore: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  selectedInfoBox: {
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  selectedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  selectedTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  selectedPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 16,
  },
  selectedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  selectedCaption: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  tilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tileBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: COLORS.tile,
    borderWidth: 1.2,
    borderColor: '#DFCFAF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBoxSelected: {
    backgroundColor: COLORS.golden,
    borderWidth: 2.2,
    borderColor: COLORS.primary,
  },
  tileLetter: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  tilePoints: {
    position: 'absolute',
    bottom: 4,
    right: 6,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  footer: {
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
  },
  exchangeBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exchangeBtnDisabled: {
    backgroundColor: COLORS.border,
  },
  exchangeBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  cancelBtn: {
    backgroundColor: COLORS.secondary,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: COLORS.primary,
    fontSize: 15.5,
    fontWeight: '700',
  },
});

export default ExchangeTilesScreen;
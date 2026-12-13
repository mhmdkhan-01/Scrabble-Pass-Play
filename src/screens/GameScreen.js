import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Animated,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import ScoreHeader from '../components/game/ScoreHeader';
import ScrabbleBoard from '../components/game/ScrabbleBoard';
import TileRack from '../components/game/TileRack';
import WordPreviewBar from '../components/game/WordPreviewBar';
import PassTurnModal from '../components/modals/PassTurnModal';
import PauseGameModal from '../components/modals/PauseGameModal';
import BlankTileModal from '../components/modals/BlankTileModal';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { BOARD_SIZE } from '../constants/boardLayout';
import { COLORS } from '../theme/colors';
import { SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';
import { getMatchById, saveMatch } from '../database/gamesRepository';
import {
  analyzeBoardMove,
  validateTurnSubmission,
  isBoardEmpty,
} from '../engine/wordValidator';
import { calculateTurnScore } from '../engine/scoreCalculator';
import { drawTilesFromBag, shuffleArray } from '../engine/bagManager';
import {
  getNextActivePlayerIndex,
  getActivePlayers,
} from '../engine/turnManager';
import { isWordValidForLevel } from '../database/dictionaryRepository';
import { playSound } from '../audio/soundManager';

const EMPTY_BOARD = Array.from({ length: BOARD_SIZE }, () =>
  Array(BOARD_SIZE).fill(null)
);

const GameScreen = ({ route, navigation }) => {
  const { gameId } = route.params;
  const { preferences } = useSettings();

  const [match, setMatch] = useState(null);
  const [selectedTileId, setSelectedTileId] = useState(null);
  const [pendingPlacements, setPendingPlacements] = useState([]);
  const [blankTargetCoord, setBlankTargetCoord] = useState(null);

  const [showPassModal, setShowPassModal] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLoaderOverlay, setShowLoaderOverlay] = useState(true);

  const turnStartRef = useRef(Date.now());
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const loaderOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      const data = await getMatchById(gameId);
      if (isMounted && data) {
        setMatch(data);
        turnStartRef.current = Date.now();
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [gameId]);

  const triggerHaptic = () => {
    if (preferences.vibrationEnabled) {
      Vibration.vibrate(25);
    }
  };

  const showToast = (title, message) => {
    setFeedbackBanner({ title, message });
    setTimeout(() => {
      setFeedbackBanner(null);
    }, 3200);
  };

  // Live Word Preview calculation
  const [livePreview, setLivePreview] = useState({ word: '', points: 0 });

  useEffect(() => {
    let isCancelled = false;

    const updateLivePreview = async () => {
      if (!match || pendingPlacements.length === 0) {
        if (!isCancelled) setLivePreview({ word: '', points: 0 });
        return;
      }

      const analysis = analyzeBoardMove(
        match.board,
        pendingPlacements,
        match.rulesSnapshot
      );

      if (!analysis.isValidGeometry || analysis.formedWords.length === 0) {
        if (!isCancelled) setLivePreview({ word: '', points: 0 });
        return;
      }

      // Verify every formed word (main word + cross-words) against this level's dictionary
      for (let i = 0; i < analysis.formedWords.length; i += 1) {
        const valid = await isWordValidForLevel(
          match.level,
          analysis.formedWords[i].word
        );
        if (!valid) {
          if (!isCancelled) setLivePreview({ word: '', points: 0 });
          return;
        }
      }

      const scored = calculateTurnScore(
        analysis.formedWords,
        pendingPlacements.length,
        match.rulesSnapshot,
        isBoardEmpty(match.board)
      );

      if (!isCancelled) {
        setLivePreview({
          word: scored.primaryWord,
          points: scored.totalPoints,
        });
      }
    };

    updateLivePreview();

    return () => {
      isCancelled = true;
    };
  }, [match, pendingPlacements]);

  useEffect(() => {
    if (!match) return;
    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(loaderOpacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setShowLoaderOverlay(false);
    });
  }, [match, contentOpacity, loaderOpacity]);

  if (!match) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <View style={styles.shellSpacer} />
        <View style={styles.boardSection}>
          <ScrabbleBoard
            board={EMPTY_BOARD}
            pendingPlacements={[]}
            onCellPress={() => {}}
          />
        </View>
        <View style={styles.shellSpacer} />
        {showLoaderOverlay && (
          <Animated.View
            style={[StyleSheet.absoluteFill, { opacity: loaderOpacity }]}
          >
            <ScrabbleLoader
              overlay
              compact
              subtitle="Loading game board..."
            />
          </Animated.View>
        )}
      </SafeAreaView>
    );
  }

  const activePlayer = match.players[match.currentTurnIndex];
  const rules = match.rulesSnapshot;
  const placedTileIds = pendingPlacements.map((p) => p.tile.id);

  // Select or deselect a tile from the rack
  const handleSelectRackTile = (tile) => {
    triggerHaptic();
    setFeedbackBanner(null);
    setSelectedTileId((prev) => (prev === tile.id ? null : tile.id));
  };

  // Place selected tile on an empty board square, or recall a pending board tile
  const handleBoardCellPress = (row, col, isPending) => {
    setFeedbackBanner(null);

    if (isPending) {
      triggerHaptic();
      setPendingPlacements((prev) =>
        prev.filter((p) => !(p.row === row && p.col === col))
      );
      return;
    }

    if (match.board[row][col] !== null || !selectedTileId) {
      return;
    }

    const tileObj = activePlayer.rack.find((t) => t.id === selectedTileId);
    if (!tileObj) return;

    if (tileObj.isBlank) {
      setBlankTargetCoord({ row, col, tile: tileObj });
      return;
    }

    triggerHaptic();
    playSound('tilePlace');
    setPendingPlacements((prev) => [
      ...prev,
      { row, col, tile: tileObj },
    ]);
    setSelectedTileId(null);
  };

  const handleAssignBlankLetter = (chosenLetter) => {
    if (!blankTargetCoord) return;
    triggerHaptic();
    playSound('tilePlace');
    const assignedTile = {
      ...blankTargetCoord.tile,
      letter: chosenLetter,
    };
    setPendingPlacements((prev) => [
      ...prev,
      {
        row: blankTargetCoord.row,
        col: blankTargetCoord.col,
        tile: assignedTile,
      },
    ]);
    setSelectedTileId(null);
    setBlankTargetCoord(null);
  };

  // Shuffle unplaced tiles in current player's rack (Slide 7)
  const handleShuffleRack = () => {
    triggerHaptic();
    const updatedPlayers = [...match.players];
    updatedPlayers[match.currentTurnIndex] = {
      ...activePlayer,
      rack: shuffleArray(activePlayer.rack),
    };
    setMatch({ ...match, players: updatedPlayers });
  };

  // Undo last placed tile on the board
  const handleUndoMove = () => {
    if (pendingPlacements.length === 0) return;
    triggerHaptic();
    setFeedbackBanner(null);
    setPendingPlacements((prev) => prev.slice(0, -1));
  };

  // Advance turn & persist state to SQLite
  const advanceTurnAndSave = async ({
    nextBoard,
    nextBag,
    updatedPlayers,
    addedWordsCount = 0,
    consecutivePasses = 0,
    forceComplete = false,
  }) => {
    const elapsedTurnSeconds = Math.max(
      1,
      Math.round((Date.now() - turnStartRef.current) / 1000)
    );
    const nextTotalTurns = match.totalTurns + 1;
    const nextWordsPlayed = match.wordsPlayed + addedWordsCount;
    const nextDuration = match.durationSeconds + elapsedTurnSeconds;

    const nextTurnIndex = getNextActivePlayerIndex(
      updatedPlayers,
      match.currentTurnIndex
    );
    const nextRound =
      nextTurnIndex <= match.currentTurnIndex
        ? match.currentRound + 1
        : match.currentRound;

    const currentPlayerOutOfTiles =
      updatedPlayers[match.currentTurnIndex].rack.length === 0 &&
      nextBag.length === 0;
    const activeCount = getActivePlayers(updatedPlayers).length;
    const configuredPassLimit = Number(rules.maxConsecutivePasses || 0);
    const passThreshold =
      configuredPassLimit > 0 ? configuredPassLimit : activeCount * 2;
    const allPlayersPassedTwice = consecutivePasses >= passThreshold;
    const isGameOver =
      forceComplete || currentPlayerOutOfTiles || allPlayersPassedTwice;

    // Optional rule: at game end, subtract each player's leftover rack points.
    // A player who went out (empty rack, empty bag) also gains the total.
    let finalPlayers = updatedPlayers;
    if (isGameOver && rules.endGameRackDeduction) {
      const rackPointsOf = (p) =>
        (p.rack || []).reduce((s, t) => s + Number(t.points || 0), 0);
      const totalLeftover = updatedPlayers.reduce(
        (s, p) => s + rackPointsOf(p),
        0
      );
      finalPlayers = updatedPlayers.map((p, idx) => {
        let adjusted = p.score - rackPointsOf(p);
        if (currentPlayerOutOfTiles && idx === match.currentTurnIndex) {
          adjusted += totalLeftover;
        }
        return { ...p, score: adjusted };
      });
    }

    const updatedMatch = {
      ...match,
      status: isGameOver ? 'completed' : 'in_progress',
      currentRound: nextRound,
      currentTurnIndex: nextTurnIndex,
      durationSeconds: nextDuration,
      totalTurns: nextTotalTurns,
      wordsPlayed: nextWordsPlayed,
      consecutivePasses,
      board: nextBoard,
      bag: nextBag,
      players: finalPlayers,
    };

    await saveMatch(updatedMatch);
    setPendingPlacements([]);
    setSelectedTileId(null);

    if (isGameOver) {
      playSound('gameWin');
      navigation.replace('Results', { gameId: match.id });
    } else {
      playSound('turnPass');
      navigation.replace('PassDevice', { gameId: match.id });
    }
  };

  // Submit Word (Slide 4 & 5)
  const handleSubmitWord = async () => {
    if (isSubmitting) return;
    if (pendingPlacements.length === 0) {
      showToast('No tiles placed', 'Tap a tile in your rack, then tap a board square.');
      return;
    }

    setIsSubmitting(true);
    const validation = await validateTurnSubmission(
      match.board,
      pendingPlacements,
      rules,
      match.level
    );

    if (!validation.isValid) {
      setIsSubmitting(false);
      triggerHaptic();
      playSound('invalidMove');
      showToast(validation.errorTitle, validation.errorMessage);
      return;
    }

    const turnScoring = calculateTurnScore(
      validation.formedWords,
      pendingPlacements.length,
      rules,
      isBoardEmpty(match.board)
    );

    // Lock tiles onto board
    const nextBoard = match.board.map((row) => [...row]);
    pendingPlacements.forEach(({ row, col, tile }) => {
      nextBoard[row][col] = { ...tile, isNew: false };
    });

    // Refill player's rack from bag
    const remainingRack = activePlayer.rack.filter(
      (t) => !placedTileIds.includes(t.id)
    );
    const neededCount = Math.max(0, (rules.rackSize || 7) - remainingRack.length);
    const { drawn, remainingBag } = drawTilesFromBag(match.bag, neededCount);

    const prevBest = activePlayer.highestWord;
    const candidateBest = turnScoring.bestWordEntry;
    const nextHighestWord =
      !prevBest || (turnScoring.totalPoints > (prevBest.points || 0))
        ? {
            word: candidateBest.word,
            points: turnScoring.totalPoints,
            turn: match.totalTurns + 1,
          }
        : prevBest;

    const updatedPlayers = [...match.players];
    updatedPlayers[match.currentTurnIndex] = {
      ...activePlayer,
      score: activePlayer.score + turnScoring.totalPoints,
      wordsCount: (activePlayer.wordsCount || 0) + validation.formedWords.length,
      highestWord: nextHighestWord,
      rack: [...remainingRack, ...drawn],
    };

    triggerHaptic();
    playSound('wordSubmit');
    setIsSubmitting(false);

    await advanceTurnAndSave({
      nextBoard,
      nextBag: remainingBag,
      updatedPlayers,
      addedWordsCount: validation.formedWords.length,
      consecutivePasses: 0,
    });
  };

  // Confirm Pass Turn (Slide 8)
  const handleConfirmPassTurn = async () => {
    setShowPassModal(false);
    triggerHaptic();
    await advanceTurnAndSave({
      nextBoard: match.board,
      nextBag: match.bag,
      updatedPlayers: match.players,
      addedWordsCount: 0,
      consecutivePasses: (match.consecutivePasses || 0) + 1,
    });
  };

  // Confirm Pause Game (Slide 9)
  const handleConfirmPauseGame = async () => {
    setShowPauseModal(false);
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - turnStartRef.current) / 1000)
    );
    await saveMatch({
      ...match,
      status: 'in_progress',
      durationSeconds: match.durationSeconds + elapsed,
    });
    navigation.navigate('MainTabs', { screen: 'Home' });
  };

  // Open Exchange Tiles Screen (Slide 6)
  const handleOpenExchange = () => {
    if (rules.allowExchange === false) {
      playSound('invalidMove');
      showToast(
        'Exchange disabled',
        'Tile exchange is turned off in these game rules.'
      );
      return;
    }
    const minBag = rules.allowExchangeMinBag ?? 7;
    if (match.bag.length < minBag) {
      playSound('invalidMove');
      showToast(
        'Cannot exchange tiles',
        `At least ${minBag} tiles must remain in the bag to exchange.`
      );
      return;
    }
    setPendingPlacements([]);
    setSelectedTileId(null);
    navigation.navigate('ExchangeTiles', { gameId: match.id });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <Animated.View style={[styles.animatedMain, { opacity: contentOpacity }]}>
        {/* Top Score Header */}
      <ScoreHeader
        level={match.level}
        bagCount={match.bag.length}
        players={match.players}
        currentTurnIndex={match.currentTurnIndex}
        totalTurns={match.totalTurns}
        onBackPress={() => setShowPauseModal(true)}
        onSettingsPress={() =>
          navigation.navigate('InGameSettings', { gameId: match.id })
        }
      />

      {/* Validation Error Banner (matches Design System Toast) */}
      {feedbackBanner && (
        <View style={styles.errorToast}>
          <Icon name="alert-circle" size={16} color={COLORS.danger} />
          <View style={styles.toastTextWrap}>
            <Text style={styles.toastTitle}>{feedbackBanner.title}</Text>
            <Text style={styles.toastSub}>{feedbackBanner.message}</Text>
          </View>
        </View>
      )}

      {/* 15x15 Interactive Scrabble Board */}
      <View style={styles.boardSection}>
        <ScrabbleBoard
          board={match.board}
          pendingPlacements={pendingPlacements}
          onCellPress={handleBoardCellPress}
        />
      </View>

      {/* Player's 7-Tile Rack */}
      <TileRack
        rack={activePlayer.rack}
        placedTileIds={placedTileIds}
        selectedTileId={selectedTileId}
        rackSize={rules.rackSize || 7}
        onSelectTile={handleSelectRackTile}
      />

      {/* Live Word Preview Bar (visible when tiles are placed on board) */}
      <WordPreviewBar
        word={livePreview.word}
        points={livePreview.points}
      />

      {/* Bottom Controls */}
      <View style={styles.controlsArea}>
        {/* Primary Submit Word Button */}
        <TouchableOpacity
          style={styles.submitBtn}
          activeOpacity={0.85}
          onPress={handleSubmitWord}
        >
          <Icon name="send" size={16} color={COLORS.white} />
          <Text style={styles.submitBtnText}>
            {isSubmitting ? 'Checking...' : 'Submit Word'}
          </Text>
        </TouchableOpacity>

        {/* 5 Utility Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[
              styles.actionItem,
              rules.allowExchange === false && styles.actionItemDisabled,
            ]}
            onPress={handleOpenExchange}
          >
            <Icon
              name="repeat"
              size={17}
              color={
                rules.allowExchange === false
                  ? COLORS.textMuted
                  : COLORS.primary
              }
            />
            <Text
              style={[
                styles.actionLabel,
                rules.allowExchange === false && styles.actionLabelDisabled,
              ]}
            >
              Exchange Tiles
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={handleShuffleRack}
          >
            <Icon name="shuffle" size={17} color={COLORS.primary} />
            <Text style={styles.actionLabel}>Shuffle</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => setShowPassModal(true)}
          >
            <Icon name="skip-forward" size={17} color={COLORS.primary} />
            <Text style={styles.actionLabel}>Pass Turn</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={handleUndoMove}
          >
            <Icon
              name="corner-up-left"
              size={17}
              color={
                pendingPlacements.length > 0
                  ? COLORS.primary
                  : COLORS.textMuted
              }
            />
            <Text style={styles.actionLabel}>Undo Move</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => setShowPauseModal(true)}
          >
            <Icon name="pause" size={17} color={COLORS.primary} />
            <Text style={styles.actionLabel}>Pause</Text>
          </TouchableOpacity>
        </View>

        {/* Hide Tiles · Pass Device */}
        <TouchableOpacity
          style={styles.hidePassBtn}
          activeOpacity={0.8}
          onPress={() =>
            navigation.replace('PassDevice', { gameId: match.id })
          }
        >
          <Text style={styles.hidePassBtnText}>
            Hide Tiles · Pass Device
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modals */}
      <PassTurnModal
        visible={showPassModal}
        onConfirmPass={handleConfirmPassTurn}
        onCancel={() => setShowPassModal(false)}
      />

      <PauseGameModal
        visible={showPauseModal}
        onConfirmPause={handleConfirmPauseGame}
        onCancel={() => setShowPauseModal(false)}
      />

      <BlankTileModal
        visible={Boolean(blankTargetCoord)}
        onSelectLetter={handleAssignBlankLetter}
        onCancel={() => setBlankTargetCoord(null)}
      />
      </Animated.View>

      {showLoaderOverlay && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: loaderOpacity }]}
        >
          <ScrabbleLoader overlay compact subtitle="Loading game board..." />
        </Animated.View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  shellSpacer: {
    flex: 1,
  },
  animatedMain: {
    flex: 1,
    justifyContent: 'space-between',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
  },
  errorToast: {
    marginHorizontal: SPACING.lg,
    marginBottom: 4,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F5C2BC',
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toastTextWrap: {
    flex: 1,
  },
  toastTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.danger,
  },
  toastSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  boardSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsArea: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    gap: 10,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: {
    color: COLORS.white,
    fontSize: 15.5,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  actionItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flex: 1,
  },
  actionItemDisabled: {
    opacity: 0.45,
  },
  actionLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  actionLabelDisabled: {
    color: COLORS.textMuted,
  },
  hidePassBtn: {
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidePassBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

export default GameScreen;
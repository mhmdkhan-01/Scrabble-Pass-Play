import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  StatusBar,
  Alert,
  TextInput,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import { pick, types } from '@react-native-documents/picker';
import ScreenHeader from '../components/common/ScreenHeader';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';
import {
  BOARD_SIZE,
  BOARD_MULTIPLIERS,
  CENTER_COORD,
} from '../constants/boardLayout';
import {
  DEFAULT_GAME_RULES,
  getTotalTilesCount,
} from '../constants/defaultRules';
import {
  importLevelDictionary,
  getDictionaryMetaForLevel,
  isWordValidForLevel,
} from '../database/dictionaryRepository';

const SECTION_TABS = ['Start', 'Letters', 'Rules', 'Dictionary'];

const LEVEL_TABLE_NAMES = {
  1: 'Starter Table',
  2: 'Casual Table',
  3: 'Club Table',
  4: 'Challenger Table',
  5: 'Tournament Table',
  6: 'Master Table',
  7: 'Grandmaster Table',
  8: 'Champion Table',
};

const formatCoordLabel = (coord = CENTER_COORD) => {
  const row = Number.isInteger(coord?.row) ? coord.row : CENTER_COORD.row;
  const col = Number.isInteger(coord?.col) ? coord.col : CENTER_COORD.col;
  const colLetter = String.fromCharCode(65 + col);
  return `(${row}, ${col}) · ${colLetter}${row + 1}`;
};

const RulesEditorScreen = ({ route, navigation }) => {
  const { getRulesForLevel, updateRulesForLevel } = useSettings();
  const levels = DEFAULT_GAME_RULES.levels || [1, 2, 3, 4, 5, 6, 7, 8];

  const [selectedLevel, setSelectedLevel] = useState(
    route.params?.level ?? levels[0]
  );
  const [activeTab, setActiveTab] = useState('Start');
  const [applyToAllLevels, setApplyToAllLevels] = useState(false);

  const { width: windowWidth } = useWindowDimensions();
  const miniBoardCellSize =
    (windowWidth - SPACING.xl * 2 - 16 - (BOARD_SIZE - 1) * 1.5) / BOARD_SIZE;

  const [draftRules, setDraftRules] = useState(() =>
    JSON.parse(JSON.stringify(getRulesForLevel(route.params?.level ?? levels[0])))
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isSwitchingView, setIsSwitchingView] = useState(false);
  const tabOpacity = useRef(new Animated.Value(1)).current;

  // Dictionary tab state
  const [dictMeta, setDictMeta] = useState(null);
  const [checkWordText, setCheckWordText] = useState('');
  const [checkResult, setCheckResult] = useState(null);
  const [isCheckingWord, setIsCheckingWord] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadMeta = async () => {
      try {
        const meta = await getDictionaryMetaForLevel(selectedLevel);
        if (isMounted) setDictMeta(meta);
      } catch {
        if (isMounted) setDictMeta(null);
      }
    };
    loadMeta();
    return () => {
      isMounted = false;
    };
  }, [selectedLevel]);

  const triggerViewTransition = (updateFn) => {
    setIsSwitchingView(true);
    requestAnimationFrame(() => {
      updateFn();
      tabOpacity.setValue(0.85);
      Animated.timing(tabOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      setTimeout(() => {
        setIsSwitchingView(false);
      }, 150);
    });
  };

  const handleSelectLevel = (lvl) => {
    if (lvl === selectedLevel) return;
    triggerViewTransition(() => {
      setSelectedLevel(lvl);
      setDraftRules(JSON.parse(JSON.stringify(getRulesForLevel(lvl))));
      setCheckResult(null);
    });
  };

  const handleSelectTab = (tab) => {
    if (tab === activeTab) return;
    triggerViewTransition(() => {
      setActiveTab(tab);
    });
  };

  const totalBagTiles = getTotalTilesCount(draftRules.tiles);

  const adjustGeneralNumber = (field, delta, min, max) => {
    setDraftRules((prev) => {
      const current = Number(prev[field] ?? 0);
      const next = Math.min(max, Math.max(min, current + delta));
      return {
        ...prev,
        ruleSetName: 'Custom Rules',
        sourceLabel: 'Source: Custom · Modified in Settings',
        [field]: next,
      };
    });
  };

  const toggleRuleField = (field, val) => {
    setDraftRules((prev) => ({
      ...prev,
      ruleSetName: 'Custom Rules',
      sourceLabel: 'Source: Custom · Modified in Settings',
      [field]: val,
    }));
  };

  const setStartSquare = (row, col) => {
    setDraftRules((prev) => ({
      ...prev,
      ruleSetName: 'Custom Rules',
      sourceLabel: 'Source: Custom · Modified in Settings',
      startSquare: { row, col },
    }));
  };

  const currentStartSquare = draftRules.startSquare || CENTER_COORD;

  const getMiniCellColors = (mult) => {
    switch (mult) {
      case 'TW':
        return { bg: COLORS.tw, textColor: COLORS.white };
      case 'DW':
        return { bg: COLORS.dw, textColor: COLORS.textPrimary };
      case 'TL':
        return { bg: COLORS.tl, textColor: COLORS.white };
      case 'DL':
        return { bg: COLORS.dl, textColor: COLORS.textPrimary };
      default:
        return { bg: COLORS.wood, textColor: COLORS.textPrimary };
    }
  };

  const toggleExchangeRule = (val) => {
    setDraftRules((prev) => ({
      ...prev,
      ruleSetName: 'Custom Rules',
      sourceLabel: 'Source: Custom · Modified in Settings',
      allowExchange: val,
    }));
  };

  // Rescales every letter quantity proportionally so their sum = target bag size.
  const adjustBagSizeTotal = (target) => {
    const clampedTarget = Math.min(300, Math.max(14, target));
    setDraftRules((prev) => {
      const currentTotal = getTotalTilesCount(prev.tiles);
      if (currentTotal === 0 || clampedTarget === currentTotal) return prev;

      const rawItems = prev.tiles.map((t) => ({
        letter: t.letter,
        rawQty: (Number(t.quantity || 0) * clampedTarget) / currentTotal,
      }));

      const qtyMap = {};
      let assigned = 0;
      rawItems.forEach((r) => {
        qtyMap[r.letter] = Math.floor(r.rawQty);
        assigned += Math.floor(r.rawQty);
      });

      const byRemainder = [...rawItems].sort(
        (a, b) =>
          b.rawQty - Math.floor(b.rawQty) - (a.rawQty - Math.floor(a.rawQty))
      );
      let remainder = clampedTarget - assigned;
      for (let i = 0; i < byRemainder.length && remainder > 0; i += 1) {
        qtyMap[byRemainder[i].letter] += 1;
        remainder -= 1;
      }

      return {
        ...prev,
        ruleSetName: 'Custom Rules',
        sourceLabel: 'Source: Custom · Modified in Settings',
        tiles: prev.tiles.map((t) => ({ ...t, quantity: qtyMap[t.letter] })),
      };
    });
  };

  const adjustTileField = (letter, field, delta, min, max) => {
    setDraftRules((prev) => {
      const updatedTiles = prev.tiles.map((item) => {
        if (item.letter !== letter) return item;
        const nextVal = Math.min(
          max,
          Math.max(min, Number(item[field]) + delta)
        );
        return { ...item, [field]: nextVal };
      });
      return {
        ...prev,
        ruleSetName: 'Custom Rules',
        sourceLabel: 'Source: Custom · Modified in Settings',
        tiles: updatedTiles,
      };
    });
  };

  const handleSaveRules = async () => {
    if (totalBagTiles < draftRules.rackSize * 2) {
      Alert.alert(
        'Too Few Tiles',
        `Total tiles in the bag (${totalBagTiles}) must be at least ${
          draftRules.rackSize * 2
        } to start a 2-player game.`
      );
      return;
    }

    setIsSaving(true);
    await updateRulesForLevel(selectedLevel, draftRules, applyToAllLevels);
    setIsSaving(false);
    Alert.alert(
      'Rules Saved',
      applyToAllLevels
        ? 'Your custom rules now apply to all levels for new matches.'
        : `Your custom rules now apply to Level ${selectedLevel} for new matches.`,
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  const handleConfirmReset = async () => {
    setIsResetting(true);
    const resetCopy = JSON.parse(JSON.stringify(DEFAULT_GAME_RULES));
    setDraftRules(resetCopy);
    await updateRulesForLevel(selectedLevel, resetCopy, applyToAllLevels);
    setIsResetting(false);
    setShowResetConfirm(false);
    Alert.alert(
      'Reset Complete',
      applyToAllLevels
        ? 'Restored Standard English Scrabble rules for all levels.'
        : `Restored Standard English Scrabble rules for Level ${selectedLevel}.`
    );
  };

  const handleChooseDictionaryFile = async () => {
    try {
      const [file] = await pick({
        type: [types.plainText],
      });
      if (!file || !file.uri) return;

      const response = await fetch(file.uri);
      const content = await response.text();

      const result = await importLevelDictionary(
        selectedLevel,
        file.name || `level_${selectedLevel}.txt`,
        content
      );
      setDictMeta({
        level: selectedLevel,
        file_name: result.fileName,
        word_count: result.wordCount,
      });
      Alert.alert(
        'Dictionary Imported',
        `Loaded ${result.wordCount} words for Level ${selectedLevel}.`
      );
    } catch (err) {
      if (err?.code !== 'DOCUMENT_PICKER_CANCELED') {
        Alert.alert(
          'Import Error',
          `Could not read file: ${err?.message || 'Unknown error'}`
        );
      }
    }
  };

  const handleCheckWord = async () => {
    const normalized = checkWordText.trim().toUpperCase();
    if (!normalized || isCheckingWord) return;
    setIsCheckingWord(true);
    const valid = await isWordValidForLevel(selectedLevel, normalized);
    setCheckResult(valid);
    setIsCheckingWord(false);
  };

  const levelTableLabel =
    draftRules.ruleSetName && draftRules.ruleSetName !== 'Standard English'
      ? draftRules.ruleSetName
      : LEVEL_TABLE_NAMES[selectedLevel] || `Level ${selectedLevel} Table`;

  const renderStartTab = () => (
    <View style={styles.tabBody}>
      {/* Start Square Info Card */}
      <View style={styles.startInfoCard}>
        <View style={styles.startInfoIconWrap}>
          <Icon name="crosshair" size={20} color={COLORS.primary} />
        </View>
        <View style={styles.startInfoTextCol}>
          <Text style={styles.startInfoTitle}>
            Start Square: {formatCoordLabel(currentStartSquare)}
          </Text>
          <Text style={styles.startInfoSub}>
            Tap any square on the 15×15 board below to set where the first move
            must start in Level {selectedLevel}.
          </Text>
        </View>
      </View>

      {/* Interactive 15x15 Board */}
      <View style={styles.miniBoardFrame}>
        {Array.from({ length: BOARD_SIZE }).map((_, rowIdx) => (
          <View key={rowIdx} style={styles.miniBoardRow}>
            {Array.from({ length: BOARD_SIZE }).map((__, colIdx) => {
              const mult = BOARD_MULTIPLIERS[rowIdx][colIdx];
              const { bg, textColor } = getMiniCellColors(mult);
              const isStart =
                currentStartSquare.row === rowIdx &&
                currentStartSquare.col === colIdx;
              return (
                <TouchableOpacity
                  key={colIdx}
                  activeOpacity={0.75}
                  onPress={() => setStartSquare(rowIdx, colIdx)}
                  style={[
                    styles.miniBoardCell,
                    {
                      width: miniBoardCellSize,
                      height: miniBoardCellSize,
                      backgroundColor: isStart ? COLORS.golden : bg,
                    },
                    isStart && styles.miniBoardCellSelected,
                  ]}
                >
                  {isStart ? (
                    <Text
                      style={[
                        styles.miniBoardStar,
                        { fontSize: Math.max(10, miniBoardCellSize * 0.62) },
                      ]}
                    >
                      ★
                    </Text>
                  ) : mult ? (
                    <Text
                      style={[
                        styles.miniBoardMultText,
                        {
                          color: textColor,
                          fontSize: Math.max(6, miniBoardCellSize * 0.34),
                        },
                      ]}
                    >
                      {mult}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      {/* Reset to Center Button */}
      <TouchableOpacity
        style={styles.resetCenterBtn}
        activeOpacity={0.8}
        onPress={() => setStartSquare(CENTER_COORD.row, CENTER_COORD.col)}
      >
        <Icon name="maximize-2" size={16} color={COLORS.primary} />
        <Text style={styles.resetCenterText}>
          Reset to Center {formatCoordLabel(CENTER_COORD)}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderLettersTab = () => (
    <View style={styles.tabBody}>
      {/* Live Bag & Rule Summary Card */}
      <View style={styles.summaryMintCard}>
        <View style={styles.summaryTopRow}>
          <Text style={styles.summaryTitle}>{draftRules.ruleSetName}</Text>
          <View style={styles.bagBadge}>
            <Text style={styles.bagBadgeText}>{totalBagTiles} tiles</Text>
          </View>
        </View>
        <Text style={styles.summarySub}>
          {applyToAllLevels
            ? 'Changes apply to new games only, on every level.'
            : `Changes apply to new games only, on Level ${selectedLevel}.`}
        </Text>
      </View>

      {/* Bag & Rack Controls */}
      <View style={styles.card}>
        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Rack Size</Text>
            <Text style={styles.ruleDesc}>Tiles held per player</Text>
          </View>
          <View style={styles.stepperGroup}>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => adjustGeneralNumber('rackSize', -1, 4, 10)}
            >
              <Icon name="minus" size={15} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>{draftRules.rackSize}</Text>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => adjustGeneralNumber('rackSize', 1, 4, 10)}
            >
              <Icon name="plus" size={15} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Bag Size</Text>
            <Text style={styles.ruleDesc}>
              Total tiles in the bag (official: 100)
            </Text>
          </View>
          <View style={styles.stepperGroup}>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => adjustBagSizeTotal(totalBagTiles - 5)}
            >
              <Icon name="minus" size={15} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>{totalBagTiles}</Text>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => adjustBagSizeTotal(totalBagTiles + 5)}
            >
              <Icon name="plus" size={15} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Allow Tile Exchange</Text>
            <Text style={styles.ruleDesc}>
              Players can swap rack tiles for new ones
            </Text>
          </View>
          <Switch
            value={draftRules.allowExchange !== false}
            onValueChange={toggleExchangeRule}
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>

        <View style={styles.divider} />

        <View
          style={[
            styles.ruleControlRow,
            draftRules.allowExchange === false && styles.ruleRowDisabled,
          ]}
        >
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Min Bag for Exchange</Text>
            <Text style={styles.ruleDesc}>
              Tiles needed in bag to swap (0 = always allowed)
            </Text>
          </View>
          <View style={styles.stepperGroup}>
            <TouchableOpacity
              style={styles.stepBtn}
              disabled={draftRules.allowExchange === false}
              onPress={() =>
                adjustGeneralNumber('allowExchangeMinBag', -1, 0, 30)
              }
            >
              <Icon name="minus" size={15} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>
              {draftRules.allowExchangeMinBag}
            </Text>
            <TouchableOpacity
              style={styles.stepBtn}
              disabled={draftRules.allowExchange === false}
              onPress={() =>
                adjustGeneralNumber('allowExchangeMinBag', 1, 0, 30)
              }
            >
              <Icon name="plus" size={15} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Letter Points & Quantities List */}
      <Text style={styles.sectionTitle}>Letter Points & Quantities</Text>
      <View style={styles.tilesList}>
        {draftRules.tiles.map((item) => {
          const isBlank = item.letter === 'BLANK';
          return (
            <View key={item.letter} style={styles.tileRowCard}>
              <View style={styles.tileBadge}>
                <Text style={styles.tileBadgeLetter}>
                  {isBlank ? '★' : item.letter}
                </Text>
                <Text style={styles.tileBadgePts}>{item.points}</Text>
              </View>

              <View style={styles.tileNameWrap}>
                <Text style={styles.tileName}>
                  {isBlank ? 'Blank' : item.letter}
                </Text>
                <Text style={styles.tileSubtotal}>
                  {item.quantity * item.points} total pts
                </Text>
              </View>

              <View style={styles.miniControlBlock}>
                <Text style={styles.miniControlLabel}>Points</Text>
                <View style={styles.miniStepper}>
                  <TouchableOpacity
                    style={styles.miniStepBtn}
                    onPress={() =>
                      adjustTileField(item.letter, 'points', -1, 0, 25)
                    }
                  >
                    <Icon name="minus" size={12} color={COLORS.primary} />
                  </TouchableOpacity>
                  <Text style={styles.miniStepVal}>{item.points}</Text>
                  <TouchableOpacity
                    style={styles.miniStepBtn}
                    onPress={() =>
                      adjustTileField(item.letter, 'points', 1, 0, 25)
                    }
                  >
                    <Icon name="plus" size={12} color={COLORS.primary} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.miniControlBlock}>
                <Text style={styles.miniControlLabel}>Qty</Text>
                <View style={styles.miniStepper}>
                  <TouchableOpacity
                    style={styles.miniStepBtn}
                    onPress={() =>
                      adjustTileField(item.letter, 'quantity', -1, 0, 30)
                    }
                  >
                    <Icon name="minus" size={12} color={COLORS.primary} />
                  </TouchableOpacity>
                  <Text style={styles.miniStepVal}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.miniStepBtn}
                    onPress={() =>
                      adjustTileField(item.letter, 'quantity', 1, 0, 30)
                    }
                  >
                    <Icon name="plus" size={12} color={COLORS.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );

  const renderRulesTab = () => (
    <View style={styles.tabBody}>
      {/* Card 1: Numeric Match Rules */}
      <View style={styles.card}>
        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Minimum word length</Text>
            <Text style={styles.ruleDesc}>
              Shortest valid word allowed in Level {selectedLevel}
            </Text>
          </View>
          <View style={styles.stepperGroup}>
            <TouchableOpacity
              style={styles.boxStepBtn}
              onPress={() => adjustGeneralNumber('minWordLength', -1, 2, 10)}
            >
              <Icon name="minus" size={14} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>
              {draftRules.minWordLength ?? 2}
            </Text>
            <TouchableOpacity
              style={styles.boxStepBtn}
              onPress={() => adjustGeneralNumber('minWordLength', 1, 2, 10)}
            >
              <Icon name="plus" size={14} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Full-rack Bingo bonus</Text>
            <Text style={styles.ruleDesc}>
              Bonus points for placing all {draftRules.rackSize} rack tiles
            </Text>
          </View>
          <View style={styles.stepperGroup}>
            <TouchableOpacity
              style={styles.boxStepBtn}
              onPress={() => adjustGeneralNumber('bingoBonus', -5, 0, 200)}
            >
              <Icon name="minus" size={14} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>+{draftRules.bingoBonus}</Text>
            <TouchableOpacity
              style={styles.boxStepBtn}
              onPress={() => adjustGeneralNumber('bingoBonus', 5, 0, 200)}
            >
              <Icon name="plus" size={14} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Consecutive pass limit</Text>
            <Text style={styles.ruleDesc}>
              Passes in a row before game automatically ends
            </Text>
          </View>
          <View style={styles.stepperGroup}>
            <TouchableOpacity
              style={styles.boxStepBtn}
              onPress={() =>
                adjustGeneralNumber('maxConsecutivePasses', -1, 0, 20)
              }
            >
              <Icon name="minus" size={14} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>
              {Number(draftRules.maxConsecutivePasses || 0) === 0
                ? 'Auto'
                : draftRules.maxConsecutivePasses}
            </Text>
            <TouchableOpacity
              style={styles.boxStepBtn}
              onPress={() =>
                adjustGeneralNumber('maxConsecutivePasses', 1, 0, 20)
              }
            >
              <Icon name="plus" size={14} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Card 2: Rule Toggles */}
      <View style={styles.card}>
        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Enable premium squares</Text>
            <Text style={styles.ruleDesc}>
              Apply DL, TL, DW, TW board bonuses
            </Text>
          </View>
          <Switch
            value={draftRules.premiumSquaresEnabled !== false}
            onValueChange={(val) =>
              toggleRuleField('premiumSquaresEnabled', val)
            }
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>

        <View style={styles.divider} />

        <View
          style={[
            styles.ruleControlRow,
            draftRules.premiumSquaresEnabled === false &&
              styles.ruleRowDisabled,
          ]}
        >
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>First-cover multipliers only</Text>
            <Text style={styles.ruleDesc}>
              Multipliers apply only when newly covered
            </Text>
          </View>
          <Switch
            value={draftRules.firstCoverOnly !== false}
            disabled={draftRules.premiumSquaresEnabled === false}
            onValueChange={(val) => toggleRuleField('firstCoverOnly', val)}
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>Start square gives 2× Word</Text>
            <Text style={styles.ruleDesc}>
              Applies DW multiplier on configured start cell
            </Text>
          </View>
          <Switch
            value={Number(draftRules.firstMoveMultiplier ?? 1) >= 2}
            onValueChange={(val) =>
              toggleRuleField('firstMoveMultiplier', val ? 2 : 1)
            }
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.ruleControlRow}>
          <View style={styles.ruleLabelCol}>
            <Text style={styles.ruleTitle}>End-game rack deductions</Text>
            <Text style={styles.ruleDesc}>
              Deduct remaining rack tiles when match ends
            </Text>
          </View>
          <Switch
            value={Boolean(draftRules.endGameRackDeduction)}
            onValueChange={(val) =>
              toggleRuleField('endGameRackDeduction', val)
            }
            trackColor={{ false: COLORS.border, true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Card 3: Premium Multiplier Values */}
      <View
        style={[
          styles.multiplierCard,
          draftRules.premiumSquaresEnabled === false && styles.ruleRowDisabled,
        ]}
      >
        <Text style={styles.multiplierCardOverline}>
          PREMIUM MULTIPLIER VALUES
        </Text>
        <View style={styles.multiplierGrid}>
          {[
            { label: 'DL', field: 'multiplierDL', fallback: 2 },
            { label: 'TL', field: 'multiplierTL', fallback: 3 },
            { label: 'DW', field: 'multiplierDW', fallback: 2 },
            { label: 'TW', field: 'multiplierTW', fallback: 3 },
          ].map((item) => (
            <View key={item.field} style={styles.multiplierCol}>
              <Text style={styles.multiplierColLabel}>{item.label}</Text>
              <View style={styles.multiplierStepperRow}>
                <TouchableOpacity
                  style={styles.smallBoxStepBtn}
                  disabled={draftRules.premiumSquaresEnabled === false}
                  onPress={() => adjustGeneralNumber(item.field, -1, 1, 10)}
                >
                  <Icon name="minus" size={12} color={COLORS.textSecondary} />
                </TouchableOpacity>
                <Text style={styles.multiplierVal}>
                  {draftRules[item.field] ?? item.fallback}
                </Text>
                <TouchableOpacity
                  style={styles.smallBoxStepBtn}
                  disabled={draftRules.premiumSquaresEnabled === false}
                  onPress={() => adjustGeneralNumber(item.field, 1, 1, 10)}
                >
                  <Icon name="plus" size={12} color={COLORS.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Apply to All Levels Toggle */}
      <View style={styles.applyAllRow}>
        <View style={styles.ruleLabelCol}>
          <Text style={styles.ruleTitle}>Apply to all levels</Text>
          <Text style={styles.ruleDesc}>
            {applyToAllLevels
              ? 'Saved rules will replace every level’s rules'
              : `Saved rules will only apply to Level ${selectedLevel}`}
          </Text>
        </View>
        <Switch
          value={applyToAllLevels}
          onValueChange={setApplyToAllLevels}
          trackColor={{ false: COLORS.border, true: COLORS.primary }}
          thumbColor={COLORS.white}
        />
      </View>
    </View>
  );

  const renderDictionaryTab = () => (
    <View style={styles.tabBody}>
      <View style={styles.dictCard}>
        <View style={styles.uploadHeaderRow}>
          <Text style={styles.uploadLabel}>
            Level {selectedLevel} dictionary
          </Text>
          <Text style={styles.fileStatusText} numberOfLines={1}>
            {dictMeta
              ? `${dictMeta.file_name} (${dictMeta.word_count})`
              : 'Default bundled'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.chooseFileBtn}
          activeOpacity={0.8}
          onPress={handleChooseDictionaryFile}
        >
          <Icon name="upload" size={16} color={COLORS.primary} />
          <Text style={styles.chooseFileText}>Choose file (.txt)</Text>
        </TouchableOpacity>

        <Text style={styles.dictCaption}>
          Upload a dictionary file (.txt) to customize word validation for Level{' '}
          {selectedLevel}.
        </Text>

        <View style={styles.divider} />

        <Text style={[styles.uploadLabel, styles.testWordLabel]}>
          Test a word
        </Text>
        <View style={styles.wordCheckRow}>
          <TextInput
            style={styles.wordCheckInput}
            placeholder="Type a word"
            placeholderTextColor={COLORS.textMuted}
            value={checkWordText}
            onChangeText={(text) => {
              setCheckWordText(text);
              setCheckResult(null);
            }}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={15}
            returnKeyType="search"
            onSubmitEditing={handleCheckWord}
          />
          <TouchableOpacity
            style={styles.checkWordBtn}
            activeOpacity={0.85}
            onPress={handleCheckWord}
            disabled={isCheckingWord}
          >
            <Text style={styles.checkWordBtnText}>
              {isCheckingWord ? 'Checking...' : 'Check'}
            </Text>
          </TouchableOpacity>
        </View>

        {checkResult !== null && (
          <Text
            style={[
              styles.wordCheckResult,
              checkResult
                ? styles.wordCheckResultValid
                : styles.wordCheckResultInvalid,
            ]}
          >
            {checkResult
              ? `✓ "${checkWordText.trim().toUpperCase()}" is valid for Level ${selectedLevel}`
              : `✗ "${checkWordText.trim().toUpperCase()}" is not in the Level ${selectedLevel} dictionary`}
          </Text>
        )}

        {!dictMeta && (
          <Text style={styles.wordCheckHint}>
            No custom dictionary uploaded for Level {selectedLevel} yet — the
            bundled default dictionary for this level is used instead.
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title="Administrator · Level Rules"
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity
            style={styles.headerResetBtn}
            activeOpacity={0.75}
            onPress={() => setShowResetConfirm((prev) => !prev)}
          >
            <Icon name="rotate-cw" size={20} color="#C84B31" />
          </TouchableOpacity>
        }
      />

      {/* Top Level Selector Tabs */}
      <View style={styles.topTabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.levelTabsRow}
        >
          {levels.map((lvl) => {
            const isActive = lvl === selectedLevel;
            return (
              <TouchableOpacity
                key={lvl}
                activeOpacity={0.8}
                onPress={() => handleSelectLevel(lvl)}
                style={[styles.levelTab, isActive && styles.levelTabActive]}
              >
                {isActive && (
                  <Icon
                    name="check"
                    size={13}
                    color={COLORS.white}
                    style={styles.levelTabCheck}
                  />
                )}
                <Text
                  style={[
                    styles.levelTabText,
                    isActive && styles.levelTabTextActive,
                  ]}
                >
                  Level {lvl}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Editing Level Badge Row */}
        <View style={styles.editingBadgeRow}>
          <View style={styles.editingPill}>
            <Text style={styles.editingPillText}>
              {applyToAllLevels
                ? 'EDITING ALL LEVELS'
                : `EDITING LEVEL ${selectedLevel} ONLY`}
            </Text>
          </View>
          <Text style={styles.editingTableLabel} numberOfLines={1}>
            {levelTableLabel}
          </Text>
        </View>
      </View>

      {/* Second Tab Bar: Start | Letters | Rules | Dictionary */}
      <View style={styles.sectionTabBar}>
        {SECTION_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={styles.sectionTabItem}
              activeOpacity={0.75}
              onPress={() => handleSelectTab(tab)}
            >
              <Text
                style={[
                  styles.sectionTabText,
                  isActive && styles.sectionTabTextActive,
                ]}
              >
                {tab}
              </Text>
              {isActive && <View style={styles.sectionTabIndicator} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {showResetConfirm && (
          <View style={styles.confirmCard}>
            <Text style={styles.confirmOverline}>CONFIRMATION PREVIEW</Text>
            <Text style={styles.confirmTitle}>Reset rules to default?</Text>
            <Text style={styles.confirmDesc}>
              {applyToAllLevels
                ? 'Restore standard 100-tile English point values, frequencies, and bonuses for every level.'
                : `Restore standard 100-tile English point values, frequencies, and bonuses for Level ${selectedLevel}.`}
            </Text>

            <View style={styles.confirmBtnsRow}>
              <TouchableOpacity
                style={styles.cancelMintBtn}
                onPress={() => setShowResetConfirm(false)}
              >
                <Text style={styles.cancelMintText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmDangerBtn}
                onPress={handleConfirmReset}
              >
                <Text style={styles.confirmDangerText}>Reset Rules</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <Animated.View style={{ opacity: tabOpacity }}>
          {activeTab === 'Start' && renderStartTab()}
          {activeTab === 'Letters' && renderLettersTab()}
          {activeTab === 'Rules' && renderRulesTab()}
          {activeTab === 'Dictionary' && renderDictionaryTab()}
        </Animated.View>
      </ScrollView>

      {/* Fixed Save Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.saveBtn}
          activeOpacity={0.85}
          onPress={handleSaveRules}
        >
          <Text style={styles.saveBtnText}>
            {isSaving ? 'Saving...' : 'Save Rules'}
          </Text>
        </TouchableOpacity>
      </View>

      {(isSaving || isResetting || isSwitchingView) && (
        <ScrabbleLoader
          overlay
          compact
          subtitle={
            isSaving || isResetting ? 'Saving rules...' : undefined
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerResetBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTabsWrapper: {
    paddingHorizontal: SPACING.xl,
  },
  levelTabsRow: {
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  levelTab: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  levelTabCheck: {
    marginRight: 6,
  },
  levelTabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  levelTabTextActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
  editingBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: SPACING.sm,
  },
  editingPill: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  editingPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  editingTableLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    flexShrink: 1,
  },
  sectionTabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionTabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    position: 'relative',
  },
  sectionTabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sectionTabTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  sectionTabIndicator: {
    position: 'absolute',
    bottom: 0,
    width: 36,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xxl,
  },
  tabBody: {
    gap: SPACING.md,
  },
  // Start Tab
  startInfoCard: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: '#C5E2CE',
    borderRadius: 16,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  startInfoIconWrap: {
    marginTop: 2,
  },
  startInfoTextCol: {
    flex: 1,
  },
  startInfoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 3,
  },
  startInfoSub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  miniBoardFrame: {
    backgroundColor: '#C5AC86',
    borderRadius: 12,
    padding: 6,
    alignSelf: 'center',
  },
  miniBoardRow: {
    flexDirection: 'row',
    gap: 1.5,
    marginBottom: 1.5,
  },
  miniBoardCell: {
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBoardCellSelected: {
    borderWidth: 1.5,
    borderColor: COLORS.textPrimary,
  },
  miniBoardMultText: {
    fontWeight: '800',
  },
  miniBoardStar: {
    color: COLORS.textPrimary,
    fontWeight: '800',
    lineHeight: undefined,
  },
  resetCenterBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: '#C5E2CE',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resetCenterText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  // Letters Tab
  summaryMintCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 18,
    padding: SPACING.lg,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  bagBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
  },
  bagBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  summarySub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  tilesList: {
    gap: 8,
  },
  tileRowCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tileBadge: {
    width: 40,
    height: 40,
    borderRadius: 9,
    backgroundColor: COLORS.tile,
    borderWidth: 1,
    borderColor: '#DFCFAF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBadgeLetter: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  tileBadgePts: {
    position: 'absolute',
    bottom: 2,
    right: 4,
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tileNameWrap: {
    flex: 1,
  },
  tileName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tileSubtotal: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  miniControlBlock: {
    alignItems: 'center',
  },
  miniControlLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 3,
  },
  miniStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniStepBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniStepVal: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
    minWidth: 20,
    textAlign: 'center',
  },
  // Rules Tab
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
  },
  ruleControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  ruleRowDisabled: {
    opacity: 0.45,
  },
  ruleLabelCol: {
    flex: 1,
    paddingRight: 10,
  },
  ruleTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  ruleDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxStepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    minWidth: 32,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  multiplierCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
  },
  multiplierCardOverline: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.6,
    marginBottom: SPACING.md,
  },
  multiplierGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  multiplierCol: {
    flex: 1,
    alignItems: 'center',
  },
  multiplierColLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  multiplierStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  smallBoxStepBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  multiplierVal: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
    minWidth: 16,
    textAlign: 'center',
  },
  applyAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 13,
  },
  // Dictionary Tab
  dictCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
  },
  uploadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    gap: 8,
  },
  uploadLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  fileStatusText: {
    fontSize: 12.5,
    color: COLORS.primary,
    fontWeight: '600',
    flexShrink: 1,
  },
  chooseFileBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: SPACING.sm,
  },
  chooseFileText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  dictCaption: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginBottom: SPACING.md,
  },
  testWordLabel: {
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  wordCheckRow: {
    flexDirection: 'row',
    gap: 8,
  },
  wordCheckInput: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  checkWordBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkWordBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  wordCheckResult: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: SPACING.sm,
  },
  wordCheckResultValid: {
    color: COLORS.primary,
  },
  wordCheckResultInvalid: {
    color: COLORS.danger,
  },
  wordCheckHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    lineHeight: 17,
  },
  // Reset Confirmation Card
  confirmCard: {
    backgroundColor: '#FBF1D6',
    borderRadius: 20,
    padding: SPACING.xl,
    marginBottom: SPACING.md,
  },
  confirmOverline: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  confirmTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  confirmDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: SPACING.lg,
  },
  confirmBtnsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  cancelMintBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelMintText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  confirmDangerBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDangerText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.white,
  },
  // Footer
  footer: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});

export default RulesEditorScreen;

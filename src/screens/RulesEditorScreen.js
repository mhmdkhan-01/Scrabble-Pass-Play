import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import ScreenHeader from '../components/common/ScreenHeader';
import { COLORS } from '../theme/colors';
import { SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';
import {
  DEFAULT_GAME_RULES,
  getTotalTilesCount,
} from '../constants/defaultRules';

const RulesEditorScreen = ({ route, navigation }) => {
  const { getRulesForLevel, updateRulesForLevel } = useSettings();
  const levels = DEFAULT_GAME_RULES.levels || [1, 2, 3, 4, 5, 6, 7, 8];

  const [selectedLevel, setSelectedLevel] = useState(
    route.params?.level ?? levels[0]
  );
  const [levelDropdownOpen, setLevelDropdownOpen] = useState(false);
  const [applyToAllLevels, setApplyToAllLevels] = useState(false);

  const [draftRules, setDraftRules] = useState(() =>
    JSON.parse(JSON.stringify(getRulesForLevel(route.params?.level ?? levels[0])))
  );
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSelectLevel = (lvl) => {
    setSelectedLevel(lvl);
    setLevelDropdownOpen(false);
    setDraftRules(JSON.parse(JSON.stringify(getRulesForLevel(lvl))));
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

  const toggleCenterRule = (val) => {
    setDraftRules((prev) => ({
      ...prev,
      ruleSetName: 'Custom Rules',
      sourceLabel: 'Source: Custom · Modified in Settings',
      mustCoverCenterOnFirstMove: val,
    }));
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

      // Hand out the remaining tiles to the largest fractional remainders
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
        const nextVal = Math.min(max, Math.max(min, Number(item[field]) + delta));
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
    const resetCopy = JSON.parse(JSON.stringify(DEFAULT_GAME_RULES));
    setDraftRules(resetCopy);
    await updateRulesForLevel(selectedLevel, resetCopy, applyToAllLevels);
    setShowResetConfirm(false);
    Alert.alert(
      'Reset Complete',
      applyToAllLevels
        ? 'Restored Standard English Scrabble rules for all levels.'
        : `Restored Standard English Scrabble rules for Level ${selectedLevel}.`
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title="Game Rules"
        subtitle="Customize points, tile counts & bonuses"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Level Selector */}
        <Text style={styles.sectionTitle}>Level Rules</Text>
        <TouchableOpacity
          style={styles.levelSelector}
          activeOpacity={0.8}
          onPress={() => setLevelDropdownOpen((prev) => !prev)}
        >
          <Text style={styles.levelSelectorText}>Level {selectedLevel}</Text>
          <Icon
            name={levelDropdownOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={COLORS.textSecondary}
          />
        </TouchableOpacity>

        {levelDropdownOpen && (
          <View style={styles.dropdownBox}>
            {levels.map((lvl) => (
              <TouchableOpacity
                key={lvl}
                style={[
                  styles.dropdownOption,
                  lvl === selectedLevel && styles.dropdownOptionActive,
                ]}
                onPress={() => handleSelectLevel(lvl)}
              >
                <Text
                  style={[
                    styles.dropdownOptionText,
                    lvl === selectedLevel && styles.dropdownOptionTextActive,
                  ]}
                >
                  Level {lvl}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Apply To All Levels Toggle */}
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
              ? 'Changes apply to new games only, on every level. Active in-progress games keep their original rules.'
              : `Changes apply to new games only, on Level ${selectedLevel}. Active in-progress games keep their original rules.`}
          </Text>
        </View>

        {/* Section 1: Match Rules */}
        <Text style={styles.sectionTitle}>Match Rules</Text>
        <View style={styles.card}>
          {/* Rack Size */}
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

          {/* Bag Size (total tiles) */}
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

          {/* Bingo Bonus */}
          <View style={styles.ruleControlRow}>
            <View style={styles.ruleLabelCol}>
              <Text style={styles.ruleTitle}>Full-Rack Bonus</Text>
              <Text style={styles.ruleDesc}>Extra points using all tiles</Text>
            </View>
            <View style={styles.stepperGroup}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustGeneralNumber('bingoBonus', -5, 0, 200)}
              >
                <Icon name="minus" size={15} color={COLORS.primary} />
              </TouchableOpacity>
              <Text style={styles.stepValue}>{draftRules.bingoBonus}</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustGeneralNumber('bingoBonus', 5, 0, 200)}
              >
                <Icon name="plus" size={15} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Allow Tile Exchange Toggle */}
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

          {/* Min Bag to Exchange */}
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

          <View style={styles.divider} />

          {/* First Move Center Star Toggle */}
          <View style={styles.ruleControlRow}>
            <View style={styles.ruleLabelCol}>
              <Text style={styles.ruleTitle}>Center Start Required</Text>
              <Text style={styles.ruleDesc}>
                First word must cover center square
              </Text>
            </View>
            <Switch
              value={Boolean(draftRules.mustCoverCenterOnFirstMove)}
              onValueChange={toggleCenterRule}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>
        </View>

        {/* Section 2: Tile Values & Bag Frequencies */}
        <Text style={styles.sectionTitle}>Letter Points & Quantities</Text>
        <View style={styles.tilesList}>
          {draftRules.tiles.map((item) => {
            const isBlank = item.letter === 'BLANK';
            return (
              <View key={item.letter} style={styles.tileRowCard}>
                {/* Tile Preview Badge */}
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

                {/* Points Stepper */}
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

                {/* Quantity Stepper */}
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

        {/* Reset to Standard Trigger */}
        <TouchableOpacity
          style={styles.resetOutlineBtn}
          activeOpacity={0.8}
          onPress={() => setShowResetConfirm(true)}
        >
          <Text style={styles.resetOutlineText}>Reset to Standard Rules</Text>
        </TouchableOpacity>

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
    paddingBottom: SPACING.xxl,
  },
  summaryMintCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 18,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  levelSelector: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  levelSelectorText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  dropdownBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  dropdownOption: {
    paddingVertical: 10,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownOptionActive: {
    backgroundColor: COLORS.secondary,
  },
  dropdownOptionText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  dropdownOptionTextActive: {
    fontWeight: '700',
    color: COLORS.primary,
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
    marginBottom: SPACING.lg,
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
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  ruleControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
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
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    minWidth: 28,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  tilesList: {
    gap: 8,
    marginBottom: SPACING.lg,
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
  resetOutlineBtn: {
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  resetOutlineText: {
    fontSize: 15,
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
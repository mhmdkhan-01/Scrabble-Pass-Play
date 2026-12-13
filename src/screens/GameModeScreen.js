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
import ScreenHeader from '../components/common/ScreenHeader';
import { COLORS } from '../theme/colors';
import { SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';
import { CENTER_COORD } from '../constants/boardLayout';
import { getDictionaryMetaForLevel } from '../database/dictionaryRepository';

const DEFAULT_DICT_COUNTS = {
  1: 4499,
  2: 4732,
  3: 4878,
  4: 4879,
  5: 6652,
  6: 6651,
  7: 6701,
  8: 6700,
};

const LEVEL_DESCRIPTIONS = {
  1: {
    name: 'Starter Table',
    desc: 'Foundational everyday words with classic board rules.',
  },
  2: {
    name: 'Casual Table',
    desc: 'Expanded common vocabulary for relaxed head-to-head play.',
  },
  3: {
    name: 'Club Table',
    desc: 'Broader word list with balanced scoring and board tactics.',
  },
  4: {
    name: 'Challenger Table',
    desc: 'Rich vocabulary designed for strategic multi-word plays.',
  },
  5: {
    name: 'Tournament Table',
    desc: 'Competitive word list for sharper tactical matches.',
  },
  6: {
    name: 'Master Table',
    desc: 'Deep dictionary coverage for experienced wordsmiths.',
  },
  7: {
    name: 'Grandmaster Table',
    desc: 'Extensive lexicon for high-scoring parallel plays.',
  },
  8: {
    name: 'Champion Table',
    desc: 'Full lexicon challenge with customizable board rules.',
  },
};

const formatStartCoord = (coord = CENTER_COORD) => {
  const row = Number.isInteger(coord?.row) ? coord.row : CENTER_COORD.row;
  const col = Number.isInteger(coord?.col) ? coord.col : CENTER_COORD.col;
  const colLetter = String.fromCharCode(65 + col);
  return `(${row}, ${col}) · ${colLetter}${row + 1}`;
};

const GameModeScreen = ({ navigation }) => {
  const { rules, getRulesForLevel } = useSettings();
  const availableLevels = rules.levels || [1, 2, 3, 4, 5, 6, 7, 8];

  const [selectedLevel, setSelectedLevel] = useState(availableLevels[0]);
  const [playerCount, setPlayerCount] = useState(2);
  const [dictMeta, setDictMeta] = useState(null);

  useFocusEffect(
    useCallback(() => {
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
    }, [selectedLevel])
  );

  const levelRules = getRulesForLevel(selectedLevel);
  const levelInfo = LEVEL_DESCRIPTIONS[selectedLevel] || {
    name: `Level ${selectedLevel} Table`,
    desc: 'Custom word list, start square, and letter rules.',
  };
  const tableTitle =
    levelRules.ruleSetName && levelRules.ruleSetName !== 'Standard English'
      ? levelRules.ruleSetName
      : levelInfo.name;

  const dictLabel =
    dictMeta && dictMeta.word_count > 0
      ? `Custom Dict (${dictMeta.word_count} words)`
      : `Default Dict (${DEFAULT_DICT_COUNTS[selectedLevel] || 4499} words)`;

  const startLabel = `Start: ${formatStartCoord(levelRules.startSquare)}`;
  const bingoBonusVal = Number(levelRules.bingoBonus ?? 50);
  const bingoLabel = `Bingo: +${bingoBonusVal}`;

  const firstRowLevels = availableLevels.slice(0, 4);
  const secondRowLevels = availableLevels.slice(4, 8);

  const handleContinue = () => {
    navigation.navigate('PlayersSetup', {
      level: selectedLevel,
      playerCount,
    });
  };

  const renderLevelRow = (rowLevels) => (
    <View style={styles.levelGridRow}>
      {rowLevels.map((lvl) => {
        const isSelected = lvl === selectedLevel;
        return (
          <TouchableOpacity
            key={lvl}
            style={[styles.levelBox, isSelected && styles.levelBoxSelected]}
            activeOpacity={0.8}
            onPress={() => setSelectedLevel(lvl)}
          >
            <Text
              style={[
                styles.levelBoxText,
                isSelected && styles.levelBoxTextSelected,
              ]}
            >
              Level {lvl}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title="Game Mode"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Step Pill & Heading */}
        <View style={styles.stepPill}>
          <Text style={styles.stepPillText}>NEW GAME · 1 OF 2</Text>
        </View>

        <Text style={styles.heroTitle}>Choose level & table</Text>
        <Text style={styles.heroSubtitle}>
          Each level has its own word list, start square, and letter rules.
        </Text>

        {/* Level Boxes Grid (1–8) */}
        <Text style={styles.sectionLabel}>SELECT LEVEL (1–8)</Text>
        <View style={styles.levelGrid}>
          {renderLevelRow(firstRowLevels)}
          {secondRowLevels.length > 0 && renderLevelRow(secondRowLevels)}
        </View>

        {/* Selected Level Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeaderRow}>
            <View style={styles.summaryTitleGroup}>
              <View style={styles.levelTagPill}>
                <Text style={styles.levelTagText}>LEVEL {selectedLevel}</Text>
              </View>
              <Text style={styles.summaryTableName} numberOfLines={1}>
                {tableTitle}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() =>
                navigation.navigate('RulesEditor', { level: selectedLevel })
              }
            >
              <Text style={styles.customizeLink}>Customize</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.summaryDesc}>{levelInfo.desc}</Text>

          <View style={styles.chipsRow}>
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>{dictLabel}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>{startLabel}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>{bingoLabel}</Text>
            </View>
          </View>
        </View>

        {/* Players Section */}
        <Text style={styles.sectionLabel}>PLAYERS</Text>

        {/* 2 Players Card */}
        <TouchableOpacity
          style={[
            styles.modeCard,
            playerCount === 2 && styles.modeCardSelected,
          ]}
          activeOpacity={0.85}
          onPress={() => setPlayerCount(2)}
        >
          <View
            style={[
              styles.modeIconBox,
              playerCount === 2
                ? styles.modeIconBoxSelected
                : styles.modeIconBoxDefault,
            ]}
          >
            <Icon
              name="users"
              size={20}
              color={playerCount === 2 ? COLORS.white : COLORS.textPrimary}
            />
          </View>

          <View style={styles.modeTextCol}>
            <Text style={styles.modeTitle}>2 Players</Text>
            <Text style={styles.modeDesc}>
              Classic head-to-head on one shared device
            </Text>
          </View>

          {playerCount === 2 ? (
            <View style={styles.checkedCircle}>
              <Icon name="check" size={14} color={COLORS.white} />
            </View>
          ) : (
            <View style={styles.uncheckedCircle} />
          )}
        </TouchableOpacity>

        {/* 4 Players Card */}
        <TouchableOpacity
          style={[
            styles.modeCard,
            playerCount === 4 && styles.modeCardSelected,
          ]}
          activeOpacity={0.85}
          onPress={() => setPlayerCount(4)}
        >
          <View
            style={[
              styles.modeIconBox,
              playerCount === 4
                ? styles.modeIconBoxSelected
                : styles.modeIconBoxDefault,
            ]}
          >
            <Icon
              name="users"
              size={20}
              color={playerCount === 4 ? COLORS.white : COLORS.textPrimary}
            />
          </View>

          <View style={styles.modeTextCol}>
            <Text style={styles.modeTitle}>4 Players</Text>
            <Text style={styles.modeDesc}>
              Tabletop four-player rotation with private handoffs
            </Text>
          </View>

          {playerCount === 4 ? (
            <View style={styles.checkedCircle}>
              <Icon name="check" size={14} color={COLORS.white} />
            </View>
          ) : (
            <View style={styles.uncheckedCircle} />
          )}
        </TouchableOpacity>

        {/* Share One Device Info Banner */}
        <View style={styles.infoBanner}>
          <Icon
            name="smartphone"
            size={18}
            color={COLORS.primary}
            style={styles.infoIcon}
          />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoTitle}>Share one device</Text>
            <Text style={styles.infoBody}>
              After every turn, tiles are hidden on the Pass Device screen until
              the next player taps Continue.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Continue CTA */}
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
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
  },
  stepPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: SPACING.sm,
  },
  stepPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 32,
  },
  heroSubtitle: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: SPACING.lg,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.7,
    marginBottom: SPACING.sm,
  },
  levelGrid: {
    gap: 10,
    marginBottom: SPACING.lg,
  },
  levelGridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  levelBox: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBoxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  levelBoxText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  levelBoxTextSelected: {
    color: COLORS.white,
    fontWeight: '800',
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  levelTagPill: {
    backgroundColor: '#EFE4CE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  levelTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6E5A38',
    letterSpacing: 0.4,
  },
  summaryTableName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  customizeLink: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  summaryDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaChip: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  metaChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: SPACING.md,
  },
  modeCardSelected: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1.8,
    borderColor: COLORS.primary,
  },
  modeIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeIconBoxSelected: {
    backgroundColor: COLORS.primary,
  },
  modeIconBoxDefault: {
    backgroundColor: '#EFE4CE',
  },
  modeTextCol: {
    flex: 1,
  },
  modeTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  modeDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  checkedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uncheckedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  infoBanner: {
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    marginTop: 2,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoTextWrap: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 2,
  },
  infoBody: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  footer: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.lg,
    paddingTop: SPACING.sm,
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

export default GameModeScreen;

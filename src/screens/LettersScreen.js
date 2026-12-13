import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../components/common/ScreenHeader';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';
import { getTotalTilesCount } from '../constants/defaultRules';

const LettersScreen = ({ navigation }) => {
  const { rules: activeRules, isLoaded } = useSettings();

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <ScreenHeader title="Letters" onBack={() => navigation.goBack()} />
        <ScrabbleLoader
          fullScreen={false}
          compact
          subtitle="Loading letter values..."
        />
      </SafeAreaView>
    );
  }

  const totalTiles = getTotalTilesCount(activeRules.tiles);
  const letterCount = activeRules.tiles.filter((t) => t.letter !== 'BLANK').length;
  const blankEntry = activeRules.tiles.find((t) => t.letter === 'BLANK');
  const blankQty = blankEntry ? blankEntry.quantity : 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title="Letters"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>
            {activeRules.ruleSetName} · {totalTiles} tiles
          </Text>
          <Text style={styles.summarySub}>
            {letterCount} letters + {blankQty} blanks
          </Text>
        </View>

        {/* 3-Column Letter Grid */}
        <View style={styles.gridContainer}>
          {activeRules.tiles.map((item) => {
            const displayLabel = item.letter === 'BLANK' ? 'Blank' : item.letter;
            return (
              <View key={item.letter} style={styles.letterBox}>
                <Text style={styles.letterTitle}>{displayLabel}</Text>
                <Text style={styles.letterMeta}>
                  {item.points} {item.points === 1 ? 'pt' : 'pts'} · Qty {item.quantity}
                </Text>
              </View>
            );
          })}
        </View>

        <Text style={styles.sourceText}>{activeRules.sourceLabel}</Text>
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
    paddingBottom: SPACING.xxl,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  summarySub: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  letterBox: {
    width: '31.5%',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  letterTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 3,
  },
  letterMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  sourceText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: SPACING.lg,
  },
});

export default LettersScreen;
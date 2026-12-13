import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import ScreenHeader from '../components/common/ScreenHeader';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';

const PREMIUM_BADGES = [
  { label: 'DL', bg: COLORS.dl, textColor: COLORS.textPrimary },
  { label: 'TL', bg: COLORS.tl, textColor: COLORS.textPrimary },
  { label: 'DW', bg: COLORS.dw, textColor: COLORS.textPrimary },
  { label: 'TW', bg: COLORS.tw, textColor: COLORS.white },
];

const HowToPlayScreen = ({ navigation }) => {
  const { rules: activeRules, isLoaded } = useSettings();

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <ScreenHeader
          title="How to Play"
          subtitle="Offline · One device · Pass & Play"
          onBack={() => navigation.goBack()}
        />
        <ScrabbleLoader
          fullScreen={false}
          compact
          subtitle="Loading letter values..."
        />
      </SafeAreaView>
    );
  }

  const getTilePoints = (letter) => {
    const found = activeRules.tiles.find((t) => t.letter === letter);
    return found ? found.points : 0;
  };

  const sampleTiles = ['A', 'K', 'Z'].map((letter) => ({
    letter,
    points: getTilePoints(letter),
  }));

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title="How to Play"
        subtitle="Offline · One device · Pass & Play"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.introText}>
          Choose 2 or 4 players and enter local names. Levels 1–8 run from Easy
          to Hard, separate from player mode. Highest final score wins.
        </Text>

        {/* Card 1: Place words */}
        <View style={styles.ruleCard}>
          <Text style={styles.cardTitle}>Place words</Text>
          <Text style={styles.cardBody}>
            Place tiles in one row or column. The first word covers the center;
            later words connect to existing tiles. Every formed word must be
            valid.
          </Text>
        </View>

        {/* Card 2: Letter values (Tappable -> LettersScreen) */}
        <TouchableOpacity
          style={styles.ruleCard}
          activeOpacity={0.75}
          onPress={() => navigation.navigate('Letters')}
        >
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Letter values</Text>
            <Icon name="chevron-right" size={18} color={COLORS.primary} />
          </View>
          <Text style={styles.cardBody}>
            Common letters score less; rare letters score more.
          </Text>

          <View style={styles.letterSampleRow}>
            <View style={styles.miniTilesGroup}>
              {sampleTiles.map((tile) => (
                <View key={tile.letter} style={styles.sampleTile}>
                  <Text style={styles.sampleTileLetter}>{tile.letter}</Text>
                  <Text style={styles.sampleTilePoints}>{tile.points}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.sampleCaption}>
              Small numbers show points. Blanks score 0. Tap to see more about
              letters
            </Text>
          </View>
        </TouchableOpacity>

        {/* Card 3: Premium squares */}
        <View style={styles.ruleCard}>
          <Text style={styles.cardTitle}>Premium squares</Text>
          <Text style={styles.cardBody}>
            DL / TL multiply a letter by 2 / 3. DW / TW multiply a word by 2 /
            3, only when first covered.
          </Text>
          <View style={styles.premiumRow}>
            {PREMIUM_BADGES.map((badge) => (
              <View
                key={badge.label}
                style={[styles.premiumBox, { backgroundColor: badge.bg }]}
              >
                <Text
                  style={[styles.premiumLabel, { color: badge.textColor }]}
                >
                  {badge.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Card 4: Score a turn */}
        <View style={styles.ruleCard}>
          <Text style={styles.cardTitle}>Score a turn</Text>
          <Text style={styles.cardBody}>
            Add letter values, apply premiums, and total all new words. Use all{' '}
            {activeRules.rackSize} rack tiles for a {activeRules.bingoBonus}
            -point bonus. QUIZ: 22 × DW = 44.
          </Text>
        </View>

        {/* Card 5: Pass or exchange */}
        <View style={styles.ruleCard}>
          <Text style={styles.cardTitle}>Pass or exchange</Text>
          <Text style={styles.cardBody}>
            Pass to skip a turn. Exchange selected tiles for new ones when the
            bag allows; this also ends your turn.
          </Text>
        </View>

        {/* Bottom Privacy Callout */}
        <View style={styles.privacyBanner}>
          <Icon
            name="eye-off"
            size={18}
            color={COLORS.primary}
            style={styles.privacyIcon}
          />
          <View style={styles.privacyTextWrap}>
            <Text style={styles.privacyTitle}>Hide first. Then pass.</Text>
            <Text style={styles.privacyBody}>
              After a move, pass, or exchange, pass the device only once tiles
              are hidden. The next player confirms their name to reveal their
              rack.
            </Text>
          </View>
        </View>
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
    gap: SPACING.md,
  },
  introText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    lineHeight: 21,
    marginBottom: SPACING.xs,
  },
  ruleCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  cardBody: {
    ...TYPOGRAPHY.body,
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  letterSampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  miniTilesGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  sampleTile: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: COLORS.tile,
    borderWidth: 1,
    borderColor: '#DFCFAF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleTileLetter: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sampleTilePoints: {
    position: 'absolute',
    bottom: 3,
    right: 4,
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sampleCaption: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  premiumRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  premiumBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  privacyBanner: {
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    marginTop: SPACING.xs,
  },
  privacyIcon: {
    marginTop: 2,
  },
  privacyTextWrap: {
    flex: 1,
  },
  privacyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 4,
  },
  privacyBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
});

export default HowToPlayScreen;
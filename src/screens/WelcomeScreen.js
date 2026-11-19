import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';

const HERO_TILES = [
  { letter: 'G', rotate: '-6deg', isGolden: false },
  { letter: 'A', rotate: '3deg', isGolden: false },
  { letter: 'M', rotate: '-3deg', isGolden: true },
  { letter: 'E', rotate: '5deg', isGolden: false },
];

const MINI_BOARD = [
  ['TW', '', 'DL', '', 'TW'],
  ['', 'DW', '', 'DW', ''],
  ['W', 'O', 'R', 'D', 'S'],
  ['', 'DW', '', 'DW', ''],
  ['TW', '', 'DL', '', 'TW'],
];

const WelcomeScreen = ({ navigation }) => {
  const getMiniCellBg = (cell) => {
    if (cell.length === 1) return COLORS.tile;
    if (cell === 'TW') return COLORS.tw;
    if (cell === 'DW') return COLORS.dw;
    if (cell === 'DL') return COLORS.dl;
    return '#D5C7AD';
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={styles.topSection}>
        {/* G A M E Tilted Tiles */}
        <View style={styles.tilesRow}>
          {HERO_TILES.map((item, idx) => (
            <View
              key={idx}
              style={[
                styles.heroTile,
                item.isGolden && styles.heroTileGolden,
                { transform: [{ rotate: item.rotate }] },
              ]}
            >
              <Text style={styles.heroTileText}>{item.letter}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.subtitle}>
          One device. Two or four players. Play offline.
        </Text>

        {/* PASS & PLAY Badge */}
        <View style={styles.pillBadge}>
          <Text style={styles.pillText}>PASS & PLAY</Text>
        </View>

        {/* Feature Banner Card */}
        <View style={styles.bannerCard}>
          <View style={styles.miniBoard}>
            {MINI_BOARD.map((row, rIdx) => (
              <View key={rIdx} style={styles.miniRow}>
                {row.map((cell, cIdx) => {
                  const isLetter = cell.length === 1;
                  return (
                    <View
                      key={cIdx}
                      style={[
                        styles.miniCell,
                        { backgroundColor: getMiniCellBg(cell) },
                      ]}
                    >
                      {isLetter && (
                        <Text style={styles.miniLetterText}>{cell}</Text>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.bannerTextWrap}>
            <Text style={styles.bannerHeading}>Every letter{'\n'}counts.</Text>
            <Text style={styles.bannerSub}>THE WORD-GAME COMMUNITY</Text>
          </View>
        </View>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomSection}>
        <TouchableOpacity
          style={styles.primaryBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('MainTabs')}
        >
          <Text style={styles.primaryBtnText}>Play</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('HowToPlay')}
        >
          <Text style={styles.secondaryBtnText}>How to Play</Text>
        </TouchableOpacity>

        <Text style={styles.footerCaption}>
          No account needed. Just your names.
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'space-between',
  },
  topSection: {
    alignItems: 'center',
    marginTop: SPACING.xxxl,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SPACING.xl,
  },
  heroTile: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: COLORS.tile,
    borderWidth: 1.5,
    borderColor: '#DFCFAF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  heroTileGolden: {
    backgroundColor: COLORS.golden,
    borderColor: '#E3B646',
  },
  heroTileText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  title: {
    ...TYPOGRAPHY.display,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  pillBadge: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: SPACING.xl,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.8,
  },
  bannerCard: {
    width: '100%',
    backgroundColor: COLORS.wood,
    borderRadius: 20,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  miniBoard: {
    backgroundColor: '#587862',
    padding: 3,
    borderRadius: 8,
    gap: 2,
  },
  miniRow: {
    flexDirection: 'row',
    gap: 2,
  },
  miniCell: {
    width: 14,
    height: 14,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLetterText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 25,
    marginBottom: 4,
  },
  bannerSub: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.6,
  },
  bottomSection: {
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: COLORS.secondary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  footerCaption: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
});

export default WelcomeScreen;
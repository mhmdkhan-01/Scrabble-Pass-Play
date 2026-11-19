import React, { useState } from 'react';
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
import { COLORS } from '../theme/colors';
import { SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';

const GameModeScreen = ({ navigation }) => {
  const { rules } = useSettings();
  const availableLevels = rules.levels || [1, 2, 3, 4, 5, 6, 7, 8];

  const [selectedLevel, setSelectedLevel] = useState(availableLevels[0]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [playerCount, setPlayerCount] = useState(2);

  const handleContinue = () => {
    navigation.navigate('PlayersSetup', {
      level: selectedLevel,
      playerCount,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScreenHeader
        title="Game Mode"
        subtitle="Choose two or four local players."
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Step Indicator & Level Selector Header */}
        {!isDropdownOpen ? (
          <View style={styles.stepRow}>
            <Text style={styles.stepLabel}>NEW GAME · 1 OF 2</Text>

            <TouchableOpacity
              style={styles.levelPill}
              activeOpacity={0.8}
              onPress={() => setIsDropdownOpen(true)}
            >
              <Text style={styles.levelPillText}>Level {selectedLevel}</Text>
              <Icon name="chevron-down" size={16} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.dropdownWrapper}>
            <TouchableOpacity
              style={styles.dropdownHeader}
              activeOpacity={0.8}
              onPress={() => setIsDropdownOpen(false)}
            >
              <Text style={styles.dropdownHeaderText}>
                Select Level:   Level {selectedLevel}
              </Text>
              <Icon name="chevron-up" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.dropdownList}>
              <ScrollView nestedScrollEnabled style={styles.dropdownScroll}>
                {availableLevels.map((lvl) => {
                  const isSelected = lvl === selectedLevel;
                  return (
                    <TouchableOpacity
                      key={lvl}
                      style={[
                        styles.dropdownItem,
                        isSelected && styles.dropdownItemSelected,
                      ]}
                      onPress={() => {
                        setSelectedLevel(lvl);
                        setIsDropdownOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isSelected && styles.dropdownItemTextSelected,
                        ]}
                      >
                        Level {lvl}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        )}

        {/* 2 Players Card */}
        <TouchableOpacity
          style={[
            styles.modeCard,
            playerCount === 2 && styles.modeCardSelected,
          ]}
          activeOpacity={0.85}
          onPress={() => setPlayerCount(2)}
        >
          <View style={styles.cardTopRow}>
            <View style={styles.avatarsRow}>
              <View
                style={[
                  styles.badgeCircle,
                  { backgroundColor: COLORS.playerAvatars[0].bg },
                ]}
              >
                <Text style={styles.badgeText}>P1</Text>
              </View>
              <View
                style={[
                  styles.badgeCircle,
                  styles.overlapBadge,
                  { backgroundColor: COLORS.playerAvatars[1].bg },
                ]}
              >
                <Text style={styles.badgeText}>P2</Text>
              </View>
            </View>

            {playerCount === 2 ? (
              <View style={styles.checkedCircle}>
                <Icon name="check" size={14} color={COLORS.white} />
              </View>
            ) : (
              <View style={styles.uncheckedCircle} />
            )}
          </View>

          <Text style={styles.modeTitle}>2 Players</Text>
          <Text style={styles.modeDesc}>
            A classic head-to-head. Alternate turns on the same device.
          </Text>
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
          <View style={styles.cardTopRow}>
            <View style={styles.avatarsRow}>
              {['P1', 'P2', 'P3', 'P4'].map((label, idx) => (
                <View
                  key={label}
                  style={[
                    styles.badgeCircle,
                    idx > 0 && styles.overlapBadge,
                    { backgroundColor: COLORS.playerAvatars[idx].bg },
                  ]}
                >
                  <Text style={styles.badgeText}>{label}</Text>
                </View>
              ))}
            </View>

            {playerCount === 4 ? (
              <View style={styles.checkedCircle}>
                <Icon name="check" size={14} color={COLORS.white} />
              </View>
            ) : (
              <View style={styles.uncheckedCircle} />
            )}
          </View>

          <Text style={styles.modeTitle}>4 Players</Text>
          <Text style={styles.modeDesc}>
            A lively table of four. Pass one device in turn order.
          </Text>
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
              Everyone plays here, offline. Enter each player’s name in the
              next steps.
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
    gap: SPACING.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  levelPillText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  dropdownWrapper: {
    gap: 6,
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: SPACING.lg,
    height: 48,
  },
  dropdownHeaderText: {
    fontSize: 14.5,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  dropdownList: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    overflow: 'hidden',
    maxHeight: 150,
  },
  dropdownScroll: {
    maxHeight: 150,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownItemSelected: {
    backgroundColor: COLORS.secondary,
  },
  dropdownItemText: {
    fontSize: 14.5,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  dropdownItemTextSelected: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  modeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
  },
  modeCardSelected: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1.8,
    borderColor: COLORS.primary,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  avatarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlapBadge: {
    marginLeft: -8,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  checkedCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uncheckedCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  modeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  modeDesc: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  infoBanner: {
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    marginTop: 4,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoTextWrap: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 2,
  },
  infoBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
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
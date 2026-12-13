import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  StatusBar,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import { pick, types } from '@react-native-documents/picker';
import RNFS from 'react-native-fs';
import ScrabbleLoader from '../components/common/ScrabbleLoader';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY, SPACING } from '../theme/typography';
import { useSettings } from '../context/SettingsContext';
import {
  importLevelDictionary,
  getDictionaryMetaForLevel,
  isWordValidForLevel,
} from '../database/dictionaryRepository';
import { clearAllMatches } from '../database/gamesRepository';
import {getTotalTilesCount} from '../constants/defaultRules'
const SettingsScreen = ({navigation}) => {
  const { rules, getRulesForLevel, preferences, updatePreferences, isLoaded } =
    useSettings();
  const levels = rules.levels || [1, 2, 3, 4, 5, 6, 7, 8];

  const [selectedLevel, setSelectedLevel] = useState(levels[0]);
  const [dictMeta, setDictMeta] = useState(null);
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);
  const [isImportingDict, setIsImportingDict] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [checkWordText, setCheckWordText] = useState('');
  const [checkResult, setCheckResult] = useState(null); // true | false | null
  const [isCheckingWord, setIsCheckingWord] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadMeta = async () => {
      setIsLoadingMeta(true);
      const meta = await getDictionaryMetaForLevel(selectedLevel);
      if (isMounted) {
        setDictMeta(meta);
        setIsLoadingMeta(false);
      }
    };
    loadMeta();
    return () => {
      isMounted = false;
    };
  }, [selectedLevel]);

  const timeMinutes = preferences.playerTimeMinutes || 0;

  const handleAdjustTime = (delta) => {
    const next = Math.max(0, timeMinutes + delta);
    updatePreferences({ playerTimeMinutes: next });
  };

  const handleCheckWord = async () => {
    const normalized = checkWordText.trim().toUpperCase();
    if (!normalized || isCheckingWord) return;
    setIsCheckingWord(true);
    const valid = await isWordValidForLevel(selectedLevel, normalized);
    setCheckResult(valid);
    setIsCheckingWord(false);
  };

  const handleChooseDictionaryFile = async () => {
    try {
      const [file] = await pick({
        type: [types.plainText],
      });
      if (!file || !file.uri) return;

      setIsImportingDict(true);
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
      setIsImportingDict(false);
      Alert.alert(
        'Dictionary Imported',
        `Loaded ${result.wordCount} words for Level ${selectedLevel}.`
      );
    } catch (err) {
      setIsImportingDict(false);
      if (err?.code !== 'DOCUMENT_PICKER_CANCELED') {
        Alert.alert(
          'Import Error',
          `Could not read file: ${err?.message || 'Unknown error'}`
        );
      }
    }
  };

  const handleConfirmClearGames = async () => {
    await clearAllMatches();
    setShowClearConfirm(false);
    Alert.alert('Cleared', 'All saved games on this device have been deleted.');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {!isLoaded || isLoadingMeta ? (
        <ScrabbleLoader
          fullScreen={false}
          compact
          subtitle="Loading settings..."
        />
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Preferences for this device.</Text>
        </View>

        {/* Admin Game Rules Card */}
        <Text style={styles.sectionTitle}>Game rules</Text>
        <TouchableOpacity
          style={styles.rulesNavCard}
          activeOpacity={0.8}
          onPress={() =>
            navigation.navigate('RulesEditor', { level: selectedLevel })
          }
        >
          <View style={styles.rulesNavLeft}>
            <Text style={styles.rulesNavTitle}>
              Level {selectedLevel} ·{' '}
              {getRulesForLevel(selectedLevel).ruleSetName} ·{' '}
              {getTotalTilesCount(getRulesForLevel(selectedLevel).tiles)}{' '}
              tiles
            </Text>
            <Text style={styles.rulesNavSub}>
              Modify letter points, tile frequencies, rack size & bonuses
            </Text>
          </View>
          <Icon name="chevron-right" size={18} color={COLORS.primary} />
        </TouchableOpacity>

        {/* Sound & Vibration Card */}
        <View style={styles.card}>
          <View style={styles.toggleRow}>
            <Text style={styles.rowLabel}>Sound</Text>
            <Switch
              value={preferences.soundEnabled}
              onValueChange={(val) =>
                updatePreferences({ soundEnabled: val })
              }
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.toggleRow}>
            <Text style={styles.rowLabel}>Vibration</Text>
            <Switch
              value={preferences.vibrationEnabled}
              onValueChange={(val) =>
                updatePreferences({ vibrationEnabled: val })
              }
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>
        </View>

        {/* Player Time Controls */}
        <Text style={styles.sectionTitle}>Player time</Text>
        <View style={styles.timeRow}>
          <TouchableOpacity
            style={[
              styles.timeChip,
              timeMinutes === 0 && styles.timeChipActive,
            ]}
            onPress={() => updatePreferences({ playerTimeMinutes: 0 })}
          >
            <Text
              style={[
                styles.timeChipText,
                timeMinutes === 0 && styles.timeChipTextActive,
              ]}
            >
              No limit
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.timeChip}
            onPress={() => handleAdjustTime(5)}
          >
            <Text style={styles.timeChipText}>+5 Min</Text>
          </TouchableOpacity>

          <View
            style={[
              styles.timeValueChip,
              timeMinutes > 0 && styles.timeChipActive,
            ]}
          >
            <Text
              style={[
                styles.timeChipText,
                timeMinutes > 0 && styles.timeChipTextActive,
              ]}
            >
              {timeMinutes > 0 ? `${timeMinutes} min` : '30 min'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.timeChip}
            onPress={() => handleAdjustTime(-5)}
          >
            <Text style={styles.timeChipText}>-5 Min</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.helperCaption}>
          Optional time allowance for each player.
        </Text>

        {/* Dictionary Card */}
        <Text style={styles.sectionTitle}>Dictionary</Text>
        <View style={styles.dictCard}>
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
                  onPress={() => {
                    setSelectedLevel(lvl);
                    setCheckResult(null);
                  }}
                  style={[
                    styles.levelTab,
                    isActive && styles.levelTabActive,
                  ]}
                >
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

          <View style={styles.uploadHeaderRow}>
            <Text style={styles.uploadLabel}>Upload dictionary</Text>
            <Text style={styles.fileStatusText} numberOfLines={1}>
              {dictMeta
                ? `${dictMeta.file_name} (${dictMeta.word_count})`
                : 'No file selected'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.chooseFileBtn}
            activeOpacity={0.8}
            onPress={handleChooseDictionaryFile}
          >
            <Icon name="upload" size={16} color={COLORS.primary} />
            <Text style={styles.chooseFileText}>Choose file</Text>
          </TouchableOpacity>

          <Text style={styles.dictCaption}>
            Upload a dictionary file (.txt) to customize word validation.
          </Text>

          <View style={styles.divider} />

          <Text style={styles.uploadLabel}>Test a word</Text>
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

        {/* Clear Saved Games */}
        <TouchableOpacity
          style={styles.clearOutlineBtn}
          activeOpacity={0.8}
          onPress={() => setShowClearConfirm(true)}
        >
          <Text style={styles.clearOutlineText}>Clear Saved Games</Text>
        </TouchableOpacity>

        {showClearConfirm && (
          <View style={styles.confirmCard}>
            <Text style={styles.confirmOverline}>CONFIRMATION PREVIEW</Text>
            <Text style={styles.confirmTitle}>Clear saved games?</Text>
            <Text style={styles.confirmDesc}>
              Delete every match on this device. Cannot be undone. Preferences
              stay unchanged.
            </Text>

            <View style={styles.confirmBtnsRow}>
              <TouchableOpacity
                style={styles.cancelMintBtn}
                activeOpacity={0.8}
                onPress={() => setShowClearConfirm(false)}
              >
                <Text style={styles.cancelMintText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.clearDangerBtn}
                activeOpacity={0.85}
                onPress={handleConfirmClearGames}
              >
                <Text style={styles.clearDangerText}>Clear Games</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {isImportingDict && (
        <ScrabbleLoader overlay compact subtitle="Importing dictionary..." />
      )}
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
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  header: {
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
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  rowLabel: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  timeChip: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeValueChip: {
    flex: 1.2,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  timeChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  timeChipTextActive: {
    color: COLORS.white,
  },
  helperCaption: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  dictCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  levelTabsRow: {
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  levelTab: {
    height: 40,
    paddingHorizontal: SPACING.lg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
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
  uploadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  uploadLabel: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  fileStatusText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    maxWidth: '50%',
  },
  chooseFileBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  chooseFileText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  dictCaption: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  wordCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  wordCheckInput: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  checkWordBtn: {
    height: 46,
    paddingHorizontal: SPACING.lg,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkWordBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  wordCheckResult: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  wordCheckResultValid: {
    color: COLORS.primary,
  },
  wordCheckResultInvalid: {
    color: COLORS.danger,
  },
  wordCheckHint: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  clearOutlineBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  clearOutlineText: {
    fontSize: 15.5,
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
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  confirmDesc: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: SPACING.lg,
  },
  confirmBtnsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  cancelMintBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelMintText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  clearDangerBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearDangerText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
  rulesNavCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  rulesNavLeft: {
    flex: 1,
    paddingRight: 10,
  },
  rulesNavTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 3,
  },
  rulesNavSub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
});

export default SettingsScreen;
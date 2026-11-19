import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../theme/colors';
import { SPACING } from '../../theme/typography';

const WordPreviewBar = ({ word, points }) => {
  if (!word) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>WORD PREVIEW</Text>
      <Text style={styles.wordText} numberOfLines={1}>
        {word}
      </Text>
      <View style={styles.pointsPill}>
        <Text style={styles.pointsText}>+{points}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  wordText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.6,
  },
  pointsPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  pointsText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.white,
  },
});

export default WordPreviewBar;
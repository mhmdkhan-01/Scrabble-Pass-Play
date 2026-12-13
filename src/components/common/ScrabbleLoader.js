import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Modal } from 'react-native';
import { COLORS } from '../../theme/colors';
import { SPACING } from '../../theme/typography';

const LOADING_TILES = [
  { letter: 'L', points: 1, slot: 'DL' },
  { letter: 'O', points: 1, slot: null },
  { letter: 'A', points: 1, slot: 'DW' },
  { letter: 'D', points: 2, slot: null },
  { letter: 'I', points: 1, slot: 'TL' },
  { letter: 'N', points: 1, slot: null },
  { letter: 'G', points: 2, slot: 'DL' },
];

const TOP_STRIP = ['TW', null, 'DL', null, 'DW', null, 'TL'];
const BOTTOM_STRIP = ['TL', null, 'DW', null, 'DL', null, 'TW'];

const getSlotBackground = (slot) => {
  switch (slot) {
    case 'TW':
      return COLORS.tw;
    case 'DW':
      return COLORS.dw;
    case 'TL':
      return COLORS.tl;
    case 'DL':
      return COLORS.dl;
    default:
      return COLORS.wood;
  }
};

const ScrabbleLoader = ({
  subtitle,
  fullScreen = true,
  compact = false,
  overlay = false,
  visible = true,
}) => {
  const animValues = useRef(
    LOADING_TILES.map(() => new Animated.Value(0))
  ).current;

  useEffect(() => {
    const loops = [];
    const timers = [];

    animValues.forEach((animVal, idx) => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(animVal, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(animVal, {
            toValue: 0,
            duration: 240,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(560),
        ])
      );
      loops.push(loop);

      const timer = setTimeout(() => {
        loop.start();
      }, idx * 85);
      timers.push(timer);
    });

    return () => {
      timers.forEach((t) => clearTimeout(t));
      loops.forEach((l) => l.stop());
    };
  }, [animValues]);

  const tileSize = compact ? 32 : 38;
  const slotPad = compact ? 2 : 3;

  const renderStrip = (strip) => (
    <View style={[styles.stripRow, compact && styles.rowCompact]}>
      {strip.map((slot, idx) => (
        <View
          key={idx}
          style={[
            styles.stripCell,
            {
              width: tileSize,
              backgroundColor: getSlotBackground(slot),
            },
          ]}
        >
          {slot ? <Text style={styles.stripCellText}>{slot}</Text> : null}
        </View>
      ))}
    </View>
  );

  const containerStyle = overlay
    ? styles.overlayContainer
    : fullScreen
    ? styles.fullScreenContainer
    : styles.inlineContainer;

  const content = (
    <View style={containerStyle}>
      <View style={[styles.boardCard, compact && styles.boardCardCompact]}>
        {!compact && renderStrip(TOP_STRIP)}

        <View style={[styles.tilesRow, compact && styles.rowCompact]}>
          {LOADING_TILES.map((item, idx) => {
            const translateY = animValues[idx].interpolate({
              inputRange: [0, 1],
              outputRange: [0, compact ? -6 : -8],
            });
            const scale = animValues[idx].interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.07],
            });

            return (
              <View
                key={item.letter + idx}
                style={[
                  styles.slotBox,
                  {
                    width: tileSize,
                    height: tileSize,
                    padding: slotPad,
                    backgroundColor: getSlotBackground(item.slot),
                  },
                ]}
              >
                <Animated.View
                  style={[
                    styles.tileFace,
                    {
                      transform: [{ translateY }, { scale }],
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tileLetter,
                      compact && styles.tileLetterCompact,
                    ]}
                  >
                    {item.letter}
                  </Text>
                  <Text
                    style={[
                      styles.tilePoints,
                      compact && styles.tilePointsCompact,
                    ]}
                  >
                    {item.points}
                  </Text>
                </Animated.View>
              </View>
            );
          })}
        </View>

        {!compact && renderStrip(BOTTOM_STRIP)}
      </View>

      {subtitle ? (
        <Text
          style={[
            styles.subtitle,
            compact && styles.subtitleCompact,
            overlay && styles.subtitleOverlay,
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );

  if (overlay) {
    return (
      <Modal
        transparent
        statusBarTranslucent
        animationType="fade"
        visible={visible}
      >
        {content}
      </Modal>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  inlineContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
  },
  overlayContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  boardCard: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 8,
    gap: 4,
    shadowColor: '#1E2923',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  boardCardCompact: {
    padding: 6,
    borderRadius: 14,
  },
  stripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowCompact: {
    gap: 3,
  },
  stripCell: {
    height: 12,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.85,
  },
  stripCellText: {
    fontSize: 6.5,
    fontWeight: '800',
    color: '#1E2923',
  },
  tilesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  slotBox: {
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileFace: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.tile,
    borderWidth: 1,
    borderColor: '#DFCFAF',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLetter: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E2923',
    marginTop: -2,
  },
  tileLetterCompact: {
    fontSize: 13.5,
  },
  tilePoints: {
    position: 'absolute',
    bottom: 1.5,
    right: 3,
    fontSize: 8,
    fontWeight: '700',
    color: '#1E2923',
  },
  tilePointsCompact: {
    fontSize: 7,
    bottom: 1,
    right: 2,
  },
  subtitle: {
    marginTop: SPACING.md,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
  },
  subtitleCompact: {
    marginTop: SPACING.sm,
    fontSize: 12.5,
  },
  subtitleOverlay: {
    color: COLORS.white,
  },
});

export default ScrabbleLoader;

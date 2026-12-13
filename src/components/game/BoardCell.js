import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../../theme/colors';

const getMultiplierStyle = (mult) => {
  switch (mult) {
    case 'TW':
      return { bg: COLORS.tw, textColor: COLORS.white };
    case 'DW':
      return { bg: COLORS.dw, textColor: COLORS.textPrimary };
    case 'TL':
      return { bg: COLORS.tl, textColor: COLORS.textPrimary };
    case 'DL':
      return { bg: COLORS.dl, textColor: COLORS.textPrimary };
    default:
      return { bg: COLORS.wood, textColor: COLORS.textPrimary };
  }
};

const BoardCell = React.memo(
  ({
    row,
    col,
    letter,
    points,
    isPending,
    isBlank,
    multiplier,
    cellSize,
    onPressCell,
  }) => {
    if (letter) {
      return (
        <TouchableOpacity
          activeOpacity={isPending ? 0.7 : 1}
          onPress={() => onPressCell(row, col, isPending)}
          style={[
            styles.placedTileCell,
            {
              width: cellSize,
              height: cellSize,
            },
            isPending && styles.pendingTileCell,
          ]}
        >
          <Text
            style={[
              styles.tileLetter,
              isBlank && styles.blankLetter,
              { fontSize: Math.max(10, cellSize * 0.56) },
            ]}
          >
            {letter}
          </Text>
          <Text
            style={[
              styles.tilePoints,
              { fontSize: Math.max(6, cellSize * 0.28) },
            ]}
          >
            {points}
          </Text>
        </TouchableOpacity>
      );
    }

    const { bg, textColor } = getMultiplierStyle(multiplier);

    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => onPressCell(row, col, false)}
        style={[
          styles.emptyCell,
          {
            width: cellSize,
            height: cellSize,
            backgroundColor: bg,
          },
        ]}
      >
        {multiplier ? (
          <Text
            style={[
              styles.multText,
              {
                color: textColor,
                fontSize: Math.max(6.5, cellSize * 0.34),
              },
            ]}
          >
            {multiplier}
          </Text>
        ) : null}
      </TouchableOpacity>
    );
  }
);

const styles = StyleSheet.create({
  emptyCell: {
    borderRadius: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  multText: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  placedTileCell: {
    backgroundColor: COLORS.tile,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.8,
    borderColor: '#D6C4A3',
    elevation: 1,
    shadowColor: '#1E2923',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 1,
  },
  pendingTileCell: {
    borderWidth: 1.6,
    borderColor: COLORS.primary,
    backgroundColor: '#FFF7E6',
  },
  tileLetter: {
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: undefined,
  },
  blankLetter: {
    color: COLORS.primary,
  },
  tilePoints: {
    position: 'absolute',
    bottom: 1,
    right: 2,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
});

export default BoardCell;

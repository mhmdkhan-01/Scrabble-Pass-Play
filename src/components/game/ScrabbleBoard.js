import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { BOARD_SIZE, BOARD_MULTIPLIERS } from '../../constants/boardLayout';
import { COLORS } from '../../theme/colors';
import { SPACING } from '../../theme/typography';

const ScrabbleBoard = ({ board, pendingPlacements, onCellPress }) => {
  const { width } = useWindowDimensions();
  const outerHorizontalPadding = SPACING.lg * 2;
  const boardFramePadding = 5;
  const cellGap = 1.5;

  const boardContainerWidth = width - outerHorizontalPadding;
  const innerGridWidth = boardContainerWidth - boardFramePadding * 2;
  const cellSize =
    (innerGridWidth - cellGap * (BOARD_SIZE - 1)) / BOARD_SIZE;

  const getPendingTile = (row, col) => {
    const found = pendingPlacements.find(
      (p) => p.row === row && p.col === col
    );
    return found ? found.tile : null;
  };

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

  return (
    <View
      style={[
        styles.boardFrame,
        {
          width: boardContainerWidth,
          padding: boardFramePadding,
        },
      ]}
    >
      <View style={[styles.grid, { gap: cellGap }]}>
        {Array.from({ length: BOARD_SIZE }).map((_, rowIdx) => (
          <View key={rowIdx} style={[styles.row, { gap: cellGap }]}>
            {Array.from({ length: BOARD_SIZE }).map((__, colIdx) => {
              const lockedTile = board[rowIdx][colIdx];
              const pendingTile = getPendingTile(rowIdx, colIdx);
              const activeTile = pendingTile || lockedTile;
              const isPending = Boolean(pendingTile);

              if (activeTile) {
                return (
                  <TouchableOpacity
                    key={colIdx}
                    activeOpacity={isPending ? 0.7 : 1}
                    onPress={() => onCellPress(rowIdx, colIdx, isPending)}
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
                        { fontSize: Math.max(10, cellSize * 0.56) },
                      ]}
                    >
                      {activeTile.letter}
                    </Text>
                    <Text
                      style={[
                        styles.tilePoints,
                        { fontSize: Math.max(6, cellSize * 0.28) },
                      ]}
                    >
                      {activeTile.points}
                    </Text>
                  </TouchableOpacity>
                );
              }

              const mult = BOARD_MULTIPLIERS[rowIdx][colIdx];
              const { bg, textColor } = getMultiplierStyle(mult);

              return (
                <TouchableOpacity
                  key={colIdx}
                  activeOpacity={0.75}
                  onPress={() => onCellPress(rowIdx, colIdx, false)}
                  style={[
                    styles.emptyCell,
                    {
                      width: cellSize,
                      height: cellSize,
                      backgroundColor: bg,
                    },
                  ]}
                >
                  {mult ? (
                    <Text
                      style={[
                        styles.multText,
                        {
                          color: textColor,
                          fontSize: Math.max(6.5, cellSize * 0.34),
                        },
                      ]}
                    >
                      {mult}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  boardFrame: {
    alignSelf: 'center',
    backgroundColor: '#C5AC86',
    borderRadius: 12,
  },
  grid: {
    flexDirection: 'column',
  },
  row: {
    flexDirection: 'row',
  },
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
  tilePoints: {
    position: 'absolute',
    bottom: 1,
    right: 2,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
});

export default ScrabbleBoard;
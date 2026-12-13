import React, { useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { BOARD_SIZE, BOARD_MULTIPLIERS } from '../../constants/boardLayout';
import { SPACING } from '../../theme/typography';
import BoardCell from './BoardCell';

const ScrabbleBoard = ({ board, pendingPlacements, onCellPress }) => {
  const { width } = useWindowDimensions();
  const outerHorizontalPadding = SPACING.lg * 2;
  const boardFramePadding = 5;
  const cellGap = 1.5;

  const boardContainerWidth = width - outerHorizontalPadding;
  const innerGridWidth = boardContainerWidth - boardFramePadding * 2;
  const cellSize =
    (innerGridWidth - cellGap * (BOARD_SIZE - 1)) / BOARD_SIZE;

  const pendingMap = useMemo(() => {
    const map = {};
    (pendingPlacements || []).forEach((p) => {
      map[`${p.row}-${p.col}`] = p.tile;
    });
    return map;
  }, [pendingPlacements]);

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
              const pendingTile = pendingMap[`${rowIdx}-${colIdx}`];
              const activeTile = pendingTile || lockedTile;
              const isPending = Boolean(pendingTile);

              return (
                <BoardCell
                  key={colIdx}
                  row={rowIdx}
                  col={colIdx}
                  letter={activeTile ? activeTile.letter : ''}
                  points={activeTile ? activeTile.points : 0}
                  isPending={isPending}
                  isBlank={Boolean(activeTile?.isBlank)}
                  multiplier={BOARD_MULTIPLIERS[rowIdx][colIdx]}
                  cellSize={cellSize}
                  onPressCell={onCellPress}
                />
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
});

export default ScrabbleBoard;

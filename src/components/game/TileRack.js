import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../../theme/colors';
import { SPACING } from '../../theme/typography';

const TileRack = ({
  rack,
  placedTileIds,
  selectedTileId,
  rackSize = 7,
  onSelectTile,
}) => {
  const slots = Array.from({ length: rackSize }, (_, idx) => rack[idx] || null);

  return (
    <View style={styles.rackBar}>
      {slots.map((tile, idx) => {
        const isPlacedOnBoard = tile && placedTileIds.includes(tile.id);

        if (!tile || isPlacedOnBoard) {
          return <View key={`empty_${idx}`} style={styles.emptySlot} />;
        }

        const isSelected = tile.id === selectedTileId;

        return (
          <TouchableOpacity
            key={tile.id}
            activeOpacity={0.8}
            onPress={() => onSelectTile(tile)}
            style={[styles.tileCard, isSelected && styles.tileCardSelected]}
          >
            <Text style={styles.tileLetter}>
              {tile.isBlank && !tile.letter ? '★' : tile.letter}
            </Text>
            <Text style={styles.tilePoints}>{tile.points}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  rackBar: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    backgroundColor: '#C4AD89',
    borderRadius: 14,
    padding: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  emptySlot: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 9,
    backgroundColor: '#D6C2A3',
  },
  tileCard: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 9,
    backgroundColor: COLORS.tile,
    borderWidth: 1,
    borderColor: '#DFCFAF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  tileCardSelected: {
    borderWidth: 2.2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.golden,
    transform: [{ translateY: -3 }],
  },
  tileLetter: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  tilePoints: {
    position: 'absolute',
    bottom: 3,
    right: 5,
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
});

export default TileRack;

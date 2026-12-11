import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '../../theme/colors';
import { SPACING } from '../../theme/typography';

const ScoreHeader = ({
  level,
  bagCount,
  players,
  currentTurnIndex,
  totalTurns,
  onBackPress,
  onSettingsPress,
}) => {
  return (
    <View style={styles.wrapper}>
      {/* Top Bar */}
      <View style={styles.topRow}>
        <View style={styles.leftGroup}>
          <TouchableOpacity
            style={styles.iconCircleBtn}
            onPress={onBackPress}
            activeOpacity={0.75}
          >
            <Icon name="arrow-left" size={18} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <Text style={styles.gameTitle}>Game</Text>

          <View style={styles.modePill}>
            <Text style={styles.modePillText}>Pass & Play</Text>
          </View>

          <Text style={styles.levelLabel}>Level {level}</Text>
        </View>

        <View style={styles.rightGroup}>
          <View style={styles.bagIndicator}>
            <Icon name="shopping-bag" size={18} color={COLORS.textPrimary} />
            <Text style={styles.bagCountText}>{bagCount}</Text>
          </View>

          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={onSettingsPress}
            activeOpacity={0.75}
          >
            <Icon name="settings" size={19} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Player Score Cards */}
      <View style={styles.playersRow}>
        {players.map((player, idx) => {
          const isCurrent = idx === currentTurnIndex;
          const avatarStyle =
            COLORS.playerAvatars[idx % COLORS.playerAvatars.length];
          const initial = player.name
            ? player.name.trim()[0].toUpperCase()
            : `P${idx + 1}`;
          const isCompact = players.length > 2;

          return (
            <View
              key={player.id}
              style={[
                styles.playerCard,
                isCompact && styles.playerCardQuad,
                isCurrent && styles.playerCardActive,
                player.hasResigned && styles.playerCardResigned,
              ]}
            >
              <View style={styles.playerInfoLeft}>
                <View
                  style={[
                    styles.avatar,
                    isCompact && styles.avatarSmall,
                    { backgroundColor: avatarStyle.bg },
                  ]}
                >
                  <Text
                    style={[
                      styles.avatarText,
                      isCompact && styles.avatarTextSmall,
                    ]}
                  >
                    {initial}
                  </Text>
                </View>

                <View style={styles.nameWrap}>
                  <Text
                    style={[
                      styles.playerName,
                      isCompact && styles.playerNameSmall,
                    ]}
                    numberOfLines={1}
                  >
                    {player.name}
                  </Text>
                  <Text
                    style={[
                      styles.turnStatus,
                      isCurrent && styles.turnStatusActive,
                      player.hasResigned && styles.turnStatusResigned,
                    ]}
                    numberOfLines={1}
                  >
                    {player.hasResigned
                      ? 'RESIGNED'
                      : isCurrent
                      ? 'Your turn'
                      : totalTurns > 0
                      ? 'PLAYED PLAYER'
                      : 'WAITING'}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.scoreValue,
                  isCompact && styles.scoreValueSmall,
                ]}
              >
                {player.score}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modePill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
  },
  modePillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.white,
  },
  levelLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bagIndicator: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bagCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  playerCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerCardQuad: {
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  playerCardActive: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  playerCardResigned: {
    opacity: 0.55,
  },
  playerInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  avatarTextSmall: {
    fontSize: 11,
  },
  nameWrap: {
    flex: 1,
  },
  playerName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  playerNameSmall: {
    fontSize: 12.5,
  },
  turnStatus: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 1,
  },
  turnStatusActive: {
    color: COLORS.textSecondary,
  },
  turnStatusResigned: {
    color: COLORS.danger,
  },
  scoreValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginLeft: 6,
  },
  scoreValueSmall: {
    fontSize: 16,
  },
});

export default ScoreHeader;
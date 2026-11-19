import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '../../theme/colors';
import { SPACING } from '../../theme/typography';

const PauseGameModal = ({ visible, onConfirmPause, onCancel }) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <View style={styles.dialogCard}>
          <View style={styles.iconCircle}>
            <Icon name="pause" size={24} color={COLORS.coral} />
          </View>

          <Text style={styles.title}>Pause Game?</Text>
          <Text style={styles.subtitle}>
            Are you sure you want to pause the game?
          </Text>

          <TouchableOpacity
            style={styles.coralBtn}
            activeOpacity={0.85}
            onPress={onConfirmPause}
          >
            <Icon name="pause" size={16} color={COLORS.white} />
            <Text style={styles.coralBtnText}>Pause Game</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mintBtn}
            activeOpacity={0.85}
            onPress={onCancel}
          >
            <Text style={styles.mintBtnText}>Continue Playing</Text>
          </TouchableOpacity>

          <View style={styles.infoNote}>
            <Icon
              name="info"
              size={16}
              color={COLORS.primary}
              style={styles.infoIcon}
            />
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoTitle}>Pause Game</Text>
              <Text style={styles.infoDesc}>
                Game will be paused and can be resumed from the Home Screen
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  dialogCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FDE8E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  coralBtn: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.coral,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: SPACING.sm,
  },
  coralBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
  mintBtn: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  mintBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  infoNote: {
    width: '100%',
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoTextWrap: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 2,
  },
  infoDesc: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
});

export default PauseGameModal;
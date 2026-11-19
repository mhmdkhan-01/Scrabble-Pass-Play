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

const PassTurnModal = ({ visible, onConfirmPass, onCancel }) => {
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
            <Icon name="skip-forward" size={24} color={COLORS.coral} />
          </View>

          <Text style={styles.title}>Pass Turn?</Text>
          <Text style={styles.subtitle}>
            Are you sure you want to pass your turn?
          </Text>
          <Text style={styles.caption}>
            Passing hides your tiles before the next player takes the device.
          </Text>

          <TouchableOpacity
            style={styles.coralBtn}
            activeOpacity={0.85}
            onPress={onConfirmPass}
          >
            <Icon name="skip-forward" size={16} color={COLORS.white} />
            <Text style={styles.coralBtnText}>Pass Turn</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mintBtn}
            activeOpacity={0.85}
            onPress={onCancel}
          >
            <Text style={styles.mintBtnText}>Continue Playing</Text>
          </TouchableOpacity>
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
    marginBottom: 4,
  },
  caption: {
    fontSize: 12,
    color: COLORS.textMuted,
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
  },
  mintBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

export default PassTurnModal;
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/theme/colors';
import { BookingStatus } from '@/types/database';

const STATUS_STYLE: Record<
  BookingStatus,
  { label: string; bg: string; fg: string }
> = {
  pending: {
    label: 'Pending',
    bg: Colors.warningSoft,
    fg: Colors.warning,
  },
  negotiating: {
    label: 'Negotiating',
    bg: Colors.infoSoft,
    fg: Colors.info,
  },
  confirmed: {
    label: 'Confirmed',
    bg: Colors.successSoft,
    fg: Colors.success,
  },
  declined: {
    label: 'Declined',
    bg: Colors.dangerSoft,
    fg: Colors.danger,
  },
  cancelled: {
    label: 'Cancelled',
    bg: Colors.surfaceElevated,
    fg: Colors.textMuted,
  },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const cfg = STATUS_STYLE[status] ?? STATUS_STYLE.pending;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.fg }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

const ROUTE_TITLES = {
  dashboard: 'NanoAnalyzer',
  predict: 'New Analysis',
  analytics: 'Visualization',
  history: 'Analysis History',
  labhub: 'Lab & Data Hub',
  results: 'Simulation Results',
  datasets: 'Dataset Manager',
  experiments: 'Experiments',
  reports: 'PDF Reports',
  chatbot: 'AI Assistant',
  notifications: 'Notifications',
  profile: 'Researcher Profile',
  settings: 'Settings',
  contact: 'Support & Contact',
  admin: 'Admin Panel',
};

// Native Mobile AppBar (supports Drawer menu on Tab roots & Back arrow on Stack screens)
export default function Header({
  routeName = 'dashboard',
  showBack = false,
  onOpenMenu,
  onGoBack,
  onNavigate,
  unreadCount = 0,
  backendConnected = false,
}) {
  const title = ROUTE_TITLES[routeName] || 'NanoAnalyzer';

  return (
    <View style={styles.navbar}>
      <View style={styles.leftRow}>
        {showBack ? (
          <TouchableOpacity
            testID="back-btn"
            accessibilityLabel="Go back"
            accessibilityRole="button"
            style={styles.glassBtn}
            onPress={onGoBack}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.cyan} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            testID="menu-toggle-btn"
            accessibilityLabel="Open navigation menu"
            accessibilityRole="button"
            style={styles.glassBtn}
            onPress={onOpenMenu}
            activeOpacity={0.7}
          >
            <Ionicons name="menu" size={20} color="#ffffff" />
          </TouchableOpacity>
        )}

        <View style={styles.titleBlock}>
          <Text style={styles.screenTitle} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: backendConnected ? COLORS.success : COLORS.primary },
              ]}
            />
            <Text style={styles.statusLabel}>
              {backendConnected ? 'PHP Backend Synced' : 'Cloud Engine Ready'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.rightRow}>
        <TouchableOpacity
          style={styles.glassBtn}
          onPress={() => onNavigate && onNavigate('notifications')}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={18} color="#ffffff" />
          {unreadCount > 0 && <View style={styles.alertDot} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.avatarBtn}
          onPress={() => onNavigate && onNavigate('profile')}
          activeOpacity={0.75}
        >
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={15} color="#ffffff" />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navbar: {
    height: 60,
    backgroundColor: COLORS.sidebarBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftRow: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  glassBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1 },
  screenTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusLabel: { fontSize: 10, fontWeight: '600', color: COLORS.textSecondary },
  rightRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  alertDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.danger,
    borderWidth: 1.5,
    borderColor: COLORS.sidebarBg,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

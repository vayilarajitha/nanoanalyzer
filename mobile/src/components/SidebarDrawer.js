import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { BrandLogo } from './WebUI';

// Exact replica of includes/sidebar.php powered by React Navigation Drawer
export const BASE_SECTIONS = [
  {
    heading: 'CORE ENGINE',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: 'grid', lib: 'ion' },
      { key: 'predict', label: 'New Analysis', icon: 'hardware-chip', lib: 'ion' },
      { key: 'analytics', label: 'Visualization', icon: 'bar-chart', lib: 'ion' },
      { key: 'results', label: 'Results', icon: 'document-text', lib: 'ion' },
      { key: 'history', label: 'Analysis History', icon: 'time-outline', lib: 'ion' },
    ],
  },
  {
    heading: 'LAB & DATA HUB',
    items: [
      { key: 'datasets', label: 'Dataset Manager', icon: 'server', lib: 'ion' },
      { key: 'experiments', label: 'Experiments', icon: 'flask', lib: 'ion' },
      { key: 'reports', label: 'Reports', icon: 'print', lib: 'ion' },
      { key: 'chatbot', label: 'AI Assistant', icon: 'robot-outline', lib: 'mci' },
    ],
  },
  {
    heading: 'ACCOUNT & SYSTEM',
    items: [
      { key: 'notifications', label: 'Notifications', icon: 'notifications', lib: 'ion' },
      { key: 'profile', label: 'Profile', icon: 'person-circle-outline', lib: 'ion' },
      { key: 'settings', label: 'Settings', icon: 'settings', lib: 'ion' },
      { key: 'contact', label: 'Contact', icon: 'mail', lib: 'ion' },
    ],
  },
];

const TAB_ROUTES = new Set(['dashboard', 'predict', 'analytics', 'history', 'labhub']);

function getDeepestRouteName(state) {
  if (!state || !state.routes) return 'dashboard';
  const active = state.routes[state.index ?? 0];
  if (active?.state) return getDeepestRouteName(active.state);
  return active?.name || 'dashboard';
}

export default function SidebarDrawer({ navigation, state, onLogout, userRole }) {
  const activeRoute = getDeepestRouteName(state);
  const sections = [...BASE_SECTIONS];
  if (userRole === 'admin') {
    sections.push({
      heading: 'ADMINISTRATION',
      items: [{ key: 'admin', label: 'Admin Panel', icon: 'shield-checkmark', lib: 'ion' }],
    });
  }

  const handleSelect = (key) => {
    if (TAB_ROUTES.has(key)) {
      navigation?.navigate('MainStack', { screen: 'MainTabs', params: { screen: key } });
    } else {
      navigation?.navigate('MainStack', { screen: key });
    }
    navigation?.closeDrawer();
  };

  return (
    <View style={styles.drawer}>
      <View style={styles.brandHeader}>
        <BrandLogo spaced={false} size={24} fontSize={20} />
        <TouchableOpacity onPress={() => navigation?.closeDrawer()} style={{ padding: 4 }}>
          <Ionicons name="close" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      <DrawerContentScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {sections.map((section) => (
          <View key={section.heading}>
            <Text style={styles.navHeading}>{section.heading}</Text>
            {section.items.map((item) => {
              const isActive = activeRoute === item.key;
              const iconEl =
                item.lib === 'mci' ? (
                  <MaterialCommunityIcons name={item.icon} size={18} color={COLORS.cyan} style={styles.navIcon} />
                ) : (
                  <Ionicons name={item.icon} size={18} color={COLORS.cyan} style={styles.navIcon} />
                );

              if (isActive) {
                return (
                  <TouchableOpacity
                    key={item.key}
                    onPress={() => handleSelect(item.key)}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['rgba(99, 102, 241, 0.25)', 'rgba(6, 182, 212, 0.15)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.navLink, styles.navLinkActive]}
                    >
                      {iconEl}
                      <Text style={[styles.navLabel, styles.navLabelActive]}>{item.label}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={item.key}
                  style={styles.navLink}
                  onPress={() => handleSelect(item.key)}
                  activeOpacity={0.75}
                >
                  {iconEl}
                  <Text style={styles.navLabel}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        <TouchableOpacity
          style={styles.logoutLink}
          onPress={() => {
            navigation?.closeDrawer();
            onLogout && onLogout();
          }}
          activeOpacity={0.75}
        >
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} style={styles.navIcon} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </DrawerContentScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: {
    flex: 1,
    backgroundColor: COLORS.sidebarBg,
    borderRightWidth: 1,
    borderRightColor: COLORS.surfaceBorder,
  },
  brandHeader: {
    paddingHorizontal: 18,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 32 },
  navHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: COLORS.labelBlue,
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 6,
    textTransform: 'uppercase',
  },
  navLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 3,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  navLinkActive: {
    borderLeftColor: COLORS.cyan,
  },
  navIcon: { width: 22, textAlign: 'center' },
  navLabel: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary },
  navLabelActive: { color: '#ffffff', fontWeight: '600' },
  logoutLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 14,
  },
  logoutText: { fontSize: 14, fontWeight: '500', color: COLORS.danger },
});

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  getCurrentUser,
  getDatasets,
  getExperiments,
  getNotifications,
  getSimulationHistory,
  syncAllFromPhpBackend,
  subscribeToStore,
} from '../services/storage';
import { TechBadge } from '../components/WebUI';

export default function LabHubScreen({ onNavigate, onLogout }) {
  const [user, setUser] = useState(getCurrentUser());
  const [datasetCount, setDatasetCount] = useState(getDatasets().length);
  const [expCount, setExpCount] = useState(getExperiments().length);
  const [simCount, setSimCount] = useState(getSimulationHistory().length);
  const [unreadCount, setUnreadCount] = useState(getNotifications().filter((n) => !n.is_read).length);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setUser(getCurrentUser());
      setDatasetCount(getDatasets().length);
      setExpCount(getExperiments().length);
      setSimCount(getSimulationHistory().length);
      setUnreadCount(getNotifications().filter((n) => !n.is_read).length);
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncAllFromPhpBackend();
    setRefreshing(false);
  };

  const renderRow = ({ key, title, subtitle, icon, lib, color, badgeText }) => (
    <TouchableOpacity
      key={key}
      style={styles.menuRow}
      onPress={() => onNavigate && onNavigate(key)}
      activeOpacity={0.75}
    >
      <View style={[styles.iconBox, { backgroundColor: `${color}22` }]}>
        {lib === 'mci' ? (
          <MaterialCommunityIcons name={icon} size={20} color={color} />
        ) : (
          <Ionicons name={icon} size={20} color={color} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSub} numberOfLines={1}>{subtitle}</Text>
      </View>
      {badgeText ? (
        <View style={styles.countPill}>
          <Text style={styles.countText}>{badgeText}</Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
    </TouchableOpacity>
  );

  const labItems = [
    {
      key: 'datasets',
      title: 'Dataset Manager',
      subtitle: 'Curated experimental datasets & CSV export',
      icon: 'server',
      color: COLORS.cyan,
      badgeText: `${datasetCount}`,
    },
    {
      key: 'experiments',
      title: 'Experiments',
      subtitle: 'In-vitro & in-vivo protocol tracker',
      icon: 'flask',
      color: COLORS.warning,
      badgeText: `${expCount}`,
    },
    {
      key: 'reports',
      title: 'Reports',
      subtitle: 'Clinical & publication-ready PDF exports',
      icon: 'print',
      color: COLORS.success,
      badgeText: `${simCount}`,
    },
    {
      key: 'chatbot',
      title: 'AI Assistant',
      subtitle: 'Full-screen NanoBot research advisor',
      icon: 'robot-outline',
      lib: 'mci',
      color: COLORS.primary,
    },
  ];

  const accountItems = [
    {
      key: 'results',
      title: 'Latest Results',
      subtitle: 'Inspect most recent simulation metrics',
      icon: 'document-text',
      color: COLORS.cyan,
    },
    {
      key: 'notifications',
      title: 'Notifications',
      subtitle: 'System alerts & simulation updates',
      icon: 'notifications',
      color: COLORS.warning,
      badgeText: unreadCount > 0 ? `${unreadCount} new` : undefined,
    },
    {
      key: 'profile',
      title: 'Researcher Profile',
      subtitle: user?.institution || 'Institution & bio details',
      icon: 'person-circle-outline',
      color: COLORS.primary,
    },
    {
      key: 'settings',
      title: 'Settings',
      subtitle: 'PHP backend endpoint & engine config',
      icon: 'settings',
      color: COLORS.textSecondary,
    },
    {
      key: 'contact',
      title: 'Contact Support',
      subtitle: 'Submit inquiry to engineering team',
      icon: 'mail',
      color: COLORS.success,
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
      }
    >
      {/* Profile Summary Card */}
      <TouchableOpacity
        style={styles.profileCard}
        onPress={() => onNavigate && onNavigate('profile')}
        activeOpacity={0.85}
      >
        <LinearGradient colors={['#06b6d4', '#6366f1']} style={styles.avatar}>
          <Ionicons name="person" size={26} color="#ffffff" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={styles.userName}>{user?.full_name || 'Dr. Researcher'}</Text>
          <Text style={styles.userInst} numberOfLines={1}>
            {user?.institution || 'Biomedical Nanotechnology Lab'}
          </Text>
        </View>
        <TechBadge label={(user?.role || 'researcher').toUpperCase()} variant="primary" />
      </TouchableOpacity>

      <Text style={styles.sectionLabel}>LAB & DATA HUB</Text>
      <View style={styles.groupCard}>{labItems.map(renderRow)}</View>

      <Text style={styles.sectionLabel}>ACCOUNT & SYSTEM</Text>
      <View style={styles.groupCard}>{accountItems.map(renderRow)}</View>

      {user?.role === 'admin' && (
        <>
          <Text style={styles.sectionLabel}>ADMINISTRATION</Text>
          <View style={styles.groupCard}>
            {renderRow({
              key: 'admin',
              title: 'Admin Panel',
              subtitle: 'User roles & AI chatbot audit logs',
              icon: 'shield-checkmark',
              color: COLORS.primary,
            })}
          </View>
        </>
      )}

      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout} activeOpacity={0.8}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, paddingBottom: 110 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 18,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: { fontSize: 16, fontWeight: '700', color: '#ffffff' },
  userInst: { fontSize: 12, color: COLORS.cyan, marginTop: 2 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: COLORS.labelBlue,
    marginBottom: 8,
    marginLeft: 4,
    textTransform: 'uppercase',
  },
  groupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 18,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 14, fontWeight: '600', color: '#ffffff' },
  rowSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  countPill: {
    backgroundColor: 'rgba(6, 182, 212, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.35)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countText: { color: '#67e8f9', fontSize: 11, fontWeight: '700' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
  },
  logoutText: { color: COLORS.danger, fontSize: 14, fontWeight: '700' },
});

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  getAllUsers,
  getChatbotLogs,
  getAdminSummaryStats,
  getCurrentUser,
  toggleUserRole,
  deleteUserById,
  syncAllFromPhpBackend,
  subscribeToStore,
} from '../services/storage';

export default function AdminScreen() {
  const [users, setUsers] = useState(getAllUsers());
  const [logs, setLogs] = useState(getChatbotLogs());
  const [adminStats, setAdminStats] = useState(getAdminSummaryStats());
  const [refreshing, setRefreshing] = useState(false);
  const me = getCurrentUser();

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setUsers(getAllUsers());
      setLogs(getChatbotLogs());
      setAdminStats(getAdminSummaryStats());
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncAllFromPhpBackend();
    setRefreshing(false);
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={users}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
      }
      ListHeaderComponent={
        <View>
          <Text style={styles.heading}>NanoAnalyzer System Administration</Text>
          <Text style={styles.subheading}>User management, role controls, and chatbot audit logs.</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={[styles.statNum, { color: '#ffffff' }]}>{adminStats.userCount}</Text>
              <Text style={styles.statLbl}>Researchers</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNum, { color: COLORS.cyan }]}>{adminStats.chatLogCount}</Text>
              <Text style={styles.statLbl}>Chat Logs</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNum, { color: COLORS.success }]}>{adminStats.totalSimulations}</Text>
              <Text style={styles.statLbl}>Simulations</Text>
            </View>
          </View>

          <View style={styles.panelTop}>
            <Text style={styles.panelTitle}>Registered User Management</Text>
          </View>
        </View>
      }
      ListFooterComponent={<View style={styles.panelBottom} />}
      renderItem={({ item: u, index: idx }) => (
        <View style={styles.panelRowWrap}>
          <View style={[styles.userRow, idx === users.length - 1 && { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{u.full_name}</Text>
              <Text style={styles.userEmail}>{u.email}</Text>
            </View>
            <TouchableOpacity style={styles.roleBtn} onPress={() => toggleUserRole(u.id)}>
              <Text style={styles.roleBtnText}>{u.role}</Text>
            </TouchableOpacity>
            {me?.id !== u.id && (
              <TouchableOpacity style={styles.delBtn} onPress={() => deleteUserById(u.id)}>
                <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, paddingBottom: 110 },
  heading: { fontSize: 21, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  subheading: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 14 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    alignItems: 'center',
  },
  statNum: { fontSize: 22, fontWeight: '800' },
  statLbl: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  panelTop: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  panelRowWrap: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  panelBottom: {
    backgroundColor: COLORS.surface,
    height: 8,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  panelTitle: { fontSize: 15, fontWeight: '700', color: '#ffffff', marginBottom: 10 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  userName: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  userEmail: { color: COLORS.textSecondary, fontSize: 11 },
  roleBtn: {
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  roleBtnText: { color: '#a5b4fc', fontSize: 11, fontWeight: '700' },
  delBtn: {
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
    padding: 6,
    borderRadius: 6,
  },
});

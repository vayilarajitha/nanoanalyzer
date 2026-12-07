import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  getNotifications,
  markAllNotificationsRead,
  syncAllFromPhpBackend,
  subscribeToStore,
} from '../services/storage';

export default function NotificationsScreen() {
  const [notes, setNotes] = useState(getNotifications());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setNotes(getNotifications());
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
      data={notes}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
      }
      ListHeaderComponent={
        <View>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heading}>Notifications Center</Text>
              <Text style={styles.subheading}>System alerts, simulation updates, and account messages.</Text>
            </View>
            {notes.some((n) => !n.is_read) && (
              <TouchableOpacity style={styles.btnGlass} onPress={markAllNotificationsRead}>
                <Text style={styles.btnGlassText}>Mark Read</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.panelTop} />
        </View>
      }
      ListEmptyComponent={
        <View style={styles.panelEmpty}>
          <Text style={styles.emptyText}>No notifications present.</Text>
        </View>
      }
      ListFooterComponent={<View style={styles.panelBottom} />}
      renderItem={({ item: n, index: idx }) => (
        <View style={styles.panelRowWrap}>
          <View style={[styles.noteRow, idx === notes.length - 1 && { borderBottomWidth: 0 }]}>
            <View style={styles.noteTop}>
              <View style={styles.titleRow}>
                <Ionicons name="information-circle" size={16} color={COLORS.cyan} />
                <Text style={styles.noteTitle}>{n.title}</Text>
              </View>
              <Text style={styles.noteTime}>{n.created_at}</Text>
            </View>
            <Text style={styles.noteMsg}>{n.message}</Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, paddingBottom: 110 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 16 },
  heading: { fontSize: 22, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  subheading: { fontSize: 13, color: COLORS.textSecondary },
  btnGlass: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnGlassText: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  panelTop: {
    backgroundColor: COLORS.surface,
    height: 8,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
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
  panelEmpty: {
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
  noteRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  noteTitle: { fontSize: 14, fontWeight: '700', color: COLORS.cyan },
  noteTime: { fontSize: 11, color: COLORS.textMuted },
  noteMsg: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  emptyText: { textAlign: 'center', color: COLORS.textSecondary, paddingVertical: 20 },
});

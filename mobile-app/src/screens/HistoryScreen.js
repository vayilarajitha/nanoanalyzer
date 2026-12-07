import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  getSimulationHistory,
  deleteSimulation,
  syncAllFromPhpBackend,
  subscribeToStore,
} from '../services/storage';
import { GlowCyanButton, GlassButton, TechBadge } from '../components/WebUI';

// Exact replica of history.php (screenshot 08_history.png)
export default function HistoryScreen({ onNavigate, onViewResult }) {
  const [history, setHistory] = useState(getSimulationHistory());
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setHistory(getSimulationHistory());
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncAllFromPhpBackend();
    setRefreshing(false);
  };

  const handleDelete = (id, title) => {
    Alert.alert('Remove Simulation', `Delete "${title}" from history?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteSimulation(id) },
    ]);
  };

  const filtered = history.filter((item) => {
    const q = search.toLowerCase();
    return (
      (item.inputs?.name || '').toLowerCase().includes(q) ||
      (item.inputs?.material || '').toLowerCase().includes(q) ||
      (item.inputs?.cell_type || '').toLowerCase().includes(q)
    );
  });

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={filtered}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
      }
      ListHeaderComponent={
        <View>
          <View style={styles.headerBlock}>
            <Text style={styles.heading}>Analysis History</Text>
            <Text style={styles.subheading}>
              Full record of deterministic nanoparticle simulation executions.
            </Text>
            <GlowCyanButton
              title="New Simulation"
              icon={<Ionicons name="add" size={17} color="#ffffff" />}
              onPress={() => onNavigate && onNavigate('predict')}
              style={{ marginTop: 12, alignSelf: 'flex-start' }}
            />
          </View>

          <View style={styles.panelTop}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Filter by title, material, or cell line..."
                placeholderTextColor={COLORS.textMuted}
                value={search}
                onChangeText={setSearch}
              />
            </View>
          </View>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.panelEmpty}>
          <Text style={styles.emptyText}>No simulation history found.</Text>
        </View>
      }
      ListFooterComponent={<View style={styles.panelBottom} />}
      renderItem={({ item: row, index: idx }) => (
        <View style={styles.panelRowWrap}>
          <View style={[styles.rowItem, idx === filtered.length - 1 && { borderBottomWidth: 0 }]}>
            <View style={styles.rowTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTime}>{row.timestamp || 'Recent'}</Text>
                <Text style={styles.rowTitle}>{row.inputs?.name}</Text>
              </View>
              <View style={styles.actionsRow}>
                <GlassButton
                  title="View"
                  small
                  icon={<Ionicons name="eye-outline" size={13} color="#ffffff" />}
                  onPress={() => onViewResult && onViewResult(row)}
                />
                <TouchableOpacity
                  style={styles.trashBtn}
                  onPress={() => handleDelete(row.id, row.inputs?.name)}
                >
                  <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.badgesRow}>
              <TechBadge label={row.inputs?.material} variant="primary" />
              <TechBadge label={row.inputs?.cell_type} variant="cyan" />
              <Text style={styles.sizeText}>{row.inputs?.size_nm} nm</Text>
            </View>

            <View style={styles.metricsRow}>
              <Text style={styles.metricWhite}>Uptake: {row.predictedUptake}%</Text>
              <Text style={styles.metricWhite}>Toxicity: {row.predictedToxicity}</Text>
              <Text style={styles.metricWhite}>Score: {row.deliveryScore}</Text>
            </View>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  headerBlock: { marginBottom: 18 },
  heading: { fontSize: 25, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  subheading: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchInput: { flex: 1, color: '#ffffff', paddingVertical: 10, fontSize: 13 },
  emptyText: { color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 20 },
  rowItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 },
  rowTime: { fontSize: 11, color: COLORS.textSecondary },
  rowTitle: { fontSize: 15, fontWeight: '700', color: '#ffffff', marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  trashBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    padding: 8,
    borderRadius: 8,
  },
  badgesRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  sizeText: { color: '#f1f5f9', fontSize: 12 },
  metricsRow: { flexDirection: 'row', gap: 16 },
  metricWhite: { fontSize: 13, fontWeight: '700', color: '#ffffff' },
});

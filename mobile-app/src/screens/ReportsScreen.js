import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { getSimulationHistory, syncAllFromPhpBackend, subscribeToStore } from '../services/storage';
import { GlowCyanButton, TechBadge } from '../components/WebUI';

// Exact replica of reports.php (screenshot 11_reports.png)
export default function ReportsScreen({ onViewResult }) {
  const [reports, setReports] = useState(getSimulationHistory());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setReports(getSimulationHistory());
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncAllFromPhpBackend();
    setRefreshing(false);
  };

  const handleQuickPrint = async () => {
    const summary = reports
      .map(
        (r) =>
          `${r.inputs?.name} | ${r.inputs?.material} | Uptake: ${r.predictedUptake}% | Toxicity: ${r.predictedToxicity}`
      )
      .join('\n');
    try {
      await Share.share({
        message: `NANOANALYZER ANALYTICAL REPORTS\n\n${summary || 'No reports yet.'}`,
        title: 'NanoAnalyzer Reports',
      });
    } catch (_) {}
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={reports}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
      }
      ListHeaderComponent={
        <View>
          <Text style={styles.heading}>Analytical PDF Reports Center</Text>
          <Text style={styles.subheading}>
            Generate clinical and publication-ready simulation reports.
          </Text>

          <GlowCyanButton
            title="Quick Print View"
            icon={<Ionicons name="print" size={16} color="#ffffff" />}
            onPress={handleQuickPrint}
            style={{ marginBottom: 18, alignSelf: 'flex-start' }}
          />
        </View>
      }
      ListEmptyComponent={
        <View style={styles.card}>
          <Text style={styles.emptyText}>
            No simulation reports available. Run a simulation first!
          </Text>
        </View>
      }
      renderItem={({ item: rep }) => (
        <View style={styles.card}>
          <View style={styles.topRow}>
            <TechBadge label="PDF Report" variant="cyan" />
            <Text style={styles.timeText}>{rep.timestamp || 'Recent'}</Text>
          </View>
          <Text style={styles.cardTitle}>{rep.inputs?.name}</Text>

          <View style={styles.glassCard}>
            <Text style={styles.metaLine}>
              Material: <Text style={styles.metaStrong}>{rep.inputs?.material}</Text>
            </Text>
            <Text style={styles.metaLine}>
              Predicted Uptake: <Text style={styles.metaStrong}>{rep.predictedUptake}%</Text>
            </Text>
            <Text style={styles.metaLine}>
              Toxicity Score: <Text style={styles.metaStrong}>{rep.predictedToxicity}</Text>
            </Text>
          </View>

          <GlowCyanButton
            title="Open & Export PDF"
            icon={<Ionicons name="document-text-outline" size={15} color="#ffffff" />}
            onPress={() => onViewResult && onViewResult(rep)}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  heading: { fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  subheading: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 14 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 16,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  timeText: { fontSize: 12, color: COLORS.textSecondary },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff', marginBottom: 12 },
  glassCard: {
    backgroundColor: COLORS.surfaceCard,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    marginBottom: 14,
    gap: 4,
  },
  metaLine: { fontSize: 13, color: COLORS.textSecondary },
  metaStrong: { color: '#ffffff', fontWeight: '700' },
  emptyText: { color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 14 },
});

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  getAnalyticsData,
  getSimulationHistory,
  syncAllFromPhpBackend,
  subscribeToStore,
} from '../services/storage';
import { GlassButton } from '../components/WebUI';
import {
  UptakeLineChart,
  MaterialDoughnutChart,
  VerticalBarChart,
} from '../components/Charts';

// Exact replica of analytics.php (screenshot 06_analytics.png)
export default function AnalyticsScreen() {
  const [data, setData] = useState(getAnalyticsData());
  const [history, setHistory] = useState(getSimulationHistory());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setData(getAnalyticsData());
      setHistory(getSimulationHistory());
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncAllFromPhpBackend();
    setData(getAnalyticsData());
    setHistory(getSimulationHistory());
    setRefreshing(false);
  };

  const linePoints = data.uptakeVsSize || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
      }
    >
      <View style={styles.headerBlock}>
        <Text style={styles.heading}>Advanced Analytics & Visualizations</Text>
        <Text style={styles.subheading}>
          Real-time biophysical statistics driven directly by database records.
        </Text>
        <GlassButton
          title="Refresh Data"
          icon={<Ionicons name="refresh" size={15} color="#ffffff" />}
          onPress={handleRefresh}
          style={{ alignSelf: 'flex-start', marginTop: 12 }}
        />
      </View>

      {/* 1. Size vs Uptake Line Chart */}
      <View style={styles.glassPanel}>
        <View style={styles.cardHeader}>
          <Ionicons name="trending-up" size={18} color={COLORS.cyan} />
          <Text style={styles.cardTitle}>Cellular Uptake vs Size (nm)</Text>
        </View>
        <UptakeLineChart points={linePoints} />
      </View>

      {/* 2. Core Material Composition Doughnut */}
      <View style={styles.glassPanel}>
        <View style={styles.cardHeader}>
          <Ionicons name="pie-chart" size={18} color={COLORS.primary} />
          <Text style={styles.cardTitle}>Core Material Composition</Text>
        </View>
        <MaterialDoughnutChart items={data.materialShare} />
      </View>

      {/* 3. Mean Cytotoxicity Index by Material */}
      <View style={styles.glassPanel}>
        <View style={styles.cardHeader}>
          <Ionicons name="bar-chart" size={18} color={COLORS.danger} />
          <Text style={styles.cardTitle}>Mean Cytotoxicity Index by Material</Text>
        </View>
        <VerticalBarChart
          data={data.toxicityByMaterial.map((t) => ({ label: t.material, value: t.meanToxicity }))}
          legendLabel="Cytotoxicity Index (0-100)"
          fillColor="rgba(244, 63, 94, 0.7)"
          borderColor="#f43f5e"
          maxVal={100}
        />
      </View>

      {/* 4. Mean Internalisation by Cell Line */}
      <View style={styles.glassPanel}>
        <View style={styles.cardHeader}>
          <Ionicons name="pulse" size={18} color={COLORS.success} />
          <Text style={styles.cardTitle}>Mean Internalisation by Cell Line</Text>
        </View>
        <VerticalBarChart
          data={data.cellLineUptakeList.map((c) => ({ label: c.cellLine, value: c.meanUptake }))}
          legendLabel="Mean Internalisation Rate (%)"
          fillColor="rgba(16, 185, 129, 0.7)"
          borderColor="#10b981"
          maxVal={100}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  headerBlock: { marginBottom: 18 },
  heading: { fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  subheading: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  glassPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 18,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff' },
});

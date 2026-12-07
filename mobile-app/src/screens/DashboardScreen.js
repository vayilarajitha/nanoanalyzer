import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  getPlatformStats,
  subscribeToStore,
  getSimulationHistory,
  getAnalyticsData,
  getCurrentUser,
  syncAllFromPhpBackend,
} from '../services/storage';
import { GlowCyanButton, GlassButton, TechBadge } from '../components/WebUI';
import { UptakeLineChart, MaterialDoughnutChart } from '../components/Charts';

// Mobile-native 2x2 KPI grid + charts replicating dashboard.php
export default function DashboardScreen({ onNavigate, onViewResult }) {
  const [stats, setStats] = useState(getPlatformStats());
  const [history, setHistory] = useState(getSimulationHistory());
  const [analytics, setAnalytics] = useState(getAnalyticsData());
  const [user, setUser] = useState(getCurrentUser());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setStats(getPlatformStats());
      setHistory(getSimulationHistory());
      setAnalytics(getAnalyticsData());
      setUser(getCurrentUser());
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncAllFromPhpBackend();
    setRefreshing(false);
  };

  const linePoints = analytics.uptakeVsSize || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
      }
    >
      {/* Welcome Header */}
      <View style={styles.welcomeHeader}>
        <Text style={styles.pageTitle}>Research Dashboard</Text>
        <Text style={styles.welcomeSub}>
          Welcome back, {user?.full_name || 'Dr. Researcher'}. Here is your biophysical simulation summary.
        </Text>

        <View style={styles.headerBtnRow}>
          <GlowCyanButton
            title="New Analysis"
            icon={<Ionicons name="hardware-chip" size={16} color="#ffffff" />}
            onPress={() => onNavigate && onNavigate('predict')}
            style={{ flex: 1 }}
          />
          <GlassButton
            title="Add Dataset"
            icon={<Ionicons name="add" size={17} color="#ffffff" />}
            onPress={() => onNavigate && onNavigate('datasets')}
          />
        </View>
      </View>

      {/* 4 Stat Cards (white bold numbers matching 17_dashboard_desktop.png) */}
      <View style={styles.statsStack}>
        <TouchableOpacity
          style={styles.statCard}
          onPress={() => onNavigate && onNavigate('history')}
          activeOpacity={0.8}
        >
          <View style={[styles.statIcon, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
            <Ionicons name="hardware-chip" size={22} color={COLORS.primary} />
          </View>
          <Text style={styles.statNumber}>{stats.prediction_count}</Text>
          <Text style={styles.statLabel}>Simulations Run</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.statCard}
          onPress={() => onNavigate && onNavigate('datasets')}
          activeOpacity={0.8}
        >
          <View style={[styles.statIcon, { backgroundColor: 'rgba(6, 182, 212, 0.15)' }]}>
            <Ionicons name="server" size={22} color={COLORS.cyan} />
          </View>
          <Text style={styles.statNumber}>{stats.dataset_count}</Text>
          <Text style={styles.statLabel}>Active Datasets</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.statCard}
          onPress={() => onNavigate && onNavigate('analytics')}
          activeOpacity={0.8}
        >
          <View style={[styles.statIcon, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
            <Ionicons name="pulse" size={22} color={COLORS.success} />
          </View>
          <Text style={styles.statNumber}>
            {stats.mean_uptake !== null ? `${stats.mean_uptake}%` : '—'}
          </Text>
          <Text style={styles.statLabel}>Mean Uptake Rate</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.statCard}
          onPress={() => onNavigate && onNavigate('experiments')}
          activeOpacity={0.8}
        >
          <View style={[styles.statIcon, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
            <Ionicons name="flask" size={22} color={COLORS.warning} />
          </View>
          <Text style={styles.statNumber}>{stats.experiment_count}</Text>
          <Text style={styles.statLabel}>Lab Experiments</Text>
        </TouchableOpacity>
      </View>

      {/* Chart 1: Cellular Uptake vs Particle Size (nm) */}
      <View style={styles.glassPanel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Cellular Uptake vs Particle Size (nm)</Text>
          <TechBadge
            label="Live DB Feed"
            variant="cyan"
            icon={<Ionicons name="radio" size={11} color="#67e8f9" />}
          />
        </View>
        <UptakeLineChart points={linePoints} />
      </View>

      {/* Chart 2: Core Material Share Doughnut */}
      <View style={styles.glassPanel}>
        <Text style={[styles.panelTitle, { marginBottom: 10 }]}>Core Material Share</Text>
        <MaterialDoughnutChart items={analytics.materialShare} />
      </View>

      {/* Recent Simulation History */}
      <View style={styles.glassPanel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Recent Simulation History</Text>
          <GlassButton
            title="View All History"
            small
            onPress={() => onNavigate && onNavigate('history')}
          />
        </View>

        {history.length > 0 ? (
          history.slice(0, 5).map((row) => (
            <View key={row.id} style={styles.historyRow}>
              <View style={styles.historyTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyName}>{row.inputs?.name}</Text>
                  <Text style={styles.historyTime}>{row.timestamp}</Text>
                </View>
                <GlassButton
                  title="View"
                  small
                  icon={<Ionicons name="eye-outline" size={13} color="#ffffff" />}
                  onPress={() => onViewResult && onViewResult(row)}
                />
              </View>

              <View style={styles.badgesRow}>
                <TechBadge label={row.inputs?.material} variant="primary" />
                <TechBadge label={row.inputs?.cell_type} variant="cyan" />
                <Text style={styles.metricInline}>
                  {row.inputs?.size_nm} nm •{' '}
                  {row.inputs?.charge_mv > 0 ? `+${row.inputs?.charge_mv}` : row.inputs?.charge_mv} mV
                </Text>
              </View>

              <View style={styles.metricsRow}>
                <Text style={styles.metricWhite}>Uptake: {row.predictedUptake}%</Text>
                <Text style={styles.metricWhite}>Toxicity: {row.predictedToxicity}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>
            No simulation history found. Click "New Analysis" to start!
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  welcomeHeader: { marginBottom: 20 },
  pageTitle: { fontSize: 26, fontWeight: '800', color: '#ffffff', marginBottom: 6 },
  welcomeSub: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 16 },
  headerBtnRow: { flexDirection: 'row', gap: 10 },
  statsStack: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statNumber: { fontSize: 26, fontWeight: '800', color: '#ffffff', marginBottom: 2 },
  statLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  glassPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 18,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
  },
  panelTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff', flex: 1 },
  historyRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  historyName: { fontSize: 14, fontWeight: '600', color: '#ffffff' },
  historyTime: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 6 },
  metricInline: { fontSize: 12, color: '#f1f5f9' },
  metricsRow: { flexDirection: 'row', gap: 16 },
  metricWhite: { fontSize: 13, fontWeight: '700', color: '#ffffff' },
  emptyText: { textAlign: 'center', color: COLORS.textSecondary, paddingVertical: 20 },
});

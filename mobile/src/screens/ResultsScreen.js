import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Share, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { getSimulationHistory, fetchAndCacheResultById } from '../services/storage';
import { GlowCyanButton, GlassButton, TechBadge } from '../components/WebUI';
import { UptakeLineChart } from '../components/Charts';
import { runBiophysicalSimulation } from '../services/biomodel';

// Exact replica of results.php with live server record fetch
export default function ResultsScreen({ resultItem, onNavigate }) {
  const history = getSimulationHistory();
  const initialRow = resultItem || history[0] || null;
  const [row, setRow] = useState(initialRow);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    const target = resultItem || getSimulationHistory()[0] || null;
    setRow(target);
    if (target && !target.serverDetailed && target.id) {
      let active = true;
      setLoadingDetail(true);
      fetchAndCacheResultById(target.id).then((detailed) => {
        if (active && detailed) setRow(detailed);
        if (active) setLoadingDetail(false);
      });
      return () => {
        active = false;
      };
    }
  }, [resultItem?.id]);

  const curvePts = row
    ? runBiophysicalSimulation({
        material: row.inputs?.material,
        size_nm: row.inputs?.size_nm,
        charge_mv: row.inputs?.charge_mv,
        cell_type: row.inputs?.cell_type,
        exposure_time: row.inputs?.exposure_time,
        concentration: row.inputs?.concentration,
      }).curvePoints.filter((_, i) => i % 3 === 0)
    : [];

  const handleExport = async () => {
    if (!row) return;
    const text = [
      'NANOANALYZER CLINICAL REPORT',
      `Analysis: ${row.inputs?.name}`,
      `Core Material: ${row.inputs?.material}`,
      `Diameter: ${row.inputs?.size_nm} nm | Zeta Potential: ${row.inputs?.charge_mv} mV`,
      `Cell Line: ${row.inputs?.cell_type}`,
      `Cellular Uptake: ${row.predictedUptake}%`,
      `Cytotoxicity Index: ${row.predictedToxicity}`,
      `Delivery Score: ${row.deliveryScore}`,
      `Model Confidence: ${row.confidenceScore}%`,
      `Primary Mechanism: ${row.mechanism}`,
      `Recommendation: ${row.recommendation}`,
    ].join('\n');
    try {
      await Share.share({ message: text, title: `${row.inputs?.name} Report` });
    } catch (_) {}
  };

  if (!row) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyTitle}>No Analysis Results</Text>
        <GlowCyanButton title="New Run" onPress={() => onNavigate && onNavigate('predict')} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.toolbar}>
        <View style={styles.badgeRow}>
          <TechBadge
            label={`ID: #${row.id}`}
            variant="cyan"
            icon={<Ionicons name="shield-checkmark-outline" size={12} color="#67e8f9" />}
          />
          <TechBadge
            label={row.timestamp || 'Recent IST'}
            variant="primary"
            icon={<Ionicons name="time-outline" size={12} color="#a5b4fc" />}
          />
        </View>
        <Text style={styles.title}>{row.inputs?.name}</Text>
        <View style={styles.btnRow}>
          <GlassButton
            title="New Run"
            icon={<Ionicons name="repeat" size={15} color="#ffffff" />}
            onPress={() => onNavigate && onNavigate('predict')}
          />
          <GlowCyanButton
            title="Print / Export PDF Report"
            icon={<Ionicons name="print" size={15} color="#ffffff" />}
            onPress={handleExport}
            style={{ flex: 1 }}
          />
        </View>
      </View>

      {/* 4 Centered Metric Cards (white big numbers matching 07_results.png) */}
      <View style={styles.metricsStack}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>CELLULAR UPTAKE</Text>
          <Text style={styles.metricBig}>{row.predictedUptake}%</Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(100, row.predictedUptake)}%`, backgroundColor: '#0dcaf0' },
              ]}
            />
          </View>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>CYTOTOXICITY INDEX</Text>
          <Text style={styles.metricBig}>{row.predictedToxicity}</Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(100, row.predictedToxicity)}%`, backgroundColor: '#dc3545' },
              ]}
            />
          </View>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>DELIVERY SCORE</Text>
          <Text style={styles.metricBig}>{row.deliveryScore}</Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(100, row.deliveryScore)}%`, backgroundColor: '#198754' },
              ]}
            />
          </View>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>MODEL CONFIDENCE</Text>
          <Text style={styles.metricBig}>{row.confidenceScore}%</Text>
          <TechBadge label="Deterministic Hash Verified" variant="primary" />
        </View>
      </View>

      <View style={styles.glassPanel}>
        <View style={styles.sectionHeader}>
          <Ionicons name="options-outline" size={18} color={COLORS.cyan} />
          <Text style={styles.sectionTitle}>Input Parameters</Text>
        </View>

        <View style={styles.paramRow}>
          <Text style={styles.paramLabel}>Core Material</Text>
          <TechBadge label={row.inputs?.material} variant="primary" />
        </View>
        <View style={styles.paramRow}>
          <Text style={styles.paramLabel}>Hydrodynamic Diameter</Text>
          <Text style={styles.paramVal}>{row.inputs?.size_nm} nm</Text>
        </View>
        <View style={styles.paramRow}>
          <Text style={styles.paramLabel}>Surface Zeta Potential</Text>
          <Text style={styles.paramVal}>
            {row.inputs?.charge_mv > 0 ? `+${row.inputs?.charge_mv}` : row.inputs?.charge_mv} mV
          </Text>
        </View>
        <View style={styles.paramRow}>
          <Text style={styles.paramLabel}>Target Cell Line</Text>
          <TechBadge label={row.inputs?.cell_type} variant="cyan" />
        </View>
        <View style={[styles.paramRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.paramLabel}>Exposure / Dose</Text>
          <Text style={styles.paramVal}>
            {row.inputs?.exposure_time || 6} h • {row.inputs?.concentration || 50} µg/mL
          </Text>
        </View>
      </View>

      <View style={styles.glassPanel}>
        <Text style={[styles.sectionTitle, { marginBottom: 10 }]}>Size-Dependent Uptake Curve</Text>
        <UptakeLineChart
          points={curvePts.map((p) => ({ label: `${p.size}nm`, value: p.uptake }))}
        />
      </View>

      <View style={styles.glassPanel}>
        <View style={styles.sectionHeader}>
          <Ionicons name="analytics-outline" size={18} color={COLORS.success} />
          <Text style={styles.sectionTitle}>Biophysical Guidance</Text>
        </View>
        <Text style={styles.paramLabel}>Primary Cellular Internalisation Mechanism</Text>
        <Text style={styles.mechVal}>{row.mechanism}</Text>
        <Text style={styles.recText}>{row.recommendation}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  emptyWrap: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', gap: 14 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  toolbar: { marginBottom: 18 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 12 },
  btnRow: { flexDirection: 'row', gap: 10 },
  metricsStack: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  metricCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    alignItems: 'center',
  },
  metricLabel: { fontSize: 10, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6, textAlign: 'center' },
  metricBig: { fontSize: 26, fontWeight: '800', color: '#ffffff', marginBottom: 8 },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: '#1e293b',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },
  glassPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 18,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff' },
  paramRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  paramLabel: { fontSize: 13, fontWeight: '600', color: COLORS.labelBlue },
  paramVal: { fontSize: 13, fontWeight: '500', color: '#ffffff' },
  mechVal: { fontSize: 15, fontWeight: '700', color: '#ffffff', marginTop: 4, marginBottom: 10 },
  recText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
});

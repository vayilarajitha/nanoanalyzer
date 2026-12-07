import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, MATERIALS, NP_TYPES, CELL_TYPES } from '../constants/theme';
import { runAndSaveSimulation } from '../services/storage';
import { GlowCyanButton, GlassButton } from '../components/WebUI';

// Exact replica of predict.php (screenshot 05_predict.png)
export default function PredictScreen({ onNavigate, onViewResult }) {
  const [analysisName, setAnalysisName] = useState('');
  const [coreMaterial, setCoreMaterial] = useState('Gold (Au)');
  const [npType, setNpType] = useState('Polymeric');
  const [sizeNm, setSizeNm] = useState('45.0');
  const [chargeMv, setChargeMv] = useState('25.0');
  const [cellType, setCellType] = useState('HeLa');
  const [exposureTime, setExposureTime] = useState('6.0');
  const [concentration, setConcentration] = useState('50.0');
  const [running, setRunning] = useState(false);

  const handleSimulate = async () => {
    const size = parseFloat(sizeNm);
    const time = parseFloat(exposureTime);
    const dose = parseFloat(concentration);

    if (
      !analysisName.trim() ||
      isNaN(size) ||
      size <= 0 ||
      isNaN(time) ||
      time <= 0 ||
      isNaN(dose) ||
      dose <= 0
    ) {
      Alert.alert(
        'Required Fields',
        'All parameter fields are required. Please enter valid values without leaving any blank.'
      );
      return;
    }

    setRunning(true);
    try {
      const record = await runAndSaveSimulation({
        name: analysisName.trim(),
        material: coreMaterial,
        nanoparticle_type: npType,
        size_nm: size,
        charge_mv: parseFloat(chargeMv) || 0,
        cell_type: cellType,
        exposure_time: time,
        concentration: dose,
      });
      onViewResult && onViewResult(record);
    } finally {
      setRunning(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>New AI Simulation Run</Text>
      <Text style={styles.pageSub}>
        Configure physical and chemical nanoparticle parameters to compute cellular uptake kinetics.
      </Text>

      <View style={styles.glassPanel}>
        <Text style={styles.label}>SIMULATION RUN TITLE</Text>
        <TextInput
          style={styles.input}
          value={analysisName}
          onChangeText={setAnalysisName}
          placeholder="e.g. Nanoparticle Cellular Uptake Study"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>NANOPARTICLE CORE MATERIAL</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
          {MATERIALS.map((mat) => {
            const active = coreMaterial === mat.id;
            return (
              <TouchableOpacity
                key={mat.id}
                style={[styles.chip, active && styles.chipActiveCyan]}
                onPress={() => setCoreMaterial(mat.id)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{mat.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.label}>NANOPARTICLE TYPE CATEGORY</Text>
        <View style={styles.wrapRow}>
          {NP_TYPES.map((t) => {
            const active = npType === t;
            return (
              <TouchableOpacity
                key={t}
                style={[styles.chip, active && styles.chipActivePrimary]}
                onPress={() => setNpType(t)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>PARTICLE SIZE (HYDRODYNAMIC DIAMETER NM)</Text>
        <TextInput
          style={styles.input}
          value={sizeNm}
          onChangeText={setSizeNm}
          keyboardType="numeric"
          placeholder="e.g. 45.0"
          placeholderTextColor={COLORS.textMuted}
        />
        <Text style={styles.helperText}>Thermodynamic endocytic optimal: ~40 – 50 nm</Text>

        <Text style={styles.label}>SURFACE CHARGE / ZETA POTENTIAL (MV)</Text>
        <TextInput
          style={styles.input}
          value={chargeMv}
          onChangeText={setChargeMv}
          keyboardType="numeric"
          placeholder="e.g. 25.0"
          placeholderTextColor={COLORS.textMuted}
        />
        <Text style={styles.helperText}>Positive charges (+15 to +35 mV) enhance cell binding</Text>

        <Text style={styles.label}>TARGET CELL LINE</Text>
        <View style={styles.wrapRow}>
          {CELL_TYPES.map((c) => {
            const active = cellType === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.chip, active && styles.chipActiveCyan]}
                onPress={() => setCellType(c.id)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>EXPOSURE / INCUBATION TIME (H)</Text>
        <TextInput
          style={styles.input}
          value={exposureTime}
          onChangeText={setExposureTime}
          keyboardType="numeric"
          placeholder="e.g. 6.0"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>DOSE CONCENTRATION (µG/ML)</Text>
        <TextInput
          style={styles.input}
          value={concentration}
          onChangeText={setConcentration}
          keyboardType="numeric"
          placeholder="e.g. 50.0"
          placeholderTextColor={COLORS.textMuted}
        />

        <View style={styles.btnRow}>
          <GlassButton title="Cancel" onPress={() => onNavigate && onNavigate('dashboard')} />
          {running ? (
            <ActivityIndicator color={COLORS.cyan} style={{ flex: 1 }} />
          ) : (
            <GlowCyanButton
              title="Compute Deterministic AI Prediction"
              icon={<Ionicons name="hardware-chip" size={16} color="#ffffff" />}
              onPress={handleSimulate}
              style={{ flex: 1 }}
            />
          )}
        </View>
      </View>

      {/* Model Guarantee Card (matches predict.php lines 282-298) */}
      <View style={styles.glassPanel}>
        <View style={styles.guaranteeHeader}>
          <Ionicons name="shield-checkmark-outline" size={19} color={COLORS.cyan} />
          <Text style={styles.guaranteeTitle}>Model Guarantee</Text>
        </View>
        <Text style={styles.guaranteeDesc}>
          The NanoAnalyzer biophysical engine implements exact mathematical equations combining kinetic receptor saturation and thermodynamic membrane wrapping energy.
        </Text>

        <View style={styles.divider} />

        <View style={styles.checkItem}>
          <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.success} />
          <Text style={styles.checkTitle}>100% Deterministic</Text>
        </View>
        <Text style={styles.guaranteeDesc}>
          Identical input parameters will strictly produce bit-for-bit identical uptake rates and toxicity scores across all executions.
        </Text>

        <View style={[styles.checkItem, { marginTop: 12 }]}>
          <Ionicons name="server-outline" size={16} color={COLORS.cyan} />
          <Text style={styles.checkTitle}>Automatic PDO Storage</Text>
        </View>
        <Text style={styles.guaranteeDesc}>
          Every execution creates an immutable record complete with deterministic md5 verification hash.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  pageTitle: { fontSize: 25, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  pageSub: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 18, lineHeight: 20 },
  glassPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 18,
  },
  label: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#f8fafc',
    fontSize: 14,
  },
  helperText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  chipActiveCyan: { backgroundColor: 'rgba(6, 182, 212, 0.2)', borderColor: COLORS.cyan },
  chipActivePrimary: { backgroundColor: 'rgba(99, 102, 241, 0.2)', borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '500', color: COLORS.textSecondary },
  chipTextActive: { color: '#ffffff', fontWeight: '700' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 22, alignItems: 'center' },
  guaranteeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  guaranteeTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff' },
  guaranteeDesc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 14 },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  checkTitle: { fontSize: 14, fontWeight: '600', color: '#ffffff' },
});

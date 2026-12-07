import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, MATERIALS, NP_TYPES } from '../constants/theme';
import {
  getDatasets,
  createDataset,
  deleteDataset,
  exportDatasetsToCsvString,
  syncAllFromPhpBackend,
  subscribeToStore,
} from '../services/storage';
import {
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Share,
} from 'react-native';
import { GlowCyanButton, GlassButton, TechBadge } from '../components/WebUI';

// Exact replica of datasets.php (screenshot 09_datasets.png)
export default function DatasetsScreen() {
  const [datasets, setDatasets] = useState(getDatasets());
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [name, setName] = useState('');
  const [coreMaterial, setCoreMaterial] = useState('Gold (Au)');
  const [npType, setNpType] = useState('Polymeric');
  const [sizeNm, setSizeNm] = useState('45.0');
  const [chargeMv, setChargeMv] = useState('20.0');
  const [cellType, setCellType] = useState('HeLa');
  const [uptake, setUptake] = useState('85.0');
  const [toxicity, setToxicity] = useState('12.0');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setDatasets(getDatasets());
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncAllFromPhpBackend();
    setRefreshing(false);
  };

  const handleCreate = async () => {
    if (!name.trim() || !cellType.trim()) {
      Alert.alert('Required', 'Dataset Name and Cell Line are required.');
      return;
    }
    await createDataset({
      name: name.trim(),
      core_material: coreMaterial,
      nanoparticle_type: npType,
      size_nm: parseFloat(sizeNm) || 45,
      surface_charge_mv: parseFloat(chargeMv) || 0,
      cell_type: cellType.trim(),
      uptake_efficiency_percent: parseFloat(uptake) || 85,
      toxicity_score: parseFloat(toxicity) || 12,
      notes: notes.trim(),
    });
    setModalVisible(false);
    setName('');
    setNotes('');
  };

  const handleDelete = (id, dsName) => {
    Alert.alert('Delete Dataset', `Delete this dataset entry ("${dsName}")?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDataset(id) },
    ]);
  };

  const handleExportCsv = async () => {
    try {
      await Share.share({ message: exportDatasetsToCsvString(), title: 'nanoanalyzer_datasets.csv' });
    } catch (_) {}
  };

  const filtered = datasets.filter((d) => {
    const q = search.toLowerCase();
    return (
      (d.name || '').toLowerCase().includes(q) ||
      (d.core_material || '').toLowerCase().includes(q) ||
      (d.cell_type || '').toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      <FlatList
        contentContainerStyle={styles.content}
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
        }
        ListHeaderComponent={
          <View>
            <Text style={styles.heading}>Nanoparticle Dataset Manager</Text>
            <Text style={styles.subheading}>
              Curated experimental datasets stored in Supabase Cloud Database with full CRUD support.
            </Text>

            <View style={styles.topBtns}>
              <GlassButton
                title="Export CSV"
                icon={<Ionicons name="download-outline" size={16} color="#ffffff" />}
                onPress={handleExportCsv}
              />
              <GlowCyanButton
                title="Add Dataset"
                icon={<Ionicons name="add" size={17} color="#ffffff" />}
                onPress={() => setModalVisible(true)}
                style={{ flex: 1 }}
              />
            </View>

            <View style={styles.panelTop}>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={16} color={COLORS.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search datasets..."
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
            <Text style={styles.emptyText}>No datasets found.</Text>
          </View>
        }
        ListFooterComponent={<View style={styles.panelBottom} />}
        renderItem={({ item: row, index: idx }) => (
          <View style={styles.panelRowWrap}>
            <View style={[styles.rowItem, idx === filtered.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={styles.rowTop}>
                <Text style={styles.rowTitle}>{row.name}</Text>
                <TouchableOpacity
                  style={styles.trashBtn}
                  onPress={() => handleDelete(row.id, row.name)}
                >
                  <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                </TouchableOpacity>
              </View>

              <View style={styles.badgesRow}>
                <TechBadge label={row.core_material} variant="primary" />
                <TechBadge label={row.cell_type} variant="cyan" />
                <Text style={styles.typeText}>{row.nanoparticle_type}</Text>
              </View>

              <View style={styles.metricsRow}>
                <Text style={styles.metricWhite}>{row.size_nm} nm</Text>
                <Text style={styles.metricWhite}>
                  {row.surface_charge_mv > 0 ? `+${row.surface_charge_mv}` : row.surface_charge_mv} mV
                </Text>
                <Text style={styles.metricWhite}>Uptake: {row.uptake_efficiency_percent}%</Text>
                <Text style={styles.metricWhite}>Tox: {row.toxicity_score}</Text>
              </View>
            </View>
          </View>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modalPanel}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Nanoparticle Dataset</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>DATASET NAME</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Gold Nanoparticle In-Vitro Study"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>CORE MATERIAL</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {MATERIALS.map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.chip, coreMaterial === m.id && styles.chipActive]}
                    onPress={() => setCoreMaterial(m.id)}
                  >
                    <Text style={styles.chipText}>{m.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>TYPE</Text>
              <View style={styles.wrapRow}>
                {NP_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, npType === t && styles.chipActive]}
                    onPress={() => setNpType(t)}
                  >
                    <Text style={styles.chipText}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>SIZE (NM)</Text>
                  <TextInput style={styles.input} value={sizeNm} onChangeText={setSizeNm} keyboardType="numeric" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>SURFACE CHARGE (MV)</Text>
                  <TextInput style={styles.input} value={chargeMv} onChangeText={setChargeMv} keyboardType="numeric" />
                </View>
              </View>

              <Text style={styles.label}>CELL LINE</Text>
              <TextInput style={styles.input} value={cellType} onChangeText={setCellType} placeholder="e.g. HeLa" placeholderTextColor={COLORS.textMuted} />

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>UPTAKE EFFICIENCY (%)</Text>
                  <TextInput style={styles.input} value={uptake} onChangeText={setUptake} keyboardType="numeric" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>TOXICITY SCORE (0-100)</Text>
                  <TextInput style={styles.input} value={toxicity} onChangeText={setToxicity} keyboardType="numeric" />
                </View>
              </View>

              <Text style={styles.label}>NOTES & OBSERVATIONS</Text>
              <TextInput
                style={[styles.input, { minHeight: 64 }]}
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholder="Thermodynamic wrapping comments..."
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.modalActions}>
                <GlassButton title="Cancel" onPress={() => setModalVisible(false)} />
                <GlowCyanButton title="Save Dataset" onPress={handleCreate} style={{ flex: 1 }} />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  heading: { fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  subheading: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 14 },
  topBtns: { flexDirection: 'row', gap: 10, marginBottom: 16 },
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
  emptyText: { color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 20 },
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
  rowItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: '#ffffff', flex: 1 },
  trashBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    padding: 8,
    borderRadius: 8,
  },
  badgesRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  typeText: { color: '#f1f5f9', fontSize: 12 },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  metricWhite: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)' },
  modalScroll: { padding: 18, paddingTop: 40 },
  modalPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#ffffff' },
  label: { color: COLORS.labelBlue, fontSize: 11, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 13,
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    marginRight: 6,
  },
  chipActive: { backgroundColor: 'rgba(6, 182, 212, 0.2)', borderColor: COLORS.cyan },
  chipText: { color: '#ffffff', fontSize: 12 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
});

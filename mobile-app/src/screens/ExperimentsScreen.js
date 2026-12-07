import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  getExperiments,
  createExperiment,
  setExperimentStatus,
  deleteExperiment,
  syncAllFromPhpBackend,
  subscribeToStore,
} from '../services/storage';
import { GlowCyanButton, GlassButton, TechBadge } from '../components/WebUI';

const STATUSES = ['Planned', 'In Progress', 'Completed', 'Archived'];

// Exact replica of experiments.php (screenshot 10_experiments.png)
export default function ExperimentsScreen() {
  const [experiments, setExperiments] = useState(getExperiments());
  const [modalVisible, setModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [title, setTitle] = useState('');
  const [coreMaterial, setCoreMaterial] = useState('');
  const [npType, setNpType] = useState('');
  const [sizeNm, setSizeNm] = useState('');
  const [cellLine, setCellLine] = useState('');
  const [desc, setDesc] = useState('');

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      setExperiments(getExperiments());
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncAllFromPhpBackend();
    setRefreshing(false);
  };

  const handleCreate = async () => {
    if (!title.trim() || !coreMaterial.trim() || !cellLine.trim()) {
      Alert.alert('Required', 'Please fill out Protocol Title, Core Material, and Target Cell Line.');
      return;
    }
    await createExperiment({
      title: title.trim(),
      core_material: coreMaterial.trim(),
      nanoparticle_type: npType.trim() || 'Polymeric',
      particle_size_nm: parseFloat(sizeNm) || 45,
      target_cell_line: cellLine.trim(),
      description: desc.trim(),
    });
    setModalVisible(false);
    setTitle('');
    setCoreMaterial('');
    setNpType('');
    setSizeNm('');
    setCellLine('');
    setDesc('');
  };

  const handleCycleStatus = (exp) => {
    const idx = STATUSES.indexOf(exp.status);
    setExperimentStatus(exp.id, STATUSES[(idx + 1) % STATUSES.length]);
  };

  const handleDelete = (id, expTitle) => {
    Alert.alert('Delete Experiment', `Are you sure you want to delete "${expTitle}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteExperiment(id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <FlatList
        contentContainerStyle={styles.content}
        data={experiments}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
        }
        ListHeaderComponent={
          <View>
            <Text style={styles.heading}>Laboratory Experiment Tracker</Text>
            <Text style={styles.subheading}>
              Track real in-vitro and in-vivo nanoparticle protocol validations in Supabase Cloud Database.
            </Text>

            <GlowCyanButton
              title="New Experiment"
              icon={<Ionicons name="add" size={17} color="#ffffff" />}
              onPress={() => setModalVisible(true)}
              style={{ marginBottom: 18, alignSelf: 'flex-start' }}
            />
          </View>
        }
        ListEmptyComponent={
          <View style={styles.card}>
            <Text style={styles.cardDesc}>No lab experiments recorded yet.</Text>
          </View>
        }
        renderItem={({ item: exp }) => {
          const variant =
            exp.status === 'Completed' ? 'emerald' : exp.status === 'In Progress' ? 'cyan' : 'primary';
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <TechBadge label={exp.status} variant={variant} />
                <Text style={styles.timeText}>{exp.created_at || 'Recent'}</Text>
              </View>

              <Text style={styles.cardTitle}>{exp.title}</Text>
              <Text style={styles.cardDesc}>
                {exp.description || 'No detailed protocol description attached.'}
              </Text>

              <View style={styles.glassCard}>
                <Text style={styles.metaLine}>
                  Material: <Text style={styles.metaStrong}>{exp.core_material}</Text>
                </Text>
                <Text style={styles.metaLine}>
                  Particle Size: <Text style={styles.metaStrong}>{exp.particle_size_nm} nm</Text>
                </Text>
                <Text style={styles.metaLine}>
                  Target Cell Line: <Text style={styles.metaStrong}>{exp.target_cell_line}</Text>
                </Text>
              </View>

              <View style={styles.cardFooter}>
                <TouchableOpacity style={styles.selectBox} onPress={() => handleCycleStatus(exp)}>
                  <Text style={styles.selectText}>{exp.status}</Text>
                  <Ionicons name="chevron-down" size={14} color={COLORS.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.trashBtn}
                  onPress={() => handleDelete(exp.id, exp.title)}
                >
                  <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modalPanel}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>New Laboratory Protocol</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>PROTOCOL TITLE</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Liposomal Paclitaxel HeLa Kinetic Study"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>CORE MATERIAL</Text>
              <TextInput
                style={styles.input}
                value={coreMaterial}
                onChangeText={setCoreMaterial}
                placeholder="e.g. Gold (Au)"
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>CATEGORY</Text>
                  <TextInput
                    style={styles.input}
                    value={npType}
                    onChangeText={setNpType}
                    placeholder="e.g. Polymeric"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>SIZE (NM)</Text>
                  <TextInput
                    style={styles.input}
                    value={sizeNm}
                    onChangeText={setSizeNm}
                    keyboardType="numeric"
                    placeholder="e.g. 45.0"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
              </View>

              <Text style={styles.label}>TARGET CELL LINE</Text>
              <TextInput
                style={styles.input}
                value={cellLine}
                onChangeText={setCellLine}
                placeholder="e.g. HeLa"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>PROTOCOL DESCRIPTION</Text>
              <TextInput
                style={[styles.input, { minHeight: 72 }]}
                value={desc}
                onChangeText={setDesc}
                multiline
                placeholder="Incubation time, dosing, and assay details..."
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.modalActions}>
                <GlassButton title="Cancel" onPress={() => setModalVisible(false)} />
                <GlowCyanButton title="Create Experiment" onPress={handleCreate} style={{ flex: 1 }} />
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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 16,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  timeText: { fontSize: 12, color: COLORS.textSecondary },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff', marginBottom: 8 },
  cardDesc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 12 },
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
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectText: { color: '#ffffff', fontSize: 13 },
  trashBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    padding: 8,
    borderRadius: 8,
  },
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
  label: { color: '#e2e8f0', fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 6 },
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
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
});

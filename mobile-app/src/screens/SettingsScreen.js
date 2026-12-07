import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { getBackendUrl, setBackendUrl, pingBackend } from '../services/backend';
import { syncAllFromPhpBackend, syncPublicStats } from '../services/storage';
import { GlowCyanButton } from '../components/WebUI';

// Exact replica of settings.php (screenshot 15_settings.png)
export default function SettingsScreen({ onBackendChange }) {
  const [url, setUrl] = useState(getBackendUrl());
  const [statusMsg, setStatusMsg] = useState('Ready');

  const handleTestBackend = async () => {
    await setBackendUrl(url);
    const res = await pingBackend();
    if (res.ok) {
      await syncPublicStats();
      await syncAllFromPhpBackend();
    }
    setStatusMsg(res.status.mode + (res.status.lastError ? ` (${res.status.lastError})` : ''));
    onBackendChange && onBackendChange(res.ok);
    Alert.alert(
      res.ok ? 'Backend Connected' : 'Offline Fallback Active',
      res.ok
        ? `Connected to PHP backend at ${url}`
        : `Could not reach ${url}. Deterministic local engine remains active.`
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Application Settings</Text>
      <Text style={styles.subheading}>Customize your simulation environment preferences.</Text>

      <View style={styles.glassPanel}>
        <Text style={styles.cardTitle}>System Preferences</Text>

        <View style={styles.prefRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.prefTitle}>Deterministic Algorithm Enforcement</Text>
            <Text style={styles.prefDesc}>
              Guarantee same input parameters yield exact same uptake calculations
            </Text>
          </View>
          <Switch value={true} disabled trackColor={{ true: '#3b82f6' }} thumbColor="#ffffff" />
        </View>

        <View style={styles.prefRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.prefTitle}>Floating AI Chatbot Persistence</Text>
            <Text style={styles.prefDesc}>
              Log all chat conversations into Supabase PostgreSQL chatbot_logs table
            </Text>
          </View>
          <Switch value={true} disabled trackColor={{ true: '#3b82f6' }} thumbColor="#ffffff" />
        </View>

        <View style={[styles.prefRow, { borderBottomWidth: 0 }]}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.prefTitle}>Automatic Database Auto-Migration</Text>
            <Text style={styles.prefDesc}>
              Cloud-native Supabase PostgreSQL database connection
            </Text>
          </View>
          <Switch value={true} disabled trackColor={{ true: '#3b82f6' }} thumbColor="#ffffff" />
        </View>
      </View>

      <View style={styles.glassPanel}>
        <Text style={styles.cardTitle}>PHP Backend Endpoint</Text>
        <Text style={styles.prefDesc}>
          Connect directly to your existing website PHP server (local XAMPP LAN IP or Render URL).
        </Text>
        <TextInput
          style={styles.input}
          value={url}
          onChangeText={setUrl}
          placeholder="https://nanoanalyzer.onrender.com"
          placeholderTextColor={COLORS.textMuted}
          autoCapitalize="none"
        />
        <Text style={styles.statusText}>Status: {statusMsg}</Text>
        <GlowCyanButton
          title="Save & Test Connection"
          icon={<Ionicons name="pulse" size={16} color="#ffffff" />}
          onPress={handleTestBackend}
          style={{ marginTop: 12 }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  heading: { fontSize: 25, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  subheading: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 18 },
  glassPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    marginBottom: 18,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff', marginBottom: 10 },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  prefTitle: { fontSize: 14, fontWeight: '600', color: '#ffffff', marginBottom: 3 },
  prefDesc: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 17 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 13,
    marginTop: 12,
  },
  statusText: { color: COLORS.cyan, fontSize: 12, marginTop: 8, fontWeight: '600' },
});

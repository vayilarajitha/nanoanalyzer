import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { getCurrentUser, submitSupportMessage } from '../services/storage';
import { GlowCyanButton } from '../components/WebUI';

// Exact replica of contact.php (screenshot 16_contact.png)
export default function ContactScreen() {
  const user = getCurrentUser();
  const [name, setName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !message.trim()) return;
    await submitSupportMessage({ name, email, message });
    setSent(true);
    setMessage('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.glassPanel}>
        <Text style={styles.heading}>Support & Feedback</Text>
        <Text style={styles.subheading}>
          Have questions regarding nanoparticle modeling or platform setup on Supabase Cloud?
        </Text>

        {sent && (
          <View style={styles.successBox}>
            <Text style={styles.successText}>
              Thank you! Your message has been logged. Our biophysics team will get back to you shortly.
            </Text>
          </View>
        )}

        <Text style={styles.label}>YOUR NAME</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Dr. Sarah Jenkins"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>EMAIL ADDRESS</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="sarah@nanoanalyzer.io"
          placeholderTextColor={COLORS.textMuted}
          autoCapitalize="none"
        />

        <Text style={styles.label}>QUERY / MESSAGE</Text>
        <TextInput
          style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
          value={message}
          onChangeText={setMessage}
          multiline
          placeholder="How do I adjust parameters for caveolae endocytosis..."
          placeholderTextColor={COLORS.textMuted}
        />

        <GlowCyanButton
          title="Send Support Request"
          icon={<Ionicons name="send" size={15} color="#ffffff" />}
          onPress={handleSubmit}
          style={{ marginTop: 18 }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 100 },
  glassPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  heading: { fontSize: 22, fontWeight: '700', color: '#ffffff', marginBottom: 6 },
  subheading: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 16, lineHeight: 19 },
  successBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  successText: { color: '#ffffff', fontSize: 13 },
  label: { color: '#e2e8f0', fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 6 },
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
});

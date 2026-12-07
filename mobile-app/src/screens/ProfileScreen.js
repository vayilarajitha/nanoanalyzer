import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { getCurrentUser, updateProfile, subscribeToStore } from '../services/storage';
import { GlowCyanButton, TechBadge } from '../components/WebUI';

// Exact replica of profile.php (screenshot 14_profile.png)
export default function ProfileScreen() {
  const [user, setUser] = useState(getCurrentUser());
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [bio, setBio] = useState(user?.bio || '');

  useEffect(() => {
    const unsub = subscribeToStore(() => {
      const u = getCurrentUser();
      setUser(u);
      if (u) {
        setFullName(u.full_name || '');
        setInstitution(u.institution || '');
        setBio(u.bio || '');
      }
    });
    return unsub;
  }, []);

  const handleSave = async () => {
    if (!fullName.trim() || !institution.trim()) {
      Alert.alert('Validation', 'Full Name and Institution cannot be empty.');
      return;
    }
    await updateProfile({ full_name: fullName, institution, bio });
    Alert.alert('Success', 'Profile details updated successfully.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Researcher Profile</Text>
      <Text style={styles.subheading}>
        Manage your institution details and account information.
      </Text>

      <View style={styles.profileCard}>
        <LinearGradient
          colors={['#06b6d4', '#6366f1']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.avatar}
        >
          <Ionicons name="person" size={40} color="#ffffff" />
        </LinearGradient>
        <Text style={styles.nameText}>{user?.full_name || 'Dr. Researcher'}</Text>
        <Text style={styles.instText}>{user?.institution || 'Biomedical Lab'}</Text>
        <TechBadge label={(user?.role || 'RESEARCHER').toUpperCase()} variant="primary" />
      </View>

      <View style={styles.glassPanel}>
        <Text style={styles.cardTitle}>Edit Details</Text>
        <Text style={styles.label}>FULL NAME</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />
        <Text style={styles.label}>INSTITUTION / ORGANIZATION</Text>
        <TextInput style={styles.input} value={institution} onChangeText={setInstitution} />
        <Text style={styles.label}>BIOGRAPHY / RESEARCH SCOPE</Text>
        <TextInput
          style={[styles.input, { minHeight: 86, textAlignVertical: 'top' }]}
          value={bio}
          onChangeText={setBio}
          multiline
        />

        <GlowCyanButton
          title="Update Profile"
          icon={<Ionicons name="save-outline" size={16} color="#ffffff" />}
          onPress={handleSave}
          style={{ marginTop: 18, alignSelf: 'flex-start' }}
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
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    alignItems: 'center',
    marginBottom: 18,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  nameText: { fontSize: 20, fontWeight: '700', color: '#ffffff', marginBottom: 4 },
  instText: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 10 },
  glassPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#ffffff', marginBottom: 10 },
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

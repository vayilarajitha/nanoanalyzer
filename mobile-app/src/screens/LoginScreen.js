import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import {
  loginAccount,
  registerAccount,
  requestPasswordResetOtp,
  verifyResetOtp,
} from '../services/storage';
import { BrandLogo, GlowCyanButton, GlowPrimaryButton } from '../components/WebUI';

// Exact replica of login.php, register.php, forgot_password.php, verify_otp.php (02_login.png, 03_register.png)
export default function LoginScreen({ initialMode = 'login', onSuccess, onBackHome }) {
  const [mode, setMode] = useState(initialMode);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setInfo('');
  }, [initialMode]);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [institution, setInstitution] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginAccount(email, password);
        if (res.ok) onSuccess && onSuccess();
        else setError(res.error);
      } else if (mode === 'register') {
        const res = await registerAccount({ full_name: fullName, username, email, institution, password });
        if (res.ok) onSuccess && onSuccess();
        else setError(res.error);
      } else if (mode === 'forgot') {
        const res = await requestPasswordResetOtp(email);
        if (res.ok) {
          setGeneratedOtp(res.otp);
          setInfo(`6-digit verification code: ${res.otp}`);
          setMode('otp');
        } else {
          setError(res.error);
        }
      } else if (mode === 'otp') {
        const res = await verifyResetOtp(otpInput, newPassword);
        if (res.ok) {
          setInfo('Password updated. You can now sign in.');
          setGeneratedOtp('');
          setMode('login');
        } else {
          setError(res.error);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.wrapper}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.glassPanel}>
          <TouchableOpacity style={styles.brandBlock} onPress={onBackHome} activeOpacity={0.8}>
            <BrandLogo spaced={true} size={26} fontSize={24} />
            <Text style={styles.subtitle}>
              {mode === 'login' && 'Biomedical Simulation System Login'}
              {mode === 'register' && 'Create Researcher Account'}
              {mode === 'forgot' && 'Password Recovery'}
              {mode === 'otp' && 'Verify 6-Digit Verification Code'}
            </Text>
          </TouchableOpacity>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {info ? (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>{info}</Text>
            </View>
          ) : null}

          {mode === 'register' && (
            <>
              <Text style={styles.label}>FULL NAME</Text>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter your full name"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>USERNAME</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="Choose a username"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
              />

              <Text style={styles.label}>INSTITUTION / LAB</Text>
              <TextInput
                style={styles.input}
                value={institution}
                onChangeText={setInstitution}
                placeholder="Institution / Laboratory"
                placeholderTextColor={COLORS.textMuted}
              />
            </>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
            <>
              <Text style={styles.label}>
                {mode === 'login' ? 'EMAIL ADDRESS OR USERNAME' : 'EMAIL ADDRESS'}
              </Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder={
                  mode === 'login' ? 'Enter your email or username' : 'Enter your email address'
                }
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </>
          )}

          {(mode === 'login' || mode === 'register') && (
            <>
              <View style={styles.pwHeader}>
                <Text style={[styles.label, { marginTop: 0, marginBottom: 0 }]}>PASSWORD</Text>
                {mode === 'login' && (
                  <TouchableOpacity onPress={() => { setError(''); setInfo(''); setMode('forgot'); }}>
                    <Text style={styles.linkBlue}>Forgot Password?</Text>
                  </TouchableOpacity>
                )}
              </View>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder={mode === 'login' ? 'Enter your password' : 'Enter a secure password'}
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
              />
            </>
          )}

          {mode === 'otp' && (
            <>
              <Text style={styles.label}>6-DIGIT VERIFICATION CODE</Text>
              <TextInput
                style={styles.input}
                value={otpInput}
                onChangeText={setOtpInput}
                placeholder={generatedOtp || '123456'}
                placeholderTextColor={COLORS.textMuted}
                keyboardType="numeric"
              />
              <Text style={styles.label}>NEW PASSWORD</Text>
              <TextInput
                style={styles.input}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Enter new password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
              />
            </>
          )}

          {loading ? (
            <View style={{ marginTop: 18, alignItems: 'center' }}>
              <ActivityIndicator color={COLORS.cyan} />
            </View>
          ) : mode === 'register' ? (
            <GlowPrimaryButton
              title="Register Account"
              icon={<Ionicons name="person-add" size={16} color="#ffffff" />}
              onPress={handleSubmit}
              style={{ marginTop: 18 }}
            />
          ) : (
            <GlowCyanButton
              title={
                mode === 'login'
                  ? 'Sign In to Platform'
                  : mode === 'forgot'
                  ? 'Continue to Verification'
                  : 'Reset Password'
              }
              icon={<Ionicons name="log-in-outline" size={18} color="#ffffff" />}
              onPress={handleSubmit}
              style={{ marginTop: 18 }}
            />
          )}

          {mode === 'login' && (
            <View style={styles.quickRow}>
              <TouchableOpacity
                onPress={async () => {
                  const res = await loginAccount('alex@nanoanalyzer.io', 'researcher123');
                  if (res.ok) onSuccess && onSuccess();
                }}
              >
                <Text style={styles.quickLink}>Use Demo Researcher</Text>
              </TouchableOpacity>
              <Text style={{ color: COLORS.textMuted }}>•</Text>
              <TouchableOpacity
                onPress={async () => {
                  const res = await loginAccount('admin@nanoanalyzer.io', 'admin123');
                  if (res.ok) onSuccess && onSuccess();
                }}
              >
                <Text style={styles.quickLink}>Use Demo Admin</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.switchRow}>
            {mode === 'login' ? (
              <>
                <Text style={styles.switchMuted}>Don't have a research account? </Text>
                <TouchableOpacity onPress={() => { setError(''); setInfo(''); setMode('register'); }}>
                  <Text style={styles.linkBlueUnderline}>Register here</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.switchMuted}>
                  {mode === 'register' ? 'Already have an account? ' : 'Remembered password? '}
                </Text>
                <TouchableOpacity onPress={() => { setError(''); setInfo(''); setMode('login'); }}>
                  <Text style={styles.linkBlueUnderline}>Sign In</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingBottom: 90 },
  glassPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  brandBlock: { alignItems: 'center', marginBottom: 20 },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 8 },
  errorBox: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { color: '#ffffff', fontSize: 12 },
  infoBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  infoText: { color: '#ffffff', fontSize: 12 },
  pwHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 6,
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
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  quickLink: { color: COLORS.textMuted, fontSize: 12 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' },
  switchMuted: { color: COLORS.textSecondary, fontSize: 13 },
  linkBlue: { color: '#3b82f6', fontSize: 12 },
  linkBlueUnderline: { color: '#3b82f6', fontSize: 13, textDecorationLine: 'underline', fontWeight: '600' },
});

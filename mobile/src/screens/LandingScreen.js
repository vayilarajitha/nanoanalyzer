import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { getPlatformStats, getCurrentUser, syncPublicStats, subscribeToStore } from '../services/storage';
import { BrandLogo, GlowCyanButton, GlassButton, TechBadge } from '../components/WebUI';

// Native mobile Welcome screen preserving index.php theme & live stats
export default function LandingScreen({ onGoLogin, onGoRegister, onGoDashboard, onGoContact }) {
  const [stats, setStats] = useState(getPlatformStats());
  const [user, setUser] = useState(getCurrentUser());
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef(null);
  const [featuresY, setFeaturesY] = useState(600);

  useEffect(() => {
    syncPublicStats();
    const unsub = subscribeToStore(() => {
      setStats(getPlatformStats());
      setUser(getCurrentUser());
    });
    return unsub;
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await syncPublicStats();
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Clean Mobile Welcome Header (no web hamburger dropdown) */}
      <View style={styles.publicNav}>
        <BrandLogo spaced={true} size={23} fontSize={19} />
        <GlassButton
          title={user ? 'Dashboard' : 'Sign In'}
          small
          icon={<Ionicons name="log-in-outline" size={14} color={COLORS.cyan} />}
          onPress={user ? onGoDashboard : onGoLogin}
        />
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.cyan} />
        }
      >
        {/* Hero Section */}
        <View style={styles.heroBlock}>
          <TechBadge
            label="Biophysical Simulation Engine 2.0"
            variant="cyan"
            icon={<Ionicons name="flash" size={13} color="#67e8f9" />}
          />

          <Text style={styles.heroTitle}>
            Accelerating Nanoparticle{' '}
            <Text style={{ color: '#38bdf8' }}>Cellular </Text>
            <Text style={{ color: '#6366f1' }}>Uptake</Text> & Drug Delivery
          </Text>

          <Text style={styles.heroLead}>
            Simulate size-dependent membrane endocytosis, evaluate surface charge electrostatics, predict cytotoxicity indices, and analyze targeted delivery pathways deterministically.
          </Text>

          <View style={styles.heroBtns}>
            <GlowCyanButton
              title="Start AI Simulation"
              icon={<Ionicons name="hardware-chip" size={17} color="#ffffff" />}
              onPress={user ? onGoDashboard : onGoRegister}
            />
            <GlassButton
              title="Explore Features"
              icon={<Ionicons name="play-circle-outline" size={18} color="#ffffff" />}
              onPress={() => scrollRef.current?.scrollTo({ y: featuresY, animated: true })}
            />
          </View>
        </View>

        {/* Deterministic ML Model Card */}
        <View style={styles.glassPanel}>
          <LinearGradient
            colors={['rgba(6,182,212,0.3)', 'rgba(99,102,241,0.1)']}
            style={styles.orbCircle}
          >
            <MaterialCommunityIcons name="virus" size={50} color="#ffffff" />
          </LinearGradient>
          <Text style={styles.cardTitle}>Deterministic ML Model</Text>
          <Text style={styles.cardSub}>
            Multi-parameter kinetic curve calculation based on hydrodynamic diameter (nm) and zeta potential (mV).
          </Text>
          <View style={styles.dividerRow}>
            <View style={styles.metricCol}>
              <Text style={styles.metricSmallLabel}>Optimal Size</Text>
              <Text style={[styles.metricHighlight, { color: '#ffffff' }]}>40 – 50 nm</Text>
            </View>
            <View style={styles.metricCol}>
              <Text style={styles.metricSmallLabel}>Accuracy Score</Text>
              <Text style={[styles.metricHighlight, { color: '#ffffff' }]}>96.8%</Text>
            </View>
          </View>
        </View>

        {/* Dynamic Platform Metrics (compact 3-up mobile row) */}
        <View style={styles.metricsStrip}>
          <View style={styles.statCardCompact}>
            <View style={[styles.statIconSm, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
              <Ionicons name="server-outline" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.statNumCompact}>{stats.dataset_count}</Text>
            <Text style={styles.statLabelCompact}>Datasets</Text>
          </View>

          <View style={styles.statCardCompact}>
            <View style={[styles.statIconSm, { backgroundColor: 'rgba(6, 182, 212, 0.15)' }]}>
              <Ionicons name="hardware-chip-outline" size={18} color={COLORS.cyan} />
            </View>
            <Text style={styles.statNumCompact}>{stats.prediction_count}</Text>
            <Text style={styles.statLabelCompact}>Simulations</Text>
          </View>

          <View style={styles.statCardCompact}>
            <View style={[styles.statIconSm, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Ionicons name="flask-outline" size={18} color={COLORS.success} />
            </View>
            <Text style={styles.statNumCompact}>{stats.experiment_count}</Text>
            <Text style={styles.statLabelCompact}>Protocols</Text>
          </View>
        </View>

        {/* Capabilities / Features Section (matches index.php lines 130-158) */}
        <View
          style={styles.sectionBlock}
          onLayout={(e) => setFeaturesY(e.nativeEvent.layout.y)}
        >
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <TechBadge label="Capabilities" variant="primary" />
            <Text style={styles.capHeading}>Built for Nanomedicine Researchers</Text>
          </View>

          <View style={styles.featureCard}>
            <Ionicons name="git-network-outline" size={32} color={COLORS.cyan} style={{ marginBottom: 10 }} />
            <Text style={styles.featureTitle}>Deterministic AI Simulation</Text>
            <Text style={styles.featureDesc}>
              Guaranteed 100% reproducible biophysical predictions connecting core material, particle size, zeta potential, and incubation kinetics.
            </Text>
          </View>

          <View style={styles.featureCard}>
            <MaterialCommunityIcons name="robot-outline" size={32} color={COLORS.primary} style={{ marginBottom: 10 }} />
            <Text style={styles.featureTitle}>Floating AI Chatbot</Text>
            <Text style={styles.featureDesc}>
              NanoBot assistant available on every screen with typing indicators, context awareness, and automated chat logging.
            </Text>
          </View>

          <View style={styles.featureCard}>
            <Ionicons name="print" size={32} color={COLORS.success} style={{ marginBottom: 10 }} />
            <Text style={styles.featureTitle}>Clinical PDF Reports</Text>
            <Text style={styles.featureDesc}>
              Generate clean, publication-ready PDF analytical reports complete with charts, delivery scores, and structural recommendations.
            </Text>
          </View>
        </View>

        {/* Landing Page Footer (matches index.php lines 161-172) */}
        <View style={styles.footer}>
          <Text style={styles.footerCopy}>© 2026 NanoAnalyzer Platform. Powered by Supabase Cloud.</Text>
          <View style={styles.footerLinks}>
            <TouchableOpacity onPress={onGoLogin}><Text style={styles.footerLink}>Sign In</Text></TouchableOpacity>
            <TouchableOpacity onPress={onGoRegister}><Text style={styles.footerLink}>Register</Text></TouchableOpacity>
            <TouchableOpacity onPress={onGoContact}><Text style={styles.footerLink}>Contact Support</Text></TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 90 },
  publicNav: {
    height: 66,
    backgroundColor: 'rgba(11, 15, 25, 0.9)',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navToggler: { padding: 6 },
  navOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingTop: 66,
  },
  navMenu: {
    backgroundColor: COLORS.sidebarBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
    padding: 18,
    gap: 12,
  },
  navMenuItem: { paddingVertical: 8 },
  navMenuLink: { color: '#ffffff', fontSize: 15, fontWeight: '500' },
  heroBlock: { paddingHorizontal: 18, paddingTop: 28, paddingBottom: 22 },
  heroTitle: { fontSize: 33, fontWeight: '800', color: '#ffffff', lineHeight: 40, marginTop: 14, marginBottom: 14 },
  heroLead: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 23, marginBottom: 22 },
  heroBtns: { gap: 12, alignItems: 'flex-start' },
  glassPanel: {
    marginHorizontal: 18,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    alignItems: 'center',
    marginBottom: 22,
  },
  orbCircle: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 2,
    borderColor: COLORS.cyan,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardTitle: { fontSize: 20, fontWeight: '700', color: '#ffffff', marginBottom: 8 },
  cardSub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
  dividerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingTop: 14,
    marginTop: 16,
  },
  metricCol: { alignItems: 'center' },
  metricSmallLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  metricHighlight: { fontSize: 18, fontWeight: '700' },
  metricsStrip: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 10,
    marginBottom: 24,
  },
  statCardCompact: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    alignItems: 'center',
  },
  statIconSm: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statNumCompact: { fontSize: 22, fontWeight: '800', color: '#ffffff', marginBottom: 2 },
  statLabelCompact: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },
  sectionBlock: { paddingHorizontal: 18, gap: 14, marginBottom: 26 },
  capHeading: { fontSize: 24, fontWeight: '800', color: '#ffffff', textAlign: 'center', marginTop: 10 },
  featureCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  featureTitle: { fontSize: 18, fontWeight: '700', color: '#ffffff', marginBottom: 8 },
  featureDesc: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceBorder,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 10,
  },
  footerCopy: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'center' },
  footerLinks: { flexDirection: 'row', gap: 16 },
  footerLink: { color: COLORS.textSecondary, fontSize: 13 },
});

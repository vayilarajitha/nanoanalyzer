import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { resolveBotResponse } from '../services/biomodel';
import { logChatInteraction } from '../services/storage';

export function BrandLogo({ spaced = false, size = 22, fontSize = 20 }) {
  return (
    <View style={styles.brandRow}>
      <MaterialCommunityIcons name="virus" size={size} color="#ffffff" />
      <Text style={[styles.brandText, { fontSize }]}>
        {spaced ? 'Nano Analyzer' : 'NanoAnalyzer'}
      </Text>
    </View>
  );
}

export function GlowCyanButton({ title, icon, onPress, style, disabled }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      style={[styles.cyanShadow, style]}
    >
      <LinearGradient
        colors={['#06b6d4', '#0891b2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.glowBtnInner}
      >
        {icon}
        <Text style={styles.glowBtnText}>{title}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

export function GlowPrimaryButton({ title, icon, onPress, style, disabled }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      style={[styles.primaryShadow, style]}
    >
      <LinearGradient
        colors={['#6366f1', '#4f46e5']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.glowBtnInner}
      >
        {icon}
        <Text style={styles.glowBtnText}>{title}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

export function GlassButton({ title, icon, onPress, style, small = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.glassBtn, small && styles.glassBtnSm, style]}
    >
      {icon}
      {title ? <Text style={[styles.glassBtnText, small && styles.glassBtnTextSm]}>{title}</Text> : null}
    </TouchableOpacity>
  );
}

export function TechBadge({ label, variant = 'primary', icon }) {
  const variants = {
    primary: { bg: 'rgba(99, 102, 241, 0.2)', border: 'rgba(99, 102, 241, 0.4)', text: '#a5b4fc' },
    cyan: { bg: 'rgba(6, 182, 212, 0.2)', border: 'rgba(6, 182, 212, 0.4)', text: '#67e8f9' },
    emerald: { bg: 'rgba(16, 185, 129, 0.2)', border: 'rgba(16, 185, 129, 0.4)', text: '#6ee7b7' },
    rose: { bg: 'rgba(244, 63, 94, 0.2)', border: 'rgba(244, 63, 94, 0.4)', text: '#fda4af' },
  };
  const v = variants[variant] || variants.primary;
  return (
    <View style={[styles.badge, { backgroundColor: v.bg, borderColor: v.border }]}>
      {icon}
      <Text style={[styles.badgeText, { color: v.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

// Floating Robot Button + Modal matching includes/chatbot.php
export function FloatingChatbotWidget({ bottomOffset = 22 }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'init',
      sender: 'bot',
      text: 'Greetings! I am NanoBot, your AI specialist in nanoparticle uptake kinetics & drug delivery. How can I assist your analysis today?',
    },
  ]);
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);

  const sendMsg = (preset) => {
    const text = (preset || input).trim();
    if (!text) return;
    const reply = resolveBotResponse(text);
    logChatInteraction(text, reply);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text },
      { id: `b-${Date.now() + 1}`, sender: 'bot', text: reply },
    ]);
    setInput('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.fabWrap, { bottom: bottomOffset }]}
        onPress={() => setOpen(true)}
        activeOpacity={0.85}
      >
        <LinearGradient
          colors={['#06b6d4', '#6366f1']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabCircle}
        >
          <MaterialCommunityIcons name="robot-outline" size={26} color="#ffffff" />
        </LinearGradient>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.chatModal}>
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderLeft}>
                <View style={styles.chatAvatar}>
                  <MaterialCommunityIcons name="robot" size={18} color="#090d16" />
                </View>
                <View>
                  <Text style={styles.chatTitle}>NanoBot AI Assistant</Text>
                  <Text style={styles.chatStatus}>● Online | Biophysical Engine</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setOpen(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView ref={scrollRef} style={styles.chatBody} contentContainerStyle={{ gap: 10, paddingBottom: 12 }}>
              {messages.map((m) => (
                <View key={m.id} style={[styles.msg, m.sender === 'user' ? styles.msgUser : styles.msgBot]}>
                  <Text style={styles.msgText}>{m.text}</Text>
                </View>
              ))}
              <View style={styles.chipsWrap}>
                {['Optimal size for HeLa?', 'Surface charge effects?', 'Endocytosis pathways', 'Toxicity limits'].map(
                  (c) => (
                    <TouchableOpacity key={c} style={styles.chipBtn} onPress={() => sendMsg(c)}>
                      <Text style={styles.chipText}>{c}</Text>
                    </TouchableOpacity>
                  )
                )}
              </View>
            </ScrollView>

            <View style={styles.chatFooter}>
              <TextInput
                style={styles.chatInput}
                value={input}
                onChangeText={setInput}
                placeholder="Ask NanoBot..."
                placeholderTextColor={COLORS.textMuted}
                onSubmitEditing={() => sendMsg()}
              />
              <TouchableOpacity onPress={() => sendMsg()} style={styles.chatSendBtn}>
                <Ionicons name="send" size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandText: { fontWeight: '800', color: '#ffffff', letterSpacing: -0.3 },
  cyanShadow: {
    borderRadius: 10,
    shadowColor: '#06b6d4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  primaryShadow: {
    borderRadius: 10,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  glowBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  glowBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  glassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  glassBtnSm: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 8 },
  glassBtnText: { color: COLORS.text, fontWeight: '500', fontSize: 14 },
  glassBtnTextSm: { fontSize: 12 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11, fontWeight: '600' },
  fabWrap: {
    position: 'absolute',
    right: 20,
    bottom: 22,
    width: 56,
    height: 56,
    borderRadius: 28,
    zIndex: 50,
    elevation: 10,
  },
  fabCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
    padding: 14,
  },
  chatModal: {
    height: 490,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    overflow: 'hidden',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#131d33',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
  },
  chatHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chatAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatTitle: { fontSize: 14, fontWeight: '700', color: '#ffffff' },
  chatStatus: { fontSize: 11, fontWeight: '600', color: COLORS.success },
  chatBody: { flex: 1, backgroundColor: '#090d16', padding: 14 },
  msg: { maxWidth: '84%', padding: 11, borderRadius: 14 },
  msgBot: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderBottomLeftRadius: 4,
  },
  msgUser: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  msgText: { color: '#f8fafc', fontSize: 13, lineHeight: 19 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chipBtn: {
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.4)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: { color: '#67e8f9', fontSize: 11 },
  chatFooter: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceBorder,
  },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#ffffff',
    fontSize: 13,
  },
  chatSendBtn: {
    backgroundColor: COLORS.cyan,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

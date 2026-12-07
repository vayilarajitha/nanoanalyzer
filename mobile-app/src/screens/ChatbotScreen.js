import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { resolveBotResponse } from '../services/biomodel';
import { logChatInteraction } from '../services/storage';
import { GlassButton, TechBadge, GlowCyanButton } from '../components/WebUI';

const INITIAL_MSGS = [
  {
    id: 'm-0',
    sender: 'bot',
    text: 'Greetings! I am NanoBot, your AI specialist in nanoparticle cellular uptake kinetics and drug delivery optimization. How can I assist your biophysical analysis today?',
  },
];

const SUGGESTIONS = [
  'Optimal size for HeLa?',
  'Surface charge effects?',
  'Endocytosis pathways',
  'Toxicity limits',
];

// Exact replica of chatbot.php (screenshot 12_chatbot.png)
export default function ChatbotScreen() {
  const [messages, setMessages] = useState(INITIAL_MSGS);
  const [inputText, setInputText] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);

  const handleSend = (preset) => {
    const text = (preset || inputText).trim();
    if (!text) return;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text }]);
    setInputText('');
    setTyping(true);

    setTimeout(() => {
      const reply = resolveBotResponse(text);
      logChatInteraction(text, reply);
      setTyping(false);
      setMessages((prev) => [...prev, { id: `b-${Date.now()}`, sender: 'bot', text: reply }]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    }, 320);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={70}
    >
      <ScrollView contentContainerStyle={styles.outerScroll}>
        <View style={styles.pageHeader}>
          <Text style={styles.heading}>NanoBot AI Research Assistant</Text>
          <Text style={styles.subheading}>
            Biophysical simulation guidance, nanoparticle endocytosis pathways, and toxicity modeling.
          </Text>
          <View style={{ marginTop: 10 }}>
            <TechBadge
              label="Biophysical Engine Online"
              variant="emerald"
              icon={<MaterialCommunityIcons name="robot-outline" size={13} color="#6ee7b7" />}
            />
          </View>
        </View>

        <View style={styles.chatPanel}>
          <View style={styles.chatHeader}>
            <View style={styles.headerLeft}>
              <View style={styles.botCircle}>
                <MaterialCommunityIcons name="robot" size={20} color="#090d16" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.botTitle}>NanoBot Biomedical Specialist</Text>
                <Text style={styles.botSub}>● Instant Offline-Capable Engine | Non-API</Text>
              </View>
            </View>
            <GlassButton
              title="Clear"
              small
              icon={<Ionicons name="refresh" size={13} color="#ffffff" />}
              onPress={() => setMessages(INITIAL_MSGS)}
            />
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.chatBody}
            contentContainerStyle={styles.chatContent}
            nestedScrollEnabled
          >
            {messages.map((m) => (
              <View key={m.id} style={[styles.msgBubble, m.sender === 'user' ? styles.userMsg : styles.botMsg]}>
                <Text style={styles.msgText}>{m.text}</Text>
              </View>
            ))}

            {typing && (
              <View style={[styles.msgBubble, styles.botMsg]}>
                <Text style={styles.typingText}>•••</Text>
              </View>
            )}

            <View style={styles.chipsWrap}>
              {SUGGESTIONS.map((s) => (
                <TouchableOpacity key={s} style={styles.chipBtn} onPress={() => handleSend(s)}>
                  <Text style={styles.chipText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask NanoBot about nanoparticle size, charge, pathways, or cell lines..."
              placeholderTextColor={COLORS.textMuted}
              onSubmitEditing={() => handleSend()}
            />
            <GlowCyanButton
              title="Send"
              icon={<Ionicons name="send" size={14} color="#ffffff" />}
              onPress={() => handleSend()}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  outerScroll: { padding: 18, paddingBottom: 40 },
  pageHeader: { marginBottom: 18 },
  heading: { fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  subheading: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  chatPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    overflow: 'hidden',
    height: 490,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    gap: 10,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  botCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botTitle: { fontSize: 14, fontWeight: '700', color: '#ffffff' },
  botSub: { fontSize: 11, fontWeight: '600', color: COLORS.success, marginTop: 2 },
  chatBody: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)' },
  chatContent: { padding: 14, gap: 10 },
  msgBubble: { maxWidth: '84%', padding: 12, borderRadius: 14 },
  botMsg: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderBottomLeftRadius: 4,
  },
  userMsg: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  msgText: { color: '#f8fafc', fontSize: 13, lineHeight: 19 },
  typingText: { color: COLORS.cyan, fontSize: 14, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chipBtn: {
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  chipText: { color: '#67e8f9', fontSize: 12 },
  footer: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 13,
  },
});

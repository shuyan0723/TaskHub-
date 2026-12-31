import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { synthesizePageAudio } from '@/api/readerAudio';

const AUDIO_BUTTON_BOTTOM = 92;

interface ReaderAudioButtonProps {
  pageKey: string;
  pageText: string;
  language?: string | null;
}

type SpeechPhase = 'idle' | 'speaking' | 'paused';

export function ReaderAudioButton(props: ReaderAudioButtonProps) {
  return Platform.OS === 'web'
    ? <WebReaderAudioButton {...props} />
    : <NativeReaderAudioButton {...props} />;
}

function WebReaderAudioButton({
  pageKey,
  pageText,
  language,
}: ReaderAudioButtonProps) {
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<SpeechPhase>('idle');
  const [loading, setLoading] = useState(false);
  const phaseRef = useRef<SpeechPhase>('idle');
  const activeRef = useRef(false);
  const requestRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const releaseAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.src = '';
    }
    audioRef.current = null;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(() => {
    requestRef.current += 1;
    releaseAudio();
    activeRef.current = false;
    setLoading(false);
    setPhase('idle');
  }, [releaseAudio]);

  const startAudio = useCallback(async (text: string) => {
    if (!text.trim()) {
      stopAudio();
      return;
    }
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    releaseAudio();
    activeRef.current = true;
    setPhase('idle');
    setLoading(true);
    try {
      const blob = await synthesizePageAudio(text, language);
      if (requestRef.current !== requestId) {
        return;
      }
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        if (audioRef.current !== audio) {
          return;
        }
        activeRef.current = false;
        setPhase('idle');
        releaseAudio();
      };
      audio.onerror = () => {
        if (audioRef.current !== audio) {
          return;
        }
        activeRef.current = false;
        setPhase('idle');
        releaseAudio();
      };
      await audio.play();
      if (requestRef.current === requestId) {
        setPhase('speaking');
      }
    } catch {
      if (requestRef.current === requestId) {
        activeRef.current = false;
        setPhase('idle');
      }
    } finally {
      if (requestRef.current === requestId) {
        setLoading(false);
      }
    }
  }, [language, releaseAudio, stopAudio]);

  useEffect(() => {
    if (!activeRef.current) {
      return;
    }
    if (phaseRef.current === 'speaking') {
      void startAudio(pageText);
    } else if (phaseRef.current === 'paused') {
      stopAudio();
    }
  }, [pageKey, pageText, startAudio, stopAudio]);

  useEffect(() => {
    return () => {
      requestRef.current += 1;
      releaseAudio();
    };
  }, [releaseAudio]);

  const togglePlayback = useCallback(() => {
    if (loading) {
      return;
    }
    const audio = audioRef.current;
    if (phase === 'speaking' && audio) {
      audio.pause();
      setPhase('paused');
      return;
    }
    if (phase === 'paused' && audio) {
      void audio.play()
        .then(() => setPhase('speaking'))
        .catch(() => setPhase('paused'));
      return;
    }
    void startAudio(pageText);
  }, [loading, pageText, phase, startAudio]);

  const accessibilityLabel = loading
    ? '正在生成语音'
    : phase === 'speaking'
      ? '暂停听书'
      : phase === 'paused'
        ? '继续听书'
        : '开始听书';

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) + AUDIO_BUTTON_BOTTOM }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={togglePlayback}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#4d3a2c" />
        ) : (
          <Text style={styles.label}>听</Text>
        )}
      </Pressable>
    </View>
  );
}

function NativeReaderAudioButton({
  pageKey,
  pageText,
  language,
}: ReaderAudioButtonProps) {
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<SpeechPhase>('idle');
  const phaseRef = useRef<SpeechPhase>('idle');
  const activeRef = useRef(false);
  const generationRef = useRef(0);
  const speechLanguage = resolveSpeechLocale(language);
  const updatePhase = useCallback((next: SpeechPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const startSpeech = useCallback(
    (text: string) => {
      if (!text.trim()) {
        activeRef.current = false;
        updatePhase('idle');
        return;
      }
      const generation = generationRef.current + 1;
      generationRef.current = generation;
      const speak = () => {
        if (generationRef.current !== generation) {
          return;
        }
        Speech.speak(text, {
          language: speechLanguage,
          rate: 1.0,
          pitch: 1.0,
          onStart: () => {
            if (generationRef.current === generation) {
              updatePhase('speaking');
            }
          },
          onDone: () => {
            if (generationRef.current === generation) {
              activeRef.current = false;
              updatePhase('idle');
            }
          },
          onStopped: () => {
            if (generationRef.current === generation && phaseRef.current !== 'paused') {
              updatePhase('idle');
            }
          },
          onError: () => {
            if (generationRef.current === generation) {
              activeRef.current = false;
              updatePhase('idle');
            }
          },
        });
      };
      if (phaseRef.current === 'speaking' || phaseRef.current === 'paused') {
        // Wait for the previous utterance to stop before starting the next one.
        // Starting immediately can cancel the new utterance on iOS.
        void Speech.stop().then(speak).catch(speak);
      } else {
        speak();
      }
    },
    [speechLanguage, updatePhase],
  );

  const pauseSpeech = useCallback(async () => {
    if (Platform.OS === 'android') {
      // expo-speech does not expose pause on Android. Stopping is the closest
      // reliable fallback; resuming restarts this page from the top.
      updatePhase('paused');
      generationRef.current += 1;
      await Speech.stop().catch(() => undefined);
      return;
    }
    updatePhase('paused');
    try {
      await Speech.pause();
    } catch {
      generationRef.current += 1;
      await Speech.stop().catch(() => undefined);
    }
  }, [updatePhase]);

  const resumeSpeech = useCallback(async () => {
    if (Platform.OS === 'android') {
      startSpeech(pageText);
      return;
    }
    updatePhase('speaking');
    try {
      await Speech.resume();
    } catch {
      startSpeech(pageText);
    }
  }, [pageText, startSpeech, updatePhase]);

  const togglePlayback = useCallback(() => {
    if (phase === 'speaking') {
      activeRef.current = true;
      void pauseSpeech();
      return;
    }
    if (phase === 'paused') {
      activeRef.current = true;
      void resumeSpeech();
      return;
    }
    activeRef.current = true;
    startSpeech(pageText);
  }, [pageText, pauseSpeech, phase, resumeSpeech, startSpeech]);

  // A page/chapter turn while listening should follow the new page.
  useEffect(() => {
    if (!activeRef.current) {
      return;
    }
    if (phaseRef.current === 'speaking') {
      startSpeech(pageText);
    } else if (phaseRef.current === 'paused') {
      generationRef.current += 1;
      void Speech.stop().catch(() => undefined);
      activeRef.current = false;
      updatePhase('idle');
    }
  }, [pageKey, pageText, startSpeech, updatePhase]);

  useEffect(() => {
    return () => {
      generationRef.current += 1;
      activeRef.current = false;
      void Speech.stop().catch(() => undefined);
    };
  }, []);

  const accessibilityLabel =
    phase === 'speaking'
      ? '暂停听书'
      : phase === 'paused'
        ? '继续听书'
        : '开始听书';

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) + AUDIO_BUTTON_BOTTOM }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={togglePlayback}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        <Text style={styles.label}>听</Text>
      </Pressable>
    </View>
  );
}

function resolveSpeechLocale(language?: string | null): string {
  const value = language?.toLowerCase() ?? '';
  if (value.startsWith('zh')) {
    return 'zh-CN';
  }
  if (value.startsWith('en')) {
    return 'en-US';
  }
  return 'zh-CN';
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    right: 18,
    zIndex: 10,
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eadfd3',
    shadowColor: '#000000',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  label: {
    color: '#4d3a2c',
    fontSize: 22,
    fontWeight: '700',
  },
});

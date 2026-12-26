import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAudioPlaylist, useAudioPlaylistStatus, setAudioModeAsync } from 'expo-audio';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveAssetUrl } from '@/api/http';
import type { ChapterSummary } from '@/types/book';

const AUDIO_BOOK_IDS = new Set([
  2765,
  2769,
  2775,
  2776,
  2777,
  2780,
  2782,
  2783,
  2784,
  2785,
  2786,
  2787,
  2788,
  2789,
  2790,
  2791,
]);
const AUDIO_BUTTON_BOTTOM = 92;

export function isReaderAudioBook(bookId: number): boolean {
  return AUDIO_BOOK_IDS.has(bookId);
}

interface ReaderAudioButtonProps {
  bookId: number;
  bookTitle: string;
  coverUrl?: string;
  chapterIndex: number;
  chapters: ChapterSummary[];
  onChapterChange: (index: number) => void;
}

export function ReaderAudioButton({
  bookId,
  bookTitle,
  coverUrl,
  chapterIndex,
  chapters,
  onChapterChange,
}: ReaderAudioButtonProps) {
  const insets = useSafeAreaInsets();
  const sources = useMemo(
    () =>
      chapters.map((chapter, index) => ({
        uri:
          resolveAssetUrl(
            `/api/files/audio/${bookId}/chapter-${String(index).padStart(4, '0')}.mp3`,
          ) ?? '',
        name: chapter.title,
      })),
    [bookId, chapters],
  );
  const playlist = useAudioPlaylist({
    sources,
    loop: 'none',
    updateInterval: 500,
  });
  const status = useAudioPlaylistStatus(playlist);
  const pendingChapterRef = useRef<number | null>(null);
  const previousChapterRef = useRef<number | null>(null);
  const lockScreenActiveRef = useRef(false);

  const currentChapterTitle =
    chapters[status.currentIndex]?.title ?? chapters[chapterIndex]?.title ?? '听书';

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    return () => {
      playlist.pause();
      playlist.setActiveForLockScreen(false);
    };
  }, [playlist]);

  useEffect(() => {
    if (previousChapterRef.current === chapterIndex) {
      return;
    }
    previousChapterRef.current = chapterIndex;
    if (status.currentIndex === chapterIndex) {
      pendingChapterRef.current = null;
      return;
    }
    pendingChapterRef.current = chapterIndex;
    playlist.skipTo(chapterIndex);
  }, [chapterIndex, playlist, status.currentIndex]);

  useEffect(() => {
    if (pendingChapterRef.current !== null) {
      if (status.currentIndex === pendingChapterRef.current) {
        pendingChapterRef.current = null;
      }
      return;
    }
    if (status.currentIndex !== chapterIndex) {
      onChapterChange(status.currentIndex);
    }
  }, [chapterIndex, onChapterChange, status.currentIndex]);

  useEffect(() => {
    if (!lockScreenActiveRef.current) {
      return;
    }
    playlist.updateLockScreenMetadata({
      title: currentChapterTitle,
      artist: bookTitle,
      albumTitle: 'BookHub 听书',
      artworkUrl: resolveAssetUrl(coverUrl),
    });
  }, [bookTitle, coverUrl, currentChapterTitle, playlist]);

  const activateLockScreen = useCallback(() => {
    if (lockScreenActiveRef.current) {
      return;
    }
    lockScreenActiveRef.current = true;
    playlist.setActiveForLockScreen(
      true,
      {
        title: chapters[chapterIndex]?.title ?? '听书',
        artist: bookTitle,
        albumTitle: 'BookHub 听书',
        artworkUrl: resolveAssetUrl(coverUrl),
      },
      {
        showSeekForward: true,
        showSeekBackward: true,
        showNextTrack: true,
        showPreviousTrack: true,
      },
    );
  }, [bookTitle, chapterIndex, chapters, coverUrl, playlist]);

  const togglePlayback = useCallback(() => {
    if (status.playing) {
      playlist.pause();
      return;
    }
    if (status.currentIndex !== chapterIndex) {
      pendingChapterRef.current = chapterIndex;
      playlist.skipTo(chapterIndex);
    }
    activateLockScreen();
    const atEnd =
      status.duration > 0 && status.currentTime >= Math.max(0, status.duration - 0.25);
    if (atEnd) {
      playlist.skipTo(status.currentIndex);
    }
    playlist.play();
  }, [activateLockScreen, chapterIndex, playlist, status.currentIndex, status.currentTime, status.duration, status.playing]);

  const accessibilityLabel = status.playing
    ? '暂停听书'
    : status.currentTime > 0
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
    backgroundColor: '#e5e7eb',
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
    color: '#334155',
    fontSize: 22,
    fontWeight: '700',
  },
});

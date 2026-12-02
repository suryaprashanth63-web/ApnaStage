import {
  AudioPlayer,
  createAudioPlayer,
  setAudioModeAsync,
  setIsAudioActiveAsync,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-native';
import { RawDrop } from '@/types/database';

export function isDirectAudioUrl(url?: string | null): boolean {
  if (!url) return false;
  const lower = url.toLowerCase().trim();
  return (
    /\.(mp3|m4a|wav|aac|ogg|flac|opus|3gp|webm)(\?|#|$)/i.test(lower) ||
    lower.includes('/tracks_') ||
    lower.includes('/drop_audio_')
  );
}

interface PlayerContextValue {
  currentDrop: RawDrop | null;
  isPlaying: boolean;
  isBuffering: boolean;
  progress: number;
  expanded: boolean;
  playDrop: (drop: RawDrop) => void;
  playCustomAudio: (opts: {
    id: string;
    title: string;
    artistName: string;
    audioUrl: string;
    city?: string;
  }) => void;
  togglePlay: () => void;
  openExpanded: () => void;
  closeExpanded: () => void;
  dismissPlayer: () => void;
  syncDropHypes: (dropId: string, hypesCount: number) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentDrop, setCurrentDrop] = useState<RawDrop | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [progress, setProgress] = useState(0.12);
  const [expanded, setExpanded] = useState(false);

  const playerRef = useRef<AudioPlayer | null>(null);
  const statusSubRef = useRef<{ remove: () => void } | null>(null);
  const usingRealAudioRef = useRef(false);
  const playbackRunIdRef = useRef(0);

  const releasePlayer = () => {
    if (statusSubRef.current) {
      try {
        statusSubRef.current.remove();
      } catch {
        // ignore listener cleanup
      }
      statusSubRef.current = null;
    }
    if (playerRef.current) {
      try {
        playerRef.current.pause();
        playerRef.current.release();
      } catch {
        // ignore release cleanup
      }
      playerRef.current = null;
    }
    usingRealAudioRef.current = false;
    setIsBuffering(false);
  };

  useEffect(() => {
    return () => releasePlayer();
  }, []);

  useEffect(() => {
    if (!isPlaying || !currentDrop || usingRealAudioRef.current) return;
    const id = setInterval(() => {
      setProgress((p) => (p >= 1 ? 0 : Number((p + 0.025).toFixed(3))));
    }, 300);
    return () => clearInterval(id);
  }, [isPlaying, currentDrop]);

  const attachNativePlayer = (
    uri: string,
    runId: number,
    allowLocalDownloadFallback: boolean,
    originalRemoteUrl: string
  ) => {
    const player = createAudioPlayer({ uri }, { updateInterval: 250 });
    player.muted = false;
    player.volume = 1.0;
    playerRef.current = player;
    usingRealAudioRef.current = true;
    setIsBuffering(true);

    statusSubRef.current = player.addListener('playbackStatusUpdate', (status) => {
      if (playbackRunIdRef.current !== runId) return;

      if (status.error) {
        if (allowLocalDownloadFallback && /^https?:\/\//i.test(originalRemoteUrl)) {
          releasePlayer();
          setIsBuffering(true);
          const extMatch = originalRemoteUrl.match(/\.(mp3|m4a|wav|aac|ogg|flac)/i);
          const ext = extMatch ? extMatch[1].toLowerCase() : 'mp3';
          const cacheFile = new File(Paths.cache, `play_${runId}.${ext}`);
          File.downloadFileAsync(originalRemoteUrl, cacheFile, { idempotent: true })
            .then((downloaded) => {
              if (playbackRunIdRef.current !== runId) return;
              attachNativePlayer(downloaded.uri, runId, false, originalRemoteUrl);
            })
            .catch(() => {
              if (playbackRunIdRef.current !== runId) return;
              releasePlayer();
              setIsPlaying(false);
              setIsBuffering(false);
              Alert.alert(
                'Playback Error',
                'Could not play this audio file on device. Check file format or internet connection.'
              );
            });
          return;
        }

        releasePlayer();
        setIsPlaying(false);
        Alert.alert('Playback Error', String(status.error));
        return;
      }

      setIsBuffering(Boolean(status.isBuffering && !status.isLoaded));

      if (status.duration > 0) {
        setProgress(Math.min(1, status.currentTime / status.duration));
      }

      if (status.didJustFinish) {
        setIsPlaying(false);
        setProgress(0);
        try {
          player.seekTo(0);
        } catch {
          // ignore seek reset
        }
      } else if (status.isLoaded) {
        setIsPlaying(Boolean(status.playing));
      }
    });

    player.play();
    setIsPlaying(true);
  };

  const startPlaybackForDrop = async (drop: RawDrop) => {
    const runId = ++playbackRunIdRef.current;
    releasePlayer();
    setCurrentDrop(drop);
    setProgress(0.02);

    if (isDirectAudioUrl(drop.media_url) && drop.media_url) {
      try {
        await setIsAudioActiveAsync(true);
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
          shouldPlayInBackground: false,
          interruptionMode: 'doNotMix',
          shouldRouteThroughEarpiece: false,
        });
        if (playbackRunIdRef.current !== runId) return;
        attachNativePlayer(drop.media_url, runId, true, drop.media_url);
        return;
      } catch (err) {
        console.warn('Native audio playback error:', err);
        releasePlayer();
        setIsPlaying(false);
        Alert.alert(
          'Audio Error',
          err instanceof Error ? err.message : 'Unable to start audio playback.'
        );
        return;
      }
    }

    setIsPlaying(true);
  };

  const playDrop = (drop: RawDrop) => {
    if (currentDrop?.id === drop.id) {
      togglePlay();
      return;
    }
    startPlaybackForDrop(drop);
  };

  const playCustomAudio = (opts: {
    id: string;
    title: string;
    artistName: string;
    audioUrl: string;
    city?: string;
  }) => {
    playDrop({
      id: opts.id,
      artist_id: null,
      user_id: null,
      artist_name: opts.artistName,
      drop_type: 'vocal',
      title: opts.title,
      neighborhood: 'Studio Showcase',
      city: opts.city || 'ApnaStage',
      description: 'Recorded audio track uploaded on ApnaStage.',
      media_url: opts.audioUrl,
      hypes_count: 0,
      created_at: new Date().toISOString(),
    });
  };

  const togglePlay = () => {
    if (!currentDrop) return;
    setIsPlaying((prev) => {
      const next = !prev;
      if (usingRealAudioRef.current && playerRef.current) {
        try {
          if (next) {
            const dur = playerRef.current.duration;
            const cur = playerRef.current.currentTime;
            if (dur > 0 && cur >= dur - 0.3) {
              playerRef.current.seekTo(0);
            }
            playerRef.current.play();
          } else {
            playerRef.current.pause();
          }
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const dismissPlayer = () => {
    playbackRunIdRef.current += 1;
    releasePlayer();
    setIsPlaying(false);
    setExpanded(false);
    setCurrentDrop(null);
  };

  const syncDropHypes = (dropId: string, hypesCount: number) => {
    setCurrentDrop((prev) =>
      prev && prev.id === dropId ? { ...prev, hypes_count: hypesCount } : prev
    );
  };

  return (
    <PlayerContext.Provider
      value={{
        currentDrop,
        isPlaying,
        isBuffering,
        progress,
        expanded,
        playDrop,
        playCustomAudio,
        togglePlay,
        openExpanded: () => setExpanded(true),
        closeExpanded: () => setExpanded(false),
        dismissPlayer,
        syncDropHypes,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error('usePlayer must be used inside PlayerProvider');
  }
  return ctx;
}

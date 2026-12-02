
import { create } from "zustand";
import type { RepeatMode, Track } from "../types/music";
import { useLibraryStore } from "./libraryStore";

interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  loadError: boolean;
  retryKey: number;
  currentTime: number;
  duration: number;
  seekKey: number;
  isLoaded: boolean;
  volume: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;

  setTrack: (track: Track) => void;
  setPlaying: (playing: boolean) => void;
  setLoadError: (failed: boolean) => void;
  retryTrack: () => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setLoaded: (loaded: boolean) => void;
  seekTo: (time: number) => void;
  togglePlay: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  setVolume: (volume: number) => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  currentTrack: null,
  isPlaying: false,
  loadError: false,
  retryKey: 0,
  currentTime: 0,
  duration: 0,
  seekKey: 0,
  isLoaded: false,
  volume: 70,
  isShuffle: false,
  repeatMode: "off",

  setTrack: (track) =>
    {
      set((state) => ({
        currentTrack: { ...track },
        isPlaying: true,
        loadError: false,
        currentTime: 0,
        duration: track.duration,
        seekKey: state.seekKey + 1,
        isLoaded: false,
      }));
      useLibraryStore.getState().recordPlay(track);
    },

  setPlaying: (isPlaying) => set({ isPlaying }),

  setLoadError: (loadError) => set({ loadError }),

  retryTrack: () => set((state) => ({
    isPlaying: true,
    loadError: false,
    retryKey: state.retryKey + 1,
    isLoaded: false,
  })),

  setCurrentTime: (currentTime) => set({ currentTime }),

  setDuration: (duration) => set({ duration }),

  setLoaded: (isLoaded) => set({ isLoaded }),

  seekTo: (currentTime) => set((state) => ({
    currentTime,
    seekKey: state.seekKey + 1,
  })),

  togglePlay: () =>
    set((state) => ({
      isPlaying: !state.isPlaying,
    })),

  toggleShuffle: () =>
    set((state) => ({
      isShuffle: !state.isShuffle,
    })),

  toggleRepeat: () =>
    set((state) => ({
      repeatMode:
        state.repeatMode === "off"
          ? "all"
          : state.repeatMode === "all"
            ? "one"
            : "off",
    })),

  setVolume: (volume) => set({ volume }),
}));

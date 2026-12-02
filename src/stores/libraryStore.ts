
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Playlist, Track } from "../types/music";
import { checkMusicFolderAccess, scanMusicFolder } from "../services/musicScanner";

const normalizePath = (path: string) => path.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
const pathIsInside = (path: string, folder: string) => {
  const normalizedPath = normalizePath(path);
  const normalizedFolder = normalizePath(folder);
  return normalizedPath === normalizedFolder || normalizedPath.startsWith(`${normalizedFolder}/`);
};

interface LibraryState {
  tracks: Track[];
  folders: string[];
  favoriteIds: string[];
  history: Track[];
  playlists: Playlist[];
  isScanning: boolean;
  scanProgress: number;
  error: string | null;
  verifyFolderAccess: () => Promise<void>;

  addFolder: (folder: string) => Promise<void>;
  removeFolder: (folder: string) => void;
  addTracks: (tracks: Track[]) => void;
  removeTrack: (id: string) => void;
  toggleFavorite: (id: string) => void;
  recordPlay: (track: Track) => void;
  createPlaylist: (name: string) => void;
  importPlaylist: (folder: string, name: string, cover: string | undefined, tracks: Track[]) => string;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  setPlaylistCover: (playlistId: string, cover: string | undefined) => void;
}

export const useLibraryStore = create<LibraryState>()(persist((set, get) => ({
  tracks: [],
  folders: [],
  favoriteIds: [],
  history: [],
  playlists: [],
  isScanning: false,
  scanProgress: 0,
  error: null,

  verifyFolderAccess: async () => {
    const folders = get().folders;
    if (!folders.length) return;
    const checks = await Promise.all(folders.map(async (folder) => {
      try {
        await checkMusicFolderAccess(folder);
        return null;
      } catch {
        return folder;
      }
    }));
    const unavailable = checks.filter((folder): folder is string => folder !== null);
    set({
      error: unavailable.length
        ? "Нет доступа к музыкальной папке. Выбери её ещё раз — доступ сохранится для следующих запусков."
        : null,
    });
  },

  addFolder: async (folder) => {
    set({
      isScanning: true,
      scanProgress: 0,
      error: null,
    });

    try {
      const tracks = await scanMusicFolder(folder, (count) => {
        set({ scanProgress: count });
      });

      const state = get();
      const sameFolder = (item: string) => normalizePath(item) === normalizePath(folder);
      const otherFolders = state.folders.filter((item) => !sameFolder(item));
      const tracksOutsideFolder = state.tracks.filter((track) =>
        !pathIsInside(track.path, folder) || otherFolders.some((root) => pathIsInside(track.path, root))
      );
      const uniqueTracks = tracks.filter((track) =>
        !tracksOutsideFolder.some((item) => normalizePath(item.path) === normalizePath(track.path))
      );

      set({
        tracks: [...tracksOutsideFolder, ...uniqueTracks],
        folders: state.folders.some(sameFolder) ? state.folders : [...state.folders, folder],
        isScanning: false,
        error: null,
      });
    } catch (error) {
      console.error("Ошибка сканирования:", error);

      set({
        isScanning: false,
        error: "Не удалось прочитать папку. Выбери её ещё раз, чтобы восстановить доступ.",
      });
    }
  },

  removeFolder: (folder) => {
    const remainingFolders = get().folders.filter(
      (item) => normalizePath(item) !== normalizePath(folder)
    );

    const remainingTracks = get().tracks.filter(
      (track) => !pathIsInside(track.path, folder)
    );

    set({
      folders: remainingFolders,
      tracks: remainingTracks,
      favoriteIds: get().favoriteIds.filter((id) => remainingTracks.some((track) => track.id === id)),
      history: get().history.filter((track) => remainingTracks.some((item) => item.id === track.id)),
      playlists: get().playlists.map((playlist) => ({
        ...playlist,
        trackIds: playlist.trackIds.filter((id) => remainingTracks.some((track) => track.id === id)),
      })),
    });
  },

  addTracks: (tracks) => {
    const existing = get().tracks;

    const unique = tracks.filter(
      (track) =>
        !existing.some((item) => item.path === track.path)
    );

    set({ tracks: [...existing, ...unique] });
  },

  removeTrack: (id) => {
    set({
      tracks: get().tracks.filter((track) => track.id !== id),
      favoriteIds: get().favoriteIds.filter((favoriteId) => favoriteId !== id),
      history: get().history.filter((track) => track.id !== id),
      playlists: get().playlists.map((playlist) => ({
        ...playlist,
        trackIds: playlist.trackIds.filter((trackId) => trackId !== id),
      })),
    });
  },

  toggleFavorite: (id) => set((state) => ({
    favoriteIds: state.favoriteIds.includes(id)
      ? state.favoriteIds.filter((favoriteId) => favoriteId !== id)
      : [...state.favoriteIds, id],
  })),

  recordPlay: (track) => set((state) => ({
    history: [track, ...state.history.filter((item) => item.id !== track.id)].slice(0, 100),
  })),

  createPlaylist: (name) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    set((state) => ({
      playlists: [...state.playlists, {
        id: crypto.randomUUID(),
        name: trimmedName,
        trackIds: [],
        createdAt: Date.now(),
      }],
    }));
  },

  importPlaylist: (folder, name, cover, tracks) => {
    const id = crypto.randomUUID();
    const trimmedName = name.trim();
    set((state) => ({
      tracks: [...state.tracks, ...tracks.filter((track) => !state.tracks.some((existing) => existing.path === track.path))],
      folders: [...state.folders, folder],
      playlists: [...state.playlists, {
        id,
        name: trimmedName,
        cover,
        trackIds: tracks.map((track) => track.id),
        createdAt: Date.now(),
      }],
    }));
    return id;
  },

  deletePlaylist: (id) => set((state) => ({
    playlists: state.playlists.filter((playlist) => playlist.id !== id),
  })),

  renamePlaylist: (id, name) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    set((state) => ({ playlists: state.playlists.map((playlist) => playlist.id === id ? { ...playlist, name: trimmedName } : playlist) }));
  },

  addTrackToPlaylist: (playlistId, trackId) => set((state) => ({
    playlists: state.playlists.map((playlist) => playlist.id !== playlistId || playlist.trackIds.includes(trackId)
      ? playlist
      : { ...playlist, trackIds: [...playlist.trackIds, trackId] }),
  })),

  removeTrackFromPlaylist: (playlistId, trackId) => set((state) => ({
    playlists: state.playlists.map((playlist) => playlist.id !== playlistId
      ? playlist
      : { ...playlist, trackIds: playlist.trackIds.filter((id) => id !== trackId) }),
  })),

  setPlaylistCover: (playlistId, cover) => set((state) => ({
    playlists: state.playlists.map((playlist) => playlist.id === playlistId
      ? { ...playlist, cover }
      : playlist),
  })),
}), {
  name: "dot-music-library",
  partialize: (state) => ({
    tracks: state.tracks,
    folders: state.folders,
    favoriteIds: state.favoriteIds,
    history: state.history,
    playlists: state.playlists,
  }),
}));

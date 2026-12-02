
export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  path: string;
  cover?: string;
  addedAt: number;
  format?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  cover?: string;
  trackIds: string[];
  createdAt: number;
}

export type RepeatMode = "off" | "all" | "one";

export type Page =
  | "home"
  | "library"
  | "playlists"
  | "favorites"
  | "recent"
  | "settings";

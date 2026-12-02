
import { readDir, readFile } from "@tauri-apps/plugin-fs";
import { join } from "@tauri-apps/api/path";
import { parseBlob } from "music-metadata";

import type { Track } from "../types/music";

const SUPPORTED_FORMATS = [
  "mp3",
  "wav",
  "flac",
  "ogg",
  "m4a",
  "aac",
  "opus",
];

function getExtension(filename: string): string {
  return filename.split(".").pop()?.toLowerCase() ?? "";
}

function getMimeType(format: string): string {
  const types: Record<string, string> = {
    mp3: "audio/mpeg",
    wav: "audio/wav",
    flac: "audio/flac",
    ogg: "audio/ogg",
    m4a: "audio/mp4",
    aac: "audio/aac",
    opus: "audio/ogg",
  };

  return types[format] ?? "application/octet-stream";
}

function createCoverDataUrl(
  picture?: {
    data: Uint8Array;
    format: string;
  }
): string | undefined {
  if (!picture) return undefined;

  const bytes = picture.data;
  let binary = "";

  const chunkSize = 8192;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return `data:${picture.format};base64,${btoa(binary)}`;
}

async function readTrack(path: string): Promise<Track> {
  const filename = path.split(/[\\/]/).pop() ?? "Unknown track";
  const format = getExtension(filename);

  try {
    const bytes = await readFile(path);

    const blob = new Blob(
      [bytes.slice().buffer as ArrayBuffer],
      { type: getMimeType(format) }
    );

    const metadata = await parseBlob(blob);
    const common = metadata.common;

    return {
      id: path,
      title: common.title || filename.replace(/\.[^.]+$/, ""),
      artist: common.artist || "Неизвестный исполнитель",
      album: common.album || "Неизвестный альбом",
      duration: Math.floor(metadata.format.duration ?? 0),
      path,
      cover: createCoverDataUrl(common.picture?.[0]),
      addedAt: Date.now(),
      format,
    };
  } catch (error) {
    console.error(`Ошибка чтения файла ${filename}:`, error);

    return {
      id: path,
      title: filename.replace(/\.[^.]+$/, ""),
      artist: "Неизвестный исполнитель",
      album: "Неизвестный альбом",
      duration: 0,
      path,
      addedAt: Date.now(),
      format,
    };
  }
}

async function scanDirectory(
  directory: string,
  result: Track[],
  onProgress?: (count: number) => void
): Promise<void> {
  const entries = await readDir(directory);

  for (const entry of entries) {
    const fullPath = await join(directory, entry.name);

    if (entry.isDirectory) {
      await scanDirectory(fullPath, result, onProgress);
      continue;
    }

    if (!entry.isFile) continue;

    const extension = getExtension(entry.name);

    if (!SUPPORTED_FORMATS.includes(extension)) continue;

    const track = await readTrack(fullPath);

    result.push(track);
    onProgress?.(result.length);
  }
}

export async function scanMusicFolder(
  directory: string,
  onProgress?: (count: number) => void
): Promise<Track[]> {
  const tracks: Track[] = [];

  await scanDirectory(directory, tracks, onProgress);

  return tracks;
}

export async function checkMusicFolderAccess(directory: string): Promise<void> {
  await readDir(directory);
}

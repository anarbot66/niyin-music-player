export interface PlaylistArchiveTrack {
  title: string;
  artist: string;
  album: string;
  duration: number;
  format: string;
  cover?: string;
  file: string;
}

export interface PlaylistArchiveManifest {
  version: 1;
  name: string;
  cover?: string;
  tracks: PlaylistArchiveTrack[];
}

export interface PlaylistArchiveFile {
  name: string;
  data: Uint8Array;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const supportedFormats = new Set(["mp3", "wav", "flac", "ogg", "m4a", "aac", "opus"]);
const crcTable = new Uint32Array(256);

for (let index = 0; index < crcTable.length; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  crcTable[index] = value >>> 0;
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function createZip(files: PlaylistArchiveFile[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const directoryParts: Uint8Array[] = [];
  let localOffset = 0;
  let directorySize = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const checksum = crc32(file.data);
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, file.data.length, true);
    localView.setUint32(22, file.data.length, true);
    localView.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);
    localParts.push(localHeader, file.data);

    const directoryHeader = new Uint8Array(46 + nameBytes.length);
    const directoryView = new DataView(directoryHeader.buffer);
    directoryView.setUint32(0, 0x02014b50, true);
    directoryView.setUint16(4, 20, true);
    directoryView.setUint16(6, 20, true);
    directoryView.setUint16(8, 0x0800, true);
    directoryView.setUint16(10, 0, true);
    directoryView.setUint32(16, checksum, true);
    directoryView.setUint32(20, file.data.length, true);
    directoryView.setUint32(24, file.data.length, true);
    directoryView.setUint16(28, nameBytes.length, true);
    directoryView.setUint32(42, localOffset, true);
    directoryHeader.set(nameBytes, 46);
    directoryParts.push(directoryHeader);

    localOffset += localHeader.length + file.data.length;
    directorySize += directoryHeader.length;
  }

  if (files.length > 0xffff || localOffset > 0xffffffff || directorySize > 0xffffffff) {
    throw new Error("Плейлист слишком большой для архива.");
  }

  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, directorySize, true);
  endView.setUint32(16, localOffset, true);

  const output = new Uint8Array(localOffset + directorySize + endRecord.length);
  let offset = 0;
  for (const part of [...localParts, ...directoryParts, endRecord]) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function parseManifest(data: Uint8Array): PlaylistArchiveManifest {
  const value: unknown = JSON.parse(decoder.decode(data));
  if (!value || typeof value !== "object") throw new Error("Архив не содержит плейлист.");
  const manifest = value as Partial<PlaylistArchiveManifest>;
  if (manifest.version !== 1 || typeof manifest.name !== "string" || !Array.isArray(manifest.tracks)) {
    throw new Error("Формат плейлиста не поддерживается.");
  }
  if (!manifest.name.trim() || manifest.name.length > 120 || manifest.tracks.length > 10000) {
    throw new Error("В архиве указаны некорректные данные плейлиста.");
  }
  if (manifest.cover !== undefined && (typeof manifest.cover !== "string" || !manifest.cover.startsWith("data:image/"))) {
    throw new Error("Обложка в архиве имеет неподдерживаемый формат.");
  }

  const trackFiles = new Set<string>();
  for (const track of manifest.tracks) {
    if (!track || typeof track !== "object" ||
      typeof track.title !== "string" || typeof track.artist !== "string" ||
      typeof track.album !== "string" || typeof track.format !== "string" ||
      !supportedFormats.has(track.format.toLowerCase()) ||
      !Number.isFinite(track.duration) ||
      typeof track.file !== "string" || !/^tracks\/[0-9]{4,}-[a-zA-Z0-9._-]+$/.test(track.file)) {
      throw new Error("В архиве есть некорректная запись трека.");
    }
    if (trackFiles.has(track.file)) throw new Error("Архив содержит повторяющиеся файлы треков.");
    trackFiles.add(track.file);
    if (track.cover !== undefined && (typeof track.cover !== "string" || !track.cover.startsWith("data:image/"))) {
      throw new Error("Обложка одного из треков имеет неподдерживаемый формат.");
    }
  }
  return manifest as PlaylistArchiveManifest;
}

export function createPlaylistArchive(
  manifest: PlaylistArchiveManifest,
  tracks: PlaylistArchiveFile[],
): Uint8Array {
  const manifestFile: PlaylistArchiveFile = {
    name: "playlist.json",
    data: encoder.encode(JSON.stringify(manifest)),
  };
  return createZip([manifestFile, ...tracks]);
}

export function readPlaylistArchive(data: Uint8Array): {
  manifest: PlaylistArchiveManifest;
  files: Map<string, Uint8Array>;
} {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const searchStart = Math.max(0, data.length - 0xffff - 22);
  let endOffset = -1;
  for (let offset = data.length - 22; offset >= searchStart; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      endOffset = offset;
      break;
    }
  }
  if (endOffset < 0) throw new Error("Не удалось прочитать архив плейлиста.");

  const entryCount = view.getUint16(endOffset + 10, true);
  const directoryOffset = view.getUint32(endOffset + 16, true);
  const files = new Map<string, Uint8Array>();
  let cursor = directoryOffset;

  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > data.length || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error("Архив повреждён.");
    }
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(data.subarray(cursor + 46, cursor + 46 + nameLength));
    cursor += 46 + nameLength + extraLength + commentLength;

    if (name !== "playlist.json" && !/^tracks\/[0-9]{4,}-[a-zA-Z0-9._-]+$/.test(name)) continue;
    if (method !== 0 || compressedSize !== uncompressedSize) {
      throw new Error("Архив использует неподдерживаемое сжатие.");
    }
    if (localOffset + 30 > data.length || view.getUint32(localOffset, true) !== 0x04034b50) {
      throw new Error("Архив повреждён.");
    }
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const contentOffset = localOffset + 30 + localNameLength + localExtraLength;
    if (contentOffset + uncompressedSize > data.length) throw new Error("Архив повреждён.");
    const contents = data.slice(contentOffset, contentOffset + uncompressedSize);
    if (crc32(contents) !== view.getUint32(cursor - (46 + nameLength + extraLength + commentLength) + 16, true)) {
      throw new Error("Архив повреждён: контрольная сумма файла не совпадает.");
    }
    files.set(name, contents);
  }

  const manifestBytes = files.get("playlist.json");
  if (!manifestBytes) throw new Error("В архиве не найден плейлист.");
  const manifest = parseManifest(manifestBytes);
  for (const track of manifest.tracks) {
    if (!files.has(track.file)) throw new Error(`В архиве отсутствует файл трека «${track.title}».`);
  }
  return { manifest, files };
}

import { useState, type CSSProperties } from "react";
import { ArrowLeft, ImagePlus, ListMusic, Plus, Trash2, Pencil, Check, X, Share2, FolderInput, LoaderCircle } from "lucide-react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { mkdir, readFile, writeFile } from "@tauri-apps/plugin-fs";
import { appLocalDataDir, join } from "@tauri-apps/api/path";
import { AnimatePresence, motion } from "motion/react";
import TrackItem from "../components/TrackItem";
import { useLibraryStore } from "../stores/libraryStore";
import { createPlaylistArchive, readPlaylistArchive, type PlaylistArchiveTrack } from "../services/playlistArchive";
import type { Track } from "../types/music";

interface PlaylistsProps {
  initialPlaylistId?: string | null;
}

export default function Playlists({ initialPlaylistId }: PlaylistsProps) {
  const [name, setName] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initialPlaylistId ?? null);
  const [editingName, setEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");
  const playlists = useLibraryStore((state) => state.playlists);
  const tracks = useLibraryStore((state) => state.tracks);
  const createPlaylist = useLibraryStore((state) => state.createPlaylist);
  const deletePlaylist = useLibraryStore((state) => state.deletePlaylist);
  const renamePlaylist = useLibraryStore((state) => state.renamePlaylist);
  const removeTrackFromPlaylist = useLibraryStore((state) => state.removeTrackFromPlaylist);
  const setPlaylistCover = useLibraryStore((state) => state.setPlaylistCover);
  const importPlaylist = useLibraryStore((state) => state.importPlaylist);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const selected = playlists.find((playlist) => playlist.id === selectedId);
  const playlistTracks = selected
    ? selected.trackIds.map((id) => tracks.find((track) => track.id === id)).filter((track) => track !== undefined)
    : [];

  const handleCreate = () => {
    if (!name.trim()) return;
    createPlaylist(name);
    setName("");
  };

  const handleSharePlaylist = async () => {
    if (!selected) return;
    setCoverError(null);
    setIsSharing(true);
    try {
      const archiveTracks: PlaylistArchiveTrack[] = [];
      const audioFiles: { name: string; data: Uint8Array }[] = [];
      if (playlistTracks.length !== selected.trackIds.length) {
        throw new Error("В плейлисте есть треки, которых нет в библиотеке. Обнови список и попробуй снова.");
      }
      for (const [index, track] of playlistTracks.entries()) {
        const sourceName = track.path.split(/[\\/]/).pop() || `track.${track.format || "audio"}`;
        const safeName = sourceName.replace(/[^a-zA-Z0-9._-]+/g, "_");
        const archiveName = `tracks/${String(index).padStart(4, "0")}-${safeName}`;
        archiveTracks.push({
          title: track.title,
          artist: track.artist,
          album: track.album,
          duration: track.duration,
          format: track.format || sourceName.split(".").pop()?.toLowerCase() || "audio",
          cover: track.cover,
          file: archiveName,
        });
        audioFiles.push({ name: archiveName, data: await readFile(track.path) });
      }

      const archive = createPlaylistArchive({
        version: 1,
        name: selected.name,
        cover: selected.cover,
        tracks: archiveTracks,
      }, audioFiles);
      const safePlaylistName = selected.name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").trim() || "Playlist";
      const target = await save({
        title: "Поделиться плейлистом",
        defaultPath: `${safePlaylistName}.niyin`,
        filters: [{ name: "Плейлист Niyin Music", extensions: ["niyin"] }],
      });
      if (!target) return;
      await writeFile(target.toLowerCase().endsWith(".niyin") ? target : `${target}.niyin`, archive);
    } catch (error) {
      console.error("Не удалось экспортировать плейлист:", error);
      setCoverError("Не получилось собрать архив. Проверь доступ к аудиофайлам и попробуй ещё раз.");
    } finally {
      setIsSharing(false);
    }
  };

  const handleImportPlaylist = async () => {
    setCoverError(null);
    setIsImporting(true);
    let stage = "Не удалось прочитать архив";
    try {
      const archivePath = await open({
        multiple: false,
        title: "Импортировать плейлист Niyin Music",
        filters: [{ name: "Плейлист Niyin Music", extensions: ["niyin"] }],
      });
      if (typeof archivePath !== "string") return;

      const { manifest, files } = readPlaylistArchive(await readFile(archivePath));
      stage = "Не удалось сохранить треки в хранилище Niyin Music";

      const safePlaylistName = manifest.name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").trim() || "Playlist";
      const appData = await appLocalDataDir();
      const folder = await join(appData, "Imported Playlists", `Niyin Music - ${safePlaylistName} - ${crypto.randomUUID().slice(0, 8)}`);
      await mkdir(folder, { recursive: true });
      const importedTracks: Track[] = [];

      for (const item of manifest.tracks) {
        const fileData = files.get(item.file);
        if (!fileData) throw new Error(`В архиве отсутствует файл «${item.title}».`);
        const relativeFile = item.file.replace(/^tracks\//, "");
        const trackPath = await join(folder, relativeFile);
        await writeFile(trackPath, fileData);
        importedTracks.push({
          id: trackPath,
          path: trackPath,
          title: item.title,
          artist: item.artist,
          album: item.album,
          duration: item.duration,
          format: item.format,
          cover: item.cover,
          addedAt: Date.now(),
        });
      }

      stage = "Не удалось добавить плейлист в библиотеку";
      const importedId = importPlaylist(folder, manifest.name, manifest.cover, importedTracks);
      setSelectedId(importedId);
    } catch (error) {
      console.error("Не удалось импортировать плейлист:", error);
      const details = error instanceof Error ? error.message : typeof error === "string" ? error : JSON.stringify(error);
      setCoverError(`${stage}${details && details !== "{}" ? `: ${details}` : ". Проверь файл и повтори попытку."}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleChooseCover = async (playlistId: string) => {
    setCoverError(null);
    const selected = await open({
      multiple: false,
      title: "Выбери обложку плейлиста",
      filters: [{ name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp"] }],
    });
    if (typeof selected !== "string") return;

    try {
      const bytes = await readFile(selected);
      const extension = selected.split(".").pop()?.toLowerCase();
      const mime = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
      const blob = new Blob([bytes.slice().buffer as ArrayBuffer], { type: mime });
      const objectUrl = URL.createObjectURL(blob);
      try {
        const image = new Image();
        image.src = objectUrl;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Не удалось обработать изображение");
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 512, 512);
        setPlaylistCover(playlistId, canvas.toDataURL("image/jpeg", 0.84));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch (error) {
      console.error("Не удалось установить обложку:", error);
      setCoverError("Не получилось открыть это изображение. Попробуй другой файл.");
    }
  };

  return (
    <div className="page-content playlist-page">
      {selected?.cover && (
        <div
          className="playlist-page-backdrop"
          style={{ "--playlist-cover": `url("${selected.cover}")` } as CSSProperties}
          aria-hidden="true"
        />
      )}
      <div className="page-header">
        <div>
          {selected ? (
            <button className="text-button playlist-back" onClick={() => setSelectedId(null)}>
              <ArrowLeft size={15} /> Все плейлисты
            </button>
          ) : <span className="eyebrow">ТВОИ ПОДБОРКИ</span>}
          <h1>{selected?.name ?? "Плейлисты"}<span className="accent">.</span></h1>
          <p>{selected ? `${playlistTracks.length} треков` : "Музыка под любое настроение."}</p>
        </div>
        {selected ? (
          <div className="playlist-header-actions">
            <button className="secondary-button" onClick={() => void handleSharePlaylist()} disabled={isSharing}>
              {isSharing ? <LoaderCircle size={16} className="spin" /> : <Share2 size={16} />}
              {isSharing ? "Собираю архив…" : "Поделиться"}
            </button>
            <button className="secondary-button" onClick={() => handleChooseCover(selected.id)}>
              <ImagePlus size={16} /> Обложка
            </button>
            <button className="secondary-button" onClick={() => { setEditedName(selected.name); setEditingName(true); }}>
              <Pencil size={15} /> Переименовать
            </button>
            <button className="secondary-button" onClick={() => {
              deletePlaylist(selected.id);
              setSelectedId(null);
            }}>
              <Trash2 size={16} /> Удалить плейлист
            </button>
          </div>
        ) : (
          <div className="playlist-header-actions">
            <button className="secondary-button" onClick={() => void handleImportPlaylist()} disabled={isImporting}>
              {isImporting ? <LoaderCircle size={16} className="spin" /> : <FolderInput size={16} />}
              {isImporting ? "Импортирую…" : "Импортировать"}
            </button>
          </div>
        )}
      </div>

      {coverError && <div className="error-message">{coverError}</div>}

      <AnimatePresence mode="wait" initial={false}>
      {selected ? (
        <motion.div
          className="playlist-view-transition"
          key="playlist-detail"
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -18 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
        <div className="playlist-cover-hero">
          {selected.cover ? <img src={selected.cover} alt={`Обложка: ${selected.name}`} /> : <ListMusic size={30} />}
        </div>
        {editingName && (
          <form className="playlist-rename" onSubmit={(event) => { event.preventDefault(); renamePlaylist(selected.id, editedName); setEditingName(false); }}>
            <input autoFocus value={editedName} onChange={(event) => setEditedName(event.target.value)} aria-label="Новое название плейлиста" maxLength={60} />
            <button className="icon-button" type="submit" title="Сохранить" disabled={!editedName.trim()}><Check size={17} /></button>
            <button className="icon-button" type="button" title="Отмена" onClick={() => setEditingName(false)}><X size={17} /></button>
          </form>
        )}
        {playlistTracks.length > 0 ? (
          <div className="track-list">
            {playlistTracks.map((track, index) => (
              <TrackItem
                key={track.id}
                track={track}
                index={index}
                onRemoveFromPlaylist={() => removeTrackFromPlaylist(selected.id, track.id)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <ListMusic size={28} />
            <h3>В плейлисте пока нет треков</h3>
            <p>Открой «Мою музыку» и нажми кнопку списка рядом с композицией.</p>
          </div>
        )}
        </motion.div>
      ) : (
        <motion.div
          className="playlist-view-transition"
          key="playlist-list"
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 18 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <form className="playlist-create" onSubmit={(event) => { event.preventDefault(); handleCreate(); }}>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Название нового плейлиста"
              aria-label="Название нового плейлиста"
              maxLength={60}
            />
            <button className="primary-button" type="submit" disabled={!name.trim()}>
              <Plus size={17} /> Создать плейлист
            </button>
          </form>
          {playlists.length ? (
            <div className="playlist-grid">
              {playlists.map((playlist) => (
                <motion.button
                  className="playlist-card"
                  key={playlist.id}
                  onClick={() => setSelectedId(playlist.id)}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span className="playlist-card-cover">
                    {playlist.cover ? <img src={playlist.cover} alt="" /> : <ListMusic size={25} />}
                  </span>
                  <strong>{playlist.name}</strong>
                  <span>{playlist.trackIds.length} треков</span>
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="empty-playlists">
              <div className="empty-icon"><ListMusic size={28} /></div>
              <h3>Пока здесь пусто</h3>
              <p>Создай плейлист, а затем добавляй в него композиции из библиотеки.</p>
            </div>
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}

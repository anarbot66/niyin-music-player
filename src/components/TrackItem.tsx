
import { Play, Music2, Heart, ListPlus, ListMinus, Trash2, ListMusic, X, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { createPortal } from "react-dom";
import type { Track } from "../types/music";
import { usePlayerStore } from "../stores/playerStore";
import { useLibraryStore } from "../stores/libraryStore";

interface TrackItemProps {
  track: Track;
  index: number;
  onRemoveFromPlaylist?: () => void;
}

export default function TrackItem({
  track,
  index,
  onRemoveFromPlaylist,
}: TrackItemProps) {
  const { currentTrack, isPlaying, setTrack } = usePlayerStore();
  const [showPlaylists, setShowPlaylists] = useState(false);
  const favorite = useLibraryStore((state) => state.favoriteIds.includes(track.id));
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite);
  const playlists = useLibraryStore((state) => state.playlists);
  const addTrackToPlaylist = useLibraryStore((state) => state.addTrackToPlaylist);
  const removeTrack = useLibraryStore((state) => state.removeTrack);

  useEffect(() => {
    if (!showPlaylists) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowPlaylists(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPlaylists]);

  const active = currentTrack?.id === track.id;

  const formatTime = (seconds: number) => {
    return `${Math.floor(seconds / 60)}:${String(
      seconds % 60
    ).padStart(2, "0")}`;
  };

  return (
    <motion.div
      className={`track-item ${active ? "track-active" : ""}`}
      initial={{ opacity: 0, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -8 }}
      layout
      transition={{ duration: 0.18, delay: Math.min(index * 0.018, 0.18) }}
    >
      <div className="track-index">
        {active && isPlaying ? (
          <span className="playing-indicator">♫</span>
        ) : (
          <span>{String(index + 1).padStart(2, "0")}</span>
        )}
      </div>

      <button
        className="track-cover"
        onClick={() => setTrack(track)}
      >
        {track.cover ? (
          <img src={track.cover} alt="" />
        ) : (
          <Music2 size={18} />
        )}
        <span className="track-play-overlay">
          <Play size={16} fill="currentColor" />
        </span>
      </button>

      <button
        className="track-main-info"
        onClick={() => setTrack(track)}
      >
        <span className="track-title">{track.title}</span>
        <span className="track-artist">{track.artist}</span>
      </button>

      <span className="track-album">{track.album}</span>

      <span className="track-duration">
        {formatTime(track.duration)}
      </span>

      <div className="track-actions">
        <motion.button
          className={`icon-button ${favorite ? "control-active" : "track-action"}`}
          title={favorite ? "Убрать из избранного" : "В избранное"}
          aria-label={favorite ? "Убрать из избранного" : "В избранное"}
          onClick={() => toggleFavorite(track.id)}
          whileTap={{ scale: 0.82 }}
          animate={favorite ? { scale: [1, 1.22, 1] } : { scale: 1 }}
          transition={{ duration: 0.2 }}
        >
          <Heart size={17} fill={favorite ? "currentColor" : "none"} />
        </motion.button>
        <button
          className="icon-button track-action"
          title="Добавить в плейлист"
          aria-label="Добавить в плейлист"
          onClick={() => setShowPlaylists(true)}
        >
          <ListPlus size={18} />
        </button>
        {onRemoveFromPlaylist && (
          <button
            className="icon-button track-action"
            title="Убрать из плейлиста"
            aria-label="Убрать из плейлиста"
            onClick={onRemoveFromPlaylist}
          >
            <ListMinus size={18} />
          </button>
        )}
        <button className="track-delete" title="Удалить из библиотеки" aria-label={`Удалить ${track.title} из библиотеки`} onClick={() => removeTrack(track.id)}>
          <Trash2 size={15} />
        </button>
      </div>
      {createPortal(
        <AnimatePresence>
          {showPlaylists && (
          <motion.div
            className="playlist-picker-backdrop"
            role="presentation"
            onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPlaylists(false); }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <motion.section
              className="playlist-picker-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`playlist-picker-title-${track.id}`}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <div className="playlist-picker-heading">
                <div>
                  <span className="eyebrow">ДОБАВЛЕНИЕ ТРЕКА</span>
                  <h2 id={`playlist-picker-title-${track.id}`}>Выбери плейлист</h2>
                  <p>{track.title} · {track.artist}</p>
                </div>
                <button className="icon-button" type="button" title="Закрыть" aria-label="Закрыть окно выбора плейлиста" onClick={() => setShowPlaylists(false)}>
                  <X size={19} />
                </button>
              </div>

              {playlists.length ? (
                <div className="playlist-picker-grid">
                  {playlists.map((playlist) => {
                    const alreadyAdded = playlist.trackIds.includes(track.id);
                    return (
                      <button
                        className={`playlist-picker-card ${alreadyAdded ? "playlist-picker-card-added" : ""}`}
                        key={playlist.id}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => {
                          addTrackToPlaylist(playlist.id, track.id);
                          setShowPlaylists(false);
                        }}
                      >
                        <span className="playlist-picker-cover">
                          {playlist.cover ? <img src={playlist.cover} alt="" /> : <ListMusic size={23} />}
                          {alreadyAdded && <span className="playlist-picker-check"><Check size={14} /></span>}
                        </span>
                        <strong>{playlist.name}</strong>
                        <span>{alreadyAdded ? "Уже добавлен" : `${playlist.trackIds.length} треков`}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="playlist-picker-empty">
                  <ListMusic size={26} />
                  <strong>Плейлистов пока нет</strong>
                  <span>Сначала создай плейлист в разделе «Плейлисты».</span>
                </div>
              )}

              <div className="playlist-picker-footer">
                <button className="secondary-button" type="button" onClick={() => setShowPlaylists(false)}>Отмена</button>
              </div>
            </motion.section>
          </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </motion.div>
  );
}

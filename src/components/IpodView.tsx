import { Disc3, ListMusic, Pause, Play, SkipBack, SkipForward, Shuffle, Volume2, VolumeX } from "lucide-react";
import { motion } from "motion/react";
import { useLibraryStore } from "../stores/libraryStore";
import { usePlayerStore } from "../stores/playerStore";
import PlayerModeSwitcher from "./PlayerModeSwitcher";

export default function IpodView() {
  const tracks = useLibraryStore((state) => state.tracks);
  const {
    currentTrack, isPlaying, isShuffle, loadError, currentTime, duration, isLoaded, volume,
    setTrack, togglePlay, toggleShuffle, retryTrack, setVolume, seekTo,
  } = usePlayerStore();
  const currentIndex = tracks.findIndex((track) => track.id === currentTrack?.id);

  const playOffset = (offset: number) => {
    if (!tracks.length) return;
    if (isShuffle && tracks.length > 1 && offset > 0) {
      const options = tracks.filter((track) => track.id !== currentTrack?.id);
      setTrack(options[Math.floor(Math.random() * options.length)]);
      return;
    }
    const index = currentIndex < 0 ? 0 : (currentIndex + offset + tracks.length) % tracks.length;
    setTrack(tracks[index]);
  };

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return "0:00";
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  };

  return (
    <div className="ipod-view">
      <aside className="ipod-track-menu">
        <div className="ipod-menu-heading">
          <span><ListMusic size={15} /> МОЯ МУЗЫКА</span>
          <small>{tracks.length} треков</small>
        </div>
        <div className="ipod-track-list">
          {tracks.map((track, index) => (
            <button
              key={track.id}
              className={`ipod-track-row ${currentTrack?.id === track.id ? "ipod-track-active" : ""}`}
              onClick={() => setTrack(track)}
            >
              <span className="ipod-track-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="ipod-track-copy">
                <strong>{track.title}</strong>
                <small>{track.artist}</small>
              </span>
              {currentTrack?.id === track.id && isPlaying && <span className="ipod-playing-dot" />}
            </button>
          ))}
          {tracks.length === 0 && <p className="ipod-empty">Добавь папку с музыкой, чтобы начать.</p>}
        </div>
      </aside>

      <motion.main className="ipod-now-playing" key={currentTrack?.id ?? "empty"} initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22 }}>
        <span className="ipod-now-label">СЕЙЧАС ИГРАЕТ</span>
        <div className="ipod-artwork">
          {currentTrack?.cover ? <img src={currentTrack.cover} alt={`Обложка ${currentTrack.title}`} /> : <Disc3 size={68} strokeWidth={1} />}
        </div>
        <div className="ipod-track-meta">
          <strong>{currentTrack?.title ?? "Выбери композицию"}</strong>
          <span>{loadError ? "Восстанови доступ к музыкальной папке в библиотеке" : currentTrack?.artist ?? "Треки появятся в списке слева"}</span>
        </div>
        <div className="ipod-progress">
          <div className="ipod-progress-heading">
            <div className="ipod-time-labels">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
            <PlayerModeSwitcher />
          </div>
          <input
            type="range"
            min="0"
            max={duration || 1}
            step="0.1"
            value={Math.min(currentTime, duration || 1)}
            disabled={!isLoaded}
            onChange={(event) => seekTo(Number(event.target.value))}
            aria-label="Позиция воспроизведения"
            style={{ background: `linear-gradient(to right, var(--accent) ${duration ? (currentTime / duration) * 100 : 0}%, var(--progress-track) 0%)` }}
          />
        </div>
        <div className="ipod-controls">
          <button className={`icon-button ${isShuffle ? "control-active" : ""}`} onClick={toggleShuffle} title="Случайный порядок" aria-label="Случайный порядок"><Shuffle size={17} /></button>
          <button className="icon-button" onClick={() => playOffset(-1)} title="Предыдущий трек" aria-label="Предыдущий трек"><SkipBack size={20} fill="currentColor" /></button>
          <motion.button className="play-button ipod-play-button" whileTap={{ scale: 0.9 }} onClick={() => currentTrack ? (loadError ? retryTrack() : togglePlay()) : playOffset(1)} title={isPlaying ? "Пауза" : "Воспроизвести"} aria-label={isPlaying ? "Пауза" : "Воспроизвести"}>
            {isPlaying ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}
          </motion.button>
          <button className="icon-button" onClick={() => playOffset(1)} title="Следующий трек" aria-label="Следующий трек"><SkipForward size={20} fill="currentColor" /></button>
        </div>
        <div className="ipod-volume">
          <button className="icon-button" onClick={() => setVolume(volume === 0 ? 70 : 0)} title={volume === 0 ? "Включить звук" : "Отключить звук"} aria-label={volume === 0 ? "Включить звук" : "Отключить звук"}>
            {volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            aria-label="Громкость"
            style={{ background: `linear-gradient(to right, var(--accent) ${volume}%, var(--progress-track) ${volume}%)` }}
          />
        </div>
      </motion.main>
    </div>
  );
}

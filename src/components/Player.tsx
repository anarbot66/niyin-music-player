
import { useEffect, useRef } from "react";
import { readFile } from "@tauri-apps/plugin-fs";

import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  Volume1,
  VolumeX,
  Music2,
} from "lucide-react";

import { usePlayerStore } from "../stores/playerStore";
import { useLibraryStore } from "../stores/libraryStore";
import PlayerModeSwitcher from "./PlayerModeSwitcher";

function getMimeType(format?: string) {
  const types: Record<string, string> = {
    mp3: "audio/mpeg",
    wav: "audio/wav",
    flac: "audio/flac",
    ogg: "audio/ogg",
    m4a: "audio/mp4",
    aac: "audio/aac",
    opus: "audio/ogg",
  };

  return types[format ?? ""] ?? "audio/mpeg";
}

export default function Player() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const loadRequestRef = useRef(0);
  const isLoadingRef = useRef(false);

  const {
    currentTrack,
    isPlaying,
    loadError,
    retryKey,
    currentTime,
    duration,
    seekKey,
    isLoaded,
    setCurrentTime,
    setDuration,
    setLoaded,
    seekTo,
    volume,
    isShuffle,
    repeatMode,
    setTrack,
    setPlaying,
    setLoadError,
    retryTrack,
    togglePlay,
    toggleShuffle,
    toggleRepeat,
    setVolume,
  } = usePlayerStore();

  const tracks = useLibraryStore((state) => state.tracks);

  const playNext = () => {
    if (tracks.length === 0) return;

    if (!currentTrack) {
      setTrack(tracks[0]);
      return;
    }

    const currentIndex = tracks.findIndex(
      (track) => track.id === currentTrack.id
    );

    let nextIndex: number;

    if (isShuffle && tracks.length > 1) {
      const available = tracks
        .map((_, index) => index)
        .filter((index) => index !== currentIndex);

      nextIndex = available[
        Math.floor(Math.random() * available.length)
      ];
    } else {
      nextIndex = (currentIndex + 1) % tracks.length;
    }

    setTrack(tracks[nextIndex]);
  };

  const playPrevious = () => {
    const audio = audioRef.current;

    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }

    if (!currentTrack || tracks.length === 0) return;

    const currentIndex = tracks.findIndex(
      (track) => track.id === currentTrack.id
    );

    const previousIndex =
      (currentIndex - 1 + tracks.length) % tracks.length;

    setTrack(tracks[previousIndex]);
  };

  // Загружаем аудиофайл при выборе композиции
  useEffect(() => {
    let cancelled = false;
    const requestId = ++loadRequestRef.current;
    const audio = audioRef.current;

    if (!currentTrack || !audio) return () => { cancelled = true; };

    isLoadingRef.current = true;
    setLoaded(false);
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const loadTrack = async () => {
      try {
        const bytes = await readFile(currentTrack.path);

        if (cancelled || requestId !== loadRequestRef.current) return;

        const blob = new Blob(
          [bytes.slice().buffer as ArrayBuffer],
          { type: getMimeType(currentTrack.format) }
        );

        const url = URL.createObjectURL(blob);

        objectUrlRef.current = url;

        audio.src = url;
        audio.load();

        setCurrentTime(0);
        setDuration(currentTrack.duration);

        if (usePlayerStore.getState().isPlaying) {
          await audio.play();
        }
      } catch (error) {
        console.error("Ошибка воспроизведения:", error);
        if (cancelled || requestId !== loadRequestRef.current) return;
        setLoadError(true);
        setPlaying(false);
      } finally {
        if (requestId === loadRequestRef.current) isLoadingRef.current = false;
      }
    };

    loadTrack();

    return () => {
      cancelled = true;
    };
  }, [currentTrack, retryKey, setCurrentTime, setDuration, setLoadError, setLoaded, setPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isLoaded) return;
    audio.currentTime = Math.min(currentTime, duration || currentTime);
  }, [seekKey, isLoaded]);

  // Play / Pause
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio || !audio.src) return;

    if (isPlaying) {
      if (isLoadingRef.current || (!audio.currentSrc && currentTrack && !loadError)) return;
      audio.play().catch((error) => {
        console.error("Не удалось запустить воспроизведение:", error);
        setPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [currentTrack, isPlaying, loadError, retryTrack]);

  // Громкость
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  // Очистка временного аудиофайла
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const handleEnded = () => {
    if (repeatMode === "one") {
      const audio = audioRef.current;

      if (audio) {
        audio.currentTime = 0;
        audio.play();
      }

      return;
    }

    if (repeatMode === "all") {
      playNext();
      return;
    }

    const currentIndex = tracks.findIndex(
      (track) => track.id === currentTrack?.id
    );

    if (currentIndex < tracks.length - 1) {
      playNext();
    } else {
      setPlaying(false);
    }
  };

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const secondsPart = Math.floor(seconds % 60);

    return `${minutes}:${String(secondsPart).padStart(2, "0")}`;
  };

  const VolumeIcon =
    volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;

  return (
    <footer className="player">
      <audio
        ref={audioRef}
        onTimeUpdate={(event) =>
                setCurrentTime(event.currentTarget.currentTime)
        }
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration);
          setLoaded(true);
        }}
        onEnded={handleEnded}
        onError={(event) => {
          if (!event.currentTarget.currentSrc) return;
          console.error("Ошибка аудиофайла");
          setLoadError(true);
          setLoaded(false);
          setPlaying(false);
        }}
      />

      <div className="player-track">
        <div className="player-cover">
          {currentTrack?.cover ? (
            <img src={currentTrack.cover} alt="" />
          ) : (
            <Music2 size={23} />
          )}
        </div>

        <div className="player-track-info">
          <span className="player-track-title">
            {loadError ? "Не удалось открыть файл" : currentTrack?.title ?? "Ничего не играет"}
          </span>

          <span className="player-track-artist">
            {loadError ? "Нажми «Пуск», чтобы повторить" : currentTrack?.artist ?? "Выбери композицию"}
          </span>
        </div>
      </div>

      <div className="player-controls">
        <div className="control-buttons">
          <button
            className={`icon-button ${isShuffle ? "control-active" : ""}`}
            onClick={toggleShuffle}
            title="Случайный порядок"
          >
            <Shuffle size={17} />
          </button>

          <button
            className="icon-button"
            onClick={playPrevious}
            title="Предыдущий трек"
          >
            <SkipBack size={20} fill="currentColor" />
          </button>

          <button
            className="play-button"
            onClick={() => {
              if (!currentTrack && tracks.length > 0) {
                setTrack(tracks[0]);
              } else if (loadError) {
                retryTrack();
              } else {
                togglePlay();
              }
            }}
            title={isPlaying ? "Пауза" : "Воспроизвести"}
          >
            {isPlaying ? (
              <Pause size={19} fill="currentColor" />
            ) : (
              <Play size={19} fill="currentColor" />
            )}
          </button>

          <button
            className="icon-button"
            onClick={playNext}
            title="Следующий трек"
          >
            <SkipForward size={20} fill="currentColor" />
          </button>

          <button
            className={`icon-button ${
              repeatMode !== "off" ? "control-active" : ""
            }`}
            onClick={toggleRepeat}
            title="Режим повтора"
          >
            {repeatMode === "one" ? (
              <Repeat1 size={17} />
            ) : (
              <Repeat size={17} />
            )}
          </button>
        </div>

        <div className="player-progress">
          <span>{formatTime(currentTime)}</span>

          <input
            className="progress-input"
            type="range"
            min="0"
            max={duration || 1}
            step="0.1"
            value={Math.min(currentTime, duration || 1)}
            onChange={(event) => seekTo(Number(event.target.value))}
            disabled={!currentTrack || !isLoaded}
            aria-label="Позиция воспроизведения"
            style={{
              background: `linear-gradient(to right, var(--accent) ${
                duration ? (currentTime / duration) * 100 : 0
                }%, var(--progress-track) 0%)`,
            }}
          />

          <span>{formatTime(duration)}</span>
          <PlayerModeSwitcher />
        </div>
      </div>

      <div className="player-volume">
        <button
          className="icon-button"
          onClick={() => setVolume(volume === 0 ? 70 : 0)}
          title="Отключить звук"
        >
          <VolumeIcon size={19} />
        </button>

        <input
          type="range"
          min="0"
          max="100"
          value={volume}
          onChange={(event) =>
            setVolume(Number(event.target.value))
          }
          className="volume-slider"
          aria-label="Громкость"
          style={{
            background: `linear-gradient(to right, var(--accent) ${volume}%, var(--progress-track) ${volume}%)`,
          }}
        />
      </div>
    </footer>
  );
}

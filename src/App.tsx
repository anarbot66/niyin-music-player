
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import { isTauri } from "@tauri-apps/api/core";
import { Maximize2, Minimize2, Minus, X } from "lucide-react";

import Sidebar from "./components/Sidebar";
import Player from "./components/Player";

import Home from "./pages/Home";
import Library from "./pages/Library";
import Playlists from "./pages/Playlists";
import Settings from "./pages/Settings";
import IpodView from "./components/IpodView";
import TrackItem from "./components/TrackItem";
import { useLibraryStore } from "./stores/libraryStore";
import { Heart, Clock3 } from "lucide-react";
import { usePlayerStore } from "./stores/playerStore";
import { useSettingsStore } from "./stores/settingsStore";

import type { Page } from "./types/music";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState<Page>(() =>
    useSettingsStore.getState().displayMode === "full" ? "home" : "library"
  );
  const [requestedPlaylistId, setRequestedPlaylistId] = useState<string | null>(null);
  const tracks = useLibraryStore((state) => state.tracks);
  const favoriteIds = useLibraryStore((state) => state.favoriteIds);
  const history = useLibraryStore((state) => state.history);
  const libraryError = useLibraryStore((state) => state.error);
  const verifyFolderAccess = useLibraryStore((state) => state.verifyFolderAccess);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const setTrack = usePlayerStore((state) => state.setTrack);
  const displayMode = useSettingsStore((state) => state.displayMode);
  const theme = useSettingsStore((state) => state.theme);
  const autoPlayOnLaunch = useSettingsStore((state) => state.autoPlayOnLaunch);
  const setDisplayMode = useSettingsStore((state) => state.setDisplayMode);
  const autoPlayStarted = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const miniPlayer = displayMode !== "full";
  const favorites = tracks.filter((track) => favoriteIds.includes(track.id));

  useEffect(() => {
    if (isTauri()) void verifyFolderAccess();
  }, [verifyFolderAccess]);

  useEffect(() => {
    if (!isTauri()) return;
    const size = displayMode === "compact"
      ? new LogicalSize(700, 620)
      : displayMode === "ipod"
        ? new LogicalSize(860, 620)
        : new LogicalSize(1080, 760);
    getCurrentWindow().setSize(size).catch((error) => console.error("Не удалось изменить размер окна:", error));
  }, [displayMode]);

  useEffect(() => {
    if (miniPlayer && activePage !== "library" && activePage !== "playlists") {
      setActivePage("library");
    }
  }, [miniPlayer, activePage]);

  useEffect(() => {
    if (!autoPlayOnLaunch || autoPlayStarted.current || currentTrack || !history[0]) return;
    autoPlayStarted.current = true;
    setTrack(history[0]);
  }, [autoPlayOnLaunch, currentTrack, history, setTrack]);

  const restoreWindow = async () => {
    if (isTauri()) {
      const window = getCurrentWindow();
      await window.setFullscreen(false);
      await window.setSize(new LogicalSize(1080, 760));
      await window.center();
    }
    setIsFullscreen(false);
    setDisplayMode("full");
  };

  const toggleFullscreen = async () => {
    if (!isTauri()) return;
    const next = !(await getCurrentWindow().isFullscreen());
    await getCurrentWindow().setFullscreen(next);
    setIsFullscreen(next);
  };

  const navigate = (page: Page) => {
    setRequestedPlaylistId(null);
    if (displayMode !== "full" && !["library", "playlists"].includes(page)) {
      setActivePage("library");
      return;
    }
    setActivePage(page);
  };

  const navigateToPlaylist = (playlistId: string) => {
    setRequestedPlaylistId(playlistId);
    setActivePage("playlists");
  };

  const renderTrackCollection = (page: "favorites" | "recent") => {
    const items = page === "favorites" ? favorites : history;
    const isFavorites = page === "favorites";
    return (
      <div className="page-content">
        <div className="page-header">
          <div>
            <span className="eyebrow">{isFavorites ? "ТВОЯ КОЛЛЕКЦИЯ" : "ИСТОРИЯ"}</span>
            <h1>{isFavorites ? "Избранное" : "Недавно прослушано"}<span className="accent">.</span></h1>
            <p>{isFavorites ? "Композиции, которые тебе нравятся." : "Последние 100 запущенных композиций."}</p>
          </div>
        </div>
        {items.length > 0 ? (
          <div className="track-list">
            {items.map((track, index) => <TrackItem key={track.id} track={track} index={index} />)}
          </div>
        ) : (
          <div className="empty-state">
            {isFavorites ? <Heart size={28} /> : <Clock3 size={28} />}
            <h3>{isFavorites ? "Пока нет избранных композиций" : "История пока пуста"}</h3>
            <p>{isFavorites ? "Нажми на сердечко у трека, чтобы сохранить его здесь." : "Запусти композицию, и она появится здесь."}</p>
          </div>
        )}
      </div>
    );
  };

  const renderPage = () => {
    switch (activePage) {
      case "home":
        return <Home onNavigate={navigate} onNavigateToPlaylist={navigateToPlaylist} />;

      case "library":
        return <Library />;

      case "playlists":
        return <Playlists initialPlaylistId={requestedPlaylistId} />;

      case "settings":
        return <Settings />;

      case "favorites":
        return renderTrackCollection("favorites");

      case "recent":
        return renderTrackCollection("recent");

      default:
        return <Home onNavigate={navigate} onNavigateToPlaylist={navigateToPlaylist} />;
    }
  };

  return (
    <div className={`app-shell ${miniPlayer ? "mini-mode" : ""} ${displayMode === "ipod" ? "ipod-mode" : ""} ${theme === "light" ? "theme-light" : "theme-dark"}`}>
      {!miniPlayer && <Sidebar activePage={activePage} onNavigate={navigate} />}

      <main className="main-area">
        <div className={`main-topbar ${miniPlayer ? "mini-topbar" : ""}`} data-tauri-drag-region>
          {displayMode === "compact" ? (
            <div className="compact-tabs">
              <button className={activePage === "library" ? "compact-tab active" : "compact-tab"} onClick={() => setActivePage("library")}>Треки</button>
              <button className={activePage === "playlists" ? "compact-tab active" : "compact-tab"} onClick={() => setActivePage("playlists")}>Плейлисты</button>
            </div>
          ) : displayMode === "ipod" ? (
            <span className="ipod-titlebar-brand" data-tauri-drag-region>{libraryError ? "доступ к музыке потерян" : "Niyin Music"}</span>
          ) : (
            <>
            </>
          )}
          <div className="window-controls">
            {miniPlayer && libraryError && <span className="mini-library-warning">Нет доступа к музыке</span>}
            <button className="window-control" title="Восстановить окно" aria-label="Восстановить окно" onClick={() => { void restoreWindow(); }}>
              <Minimize2 size={15} />
            </button>
            <button className={`window-control ${isFullscreen ? "window-control-active" : ""}`} title="Полный экран" aria-label="Полный экран" onClick={() => { void toggleFullscreen(); }}>
              <Maximize2 size={14} />
            </button>
            <button className="window-control" title="Свернуть" aria-label="Свернуть" onClick={() => { if (isTauri()) void getCurrentWindow().minimize(); }}>
              <Minus size={15} />
            </button>
            <button className="window-control close-control" title="Закрыть" aria-label="Закрыть" onClick={() => { if (isTauri()) void getCurrentWindow().close(); }}>
              <X size={15} />
            </button>
          </div>
        </div>

        {displayMode === "ipod" ? <IpodView /> : (
          <div className="page-wrapper">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        <Player />
      </main>
    </div>
  );
}

export default App;

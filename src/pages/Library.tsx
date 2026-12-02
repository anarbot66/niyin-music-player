
import { Search, Music2, FolderPlus, LoaderCircle, X, ChevronDown, Check } from "lucide-react";
import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";

import TrackItem from "../components/TrackItem";
import { useLibraryStore } from "../stores/libraryStore";

export default function Library() {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"added" | "artist" | "title" | "album">("added");
  const [sortOpen, setSortOpen] = useState(false);
  const sortOptions = [
    { value: "added", label: "По добавлению" },
    { value: "artist", label: "По исполнителю" },
    { value: "title", label: "По названию" },
    { value: "album", label: "По альбому" },
  ] as const;

  const {
    tracks,
    folders,
    isScanning,
    scanProgress,
    error,
    addFolder,
    removeFolder,
  } = useLibraryStore();

  const handleAddFolder = async () => {
    const selected = await open({
      directory: true,
      multiple: false,
      title: "Выбери папку с музыкой",
    });

    if (selected) {
      await addFolder(selected);
    }
  };

  const filteredTracks = tracks.filter((track) => {
    const query = search.toLowerCase();

    return (
      track.title.toLowerCase().includes(query) ||
      track.artist.toLowerCase().includes(query) ||
      track.album.toLowerCase().includes(query)
    );
  }).sort((a, b) => sortBy === "added" ? 0 : a[sortBy].localeCompare(b[sortBy], "ru", { sensitivity: "base" }));

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <span className="eyebrow">ТВОЯ КОЛЛЕКЦИЯ</span>
          <h1>Моя музыка<span className="accent">.</span></h1>
          <p>Все твои композиции в одном месте.</p>
        </div>

        <button
          className="primary-button"
          onClick={handleAddFolder}
          disabled={isScanning}
        >
          <FolderPlus size={17} />
          Добавить папку
        </button>
      </div>

      <div className="library-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Найти композицию или исполнителя..."
          />

          {search && (
            <button onClick={() => setSearch("")}>×</button>
          )}
        </div>

        <div className="custom-select-wrap">
          <button className={`custom-select-trigger ${sortOpen ? "custom-select-open" : ""}`} aria-label="Сортировка треков" aria-haspopup="listbox" aria-expanded={sortOpen} onClick={() => setSortOpen((open) => !open)}>
            <span>{sortOptions.find((option) => option.value === sortBy)?.label}</span>
            <ChevronDown size={16} />
          </button>
          {sortOpen && <div className="custom-select-menu" role="listbox" aria-label="Сортировка треков">
            {sortOptions.map((option) => <button key={option.value} className={sortBy === option.value ? "custom-select-option selected" : "custom-select-option"} role="option" aria-selected={sortBy === option.value} onClick={() => { setSortBy(option.value); setSortOpen(false); }}>
              <span>{option.label}</span>{sortBy === option.value && <Check size={15} />}
            </button>)}
          </div>}
        </div>

        <div className="library-count">
          <Music2 size={17} />
          {tracks.length} треков
        </div>
      </div>

      {isScanning && (
        <div className="scan-status">
          <LoaderCircle size={17} className="spin" />
          <span>Сканирование музыки...</span>
          <span className="scan-count">{scanProgress} найдено</span>
        </div>
      )}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {folders.length > 0 && (
        <div className="folder-list">
          {folders.map((folder) => (
            <div className="folder-chip" key={folder}>
              <FolderPlus size={13} />
              <span>{folder}</span>
              <button
                title="Убрать папку из библиотеки"
                aria-label={`Убрать папку ${folder}`}
                onClick={() => removeFolder(folder)}
              ><X size={14} /></button>
            </div>
          ))}
        </div>
      )}

      {tracks.length > 0 ? (
        <>
          <div className="track-list-header">
            <span>№</span>
            <span />
            <span>КОМПОЗИЦИЯ</span>
            <span>АЛЬБОМ</span>
            <span>ДЛИТЕЛЬНОСТЬ</span>
            <span />
          </div>

          <div className="track-list">
            {filteredTracks.map((track, index) => (
              <TrackItem
                key={track.id}
                track={track}
                index={index}
              />
            ))}
          </div>

          {filteredTracks.length === 0 && (
            <div className="empty-state">
              <Search size={28} />
              <h3>Ничего не найдено</h3>
              <p>Попробуй изменить поисковый запрос.</p>
            </div>
          )}
        </>
      ) : (
        <div className="empty-collection library-empty">
          <div className="empty-icon">
            <Music2 size={27} />
          </div>

          <h3>Твоя библиотека пока пуста</h3>

          <p>
            Выбери папку с музыкой. Niyin Music найдёт композиции,
            прочитает их метаданные и добавит в библиотеку.
          </p>

          <button
            className="primary-button"
            onClick={handleAddFolder}
            disabled={isScanning}
          >
            <FolderPlus size={16} />
            Выбрать папку
          </button>
        </div>
      )}
    </div>
  );
}

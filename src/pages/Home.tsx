
import {
  ArrowRight,
  Music2,
  FolderPlus,
  ListMusic,
} from "lucide-react";

import TrackItem from "../components/TrackItem";
import { useLibraryStore } from "../stores/libraryStore";
import type { Page } from "../types/music";

interface HomeProps {
  onNavigate: (page: Page) => void;
  onNavigateToPlaylist: (playlistId: string) => void;
}

export default function Home({ onNavigate, onNavigateToPlaylist }: HomeProps) {
  const tracks = useLibraryStore((state) => state.tracks);
  const folders = useLibraryStore((state) => state.folders);
  const playlists = useLibraryStore((state) => state.playlists);
  const recentTracks = [...tracks]
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, 5);

  return (
    <div className="page-content">
      <section className="content-section home-playlists-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ТВОИ ПОДБОРКИ</span>
            <h2>Плейлисты</h2>
          </div>
          <button className="text-button" onClick={() => onNavigate("playlists")}>
            Все плейлисты <ArrowRight size={16} />
          </button>
        </div>

        {playlists.length ? (
          <div className="playlist-grid">
            {playlists.slice(0, 6).map((playlist) => (
              <button className="playlist-card" key={playlist.id} onClick={() => onNavigateToPlaylist(playlist.id)}>
                <span className="playlist-card-cover">
                  {playlist.cover ? <img src={playlist.cover} alt="" /> : <ListMusic size={25} />}
                </span>
                <strong>{playlist.name}</strong>
                <span>{playlist.trackIds.length} треков</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-collection home-playlists-empty">
            <div className="empty-icon"><ListMusic size={27} /></div>
            <h3>Плейлистов пока нет</h3>
            <p>Создай подборку и добавляй в неё любимые композиции.</p>
            <button className="primary-button" onClick={() => onNavigate("playlists")}>
              <ListMusic size={16} /> Создать плейлист
            </button>
          </div>
        )}
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ТВОЯ КОЛЛЕКЦИЯ</span>
            <h2>Недавно добавленные</h2>
          </div>

          <button
            className="text-button"
            onClick={() => onNavigate("library")}
          >
            Все треки <ArrowRight size={16} />
          </button>
        </div>

        {recentTracks.length > 0 ? (
          <div className="track-list">
            {recentTracks.map((track, index) => (
              <TrackItem
                key={track.id}
                track={track}
                index={index}
              />
            ))}
          </div>
        ) : (
          <div className="empty-collection">
            <div className="empty-icon">
              <Music2 size={27} />
            </div>

            <h3>Здесь пока нет композиций</h3>

            <p>
              Добавь музыку, чтобы начать собирать
              свою библиотеку.
            </p>

            <button
              className="primary-button"
              onClick={() => onNavigate("library")}
            >
              <FolderPlus size={16} />
              Добавить музыку
            </button>
          </div>
        )}
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ТВОЯ БИБЛИОТЕКА</span>
            <h2>Коллекция</h2>
          </div>
        </div>

        <div className="collection-stats">
          <div className="collection-stat">
            <span>КОМПОЗИЦИИ</span>
            <strong>{tracks.length}</strong>
          </div>

          <div className="collection-stat">
            <span>МУЗЫКАЛЬНЫЕ ПАПКИ</span>
            <strong>{folders.length}</strong>
          </div>

          <div className="collection-stat">
            <span>ИСПОЛНИТЕЛИ</span>
            <strong>
              {new Set(
                tracks.map((track) => track.artist)
              ).size}
            </strong>
          </div>
        </div>
      </section>
    </div>
  );
}

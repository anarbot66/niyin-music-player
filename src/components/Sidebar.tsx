
import {
    House,
    Library,
    ListMusic,
    Heart,
    Clock3,
    Plus,
    Settings,
  } from "lucide-react";
  
  import type { Page } from "../types/music";
  
  interface SidebarProps {
    activePage: Page;
    onNavigate: (page: Page) => void;
  }
  
  const navigation = [
    { id: "home", label: "Главная", icon: House },
    { id: "library", label: "Моя музыка", icon: Library },
    { id: "playlists", label: "Плейлисты", icon: ListMusic },
    { id: "favorites", label: "Избранное", icon: Heart },
    { id: "recent", label: "Недавно прослушано", icon: Clock3 },
  ] as const;
  
  export default function Sidebar({
    activePage,
    onNavigate,
  }: SidebarProps) {
    return (
      <aside className="sidebar">
        <div className="sidebar-logo">
  
          <span>Niyin <span className="logo-accent">Music</span></span>
        </div>
  
        <div className="sidebar-section">
          <span className="sidebar-label">МЕНЮ</span>
  
          <nav className="sidebar-nav">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
  
              return (
                <button
                  key={item.id}
                  className={`nav-item ${active ? "active" : ""}`}
                  onClick={() => onNavigate(item.id)}
                >
                  <Icon size={19} strokeWidth={1.8} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
  
        <div className="sidebar-bottom">
          <div className="sidebar-divider" />
  
          <button
            className="nav-item"
            onClick={() => onNavigate("library")}
          >
            <Plus size={19} />
            <span>Добавить музыку</span>
          </button>
  
          <button
            className={`nav-item ${activePage === "settings" ? "active" : ""}`}
            onClick={() => onNavigate("settings")}
          >
            <Settings size={19} />
            <span>Настройки</span>
          </button>
  
          <div className="sidebar-version">
            
            Niyin Music
            <span className="version-number">v0.1.0</span>
          </div>
        </div>
      </aside>
    );
  }
  

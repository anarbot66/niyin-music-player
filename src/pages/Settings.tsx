import { useEffect, useState } from "react";
import { AppWindow, Disc3, Moon, Play, Power, Sun } from "lucide-react";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import { isTauri } from "@tauri-apps/api/core";
import { motion } from "motion/react";
import { useSettingsStore, type DisplayMode, type Theme } from "../stores/settingsStore";

const displayModes: { id: DisplayMode; title: string; description: string; Icon: typeof AppWindow }[] = [
  { id: "full", title: "Полный", description: "Все разделы и возможности Niyin Music.", Icon: AppWindow },
  { id: "compact", title: "Компактный", description: "Треки и плейлисты в небольшом окне.", Icon: AppWindow },
  { id: "ipod", title: "iPod", description: "Список песен сбоку и большой экран проигрывателя.", Icon: Disc3 },
];

export default function Settings() {
  const displayMode = useSettingsStore((state) => state.displayMode);
  const theme = useSettingsStore((state) => state.theme);
  const autoLaunchApp = useSettingsStore((state) => state.autoLaunchApp);
  const autoPlayOnLaunch = useSettingsStore((state) => state.autoPlayOnLaunch);
  const setDisplayMode = useSettingsStore((state) => state.setDisplayMode);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const setAutoLaunchApp = useSettingsStore((state) => state.setAutoLaunchApp);
  const setAutoPlayOnLaunch = useSettingsStore((state) => state.setAutoPlayOnLaunch);
  const [autoLaunchError, setAutoLaunchError] = useState<string | null>(null);

  useEffect(() => {
    if (!isTauri()) return;
    isEnabled()
      .then(setAutoLaunchApp)
      .catch((error) => console.error("Не удалось прочитать настройку автозапуска:", error));
  }, [setAutoLaunchApp]);

  const toggleAutoLaunch = async () => {
    setAutoLaunchError(null);
    try {
      if (autoLaunchApp) {
        await disable();
        setAutoLaunchApp(false);
      } else {
        await enable();
        setAutoLaunchApp(true);
      }
    } catch (error) {
      console.error("Не удалось изменить автозапуск приложения:", error);
      setAutoLaunchError("Не получилось обновить автозапуск приложения.");
    }
  };

  return (
    <div className="page-content settings-page">
      <div className="page-header">
        <div>
          <span className="eyebrow">ПЕРСОНАЛИЗАЦИЯ</span>
          <h1>Настройки<span className="accent">.</span></h1>
          <p>Подстрой Niyin Music под себя.</p>
        </div>
      </div>

      <motion.section className="settings-section" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
        <span className="settings-label">ВИД ПЛЕЕРА</span>
        <div className="display-mode-options">
          {displayModes.map(({ id, title, description, Icon }) => (
            <button
              key={id}
              className={`setting-card display-mode-card ${displayMode === id ? "setting-selected" : ""}`}
              onClick={() => setDisplayMode(id)}
              aria-pressed={displayMode === id}
            >
              <span className="setting-icon"><Icon size={20} /></span>
              <span className="setting-copy">
                <strong>{title}</strong>
                <span>{description}</span>
              </span>
              <span className={`setting-radio ${displayMode === id ? "radio-on" : ""}`} aria-hidden="true" />
            </button>
          ))}
        </div>
      </motion.section>

      <motion.section className="settings-section" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, delay: 0.04 }}>
        <span className="settings-label">ТЕМА</span>
        <div className="theme-options">
          {(["dark", "light"] as Theme[]).map((value) => (
            <button
              key={value}
              className={`theme-option ${theme === value ? "theme-option-active" : ""}`}
              onClick={() => setTheme(value)}
              aria-pressed={theme === value}
            >
              {value === "dark" ? <Moon size={18} /> : <Sun size={18} />}
              {value === "dark" ? "Тёмная" : "Светлая"}
            </button>
          ))}
        </div>
      </motion.section>

      <motion.section className="settings-section" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.26, delay: 0.08 }}>
        <span className="settings-label">ЗАПУСК</span>
        <button
          className={`setting-card ${autoLaunchApp ? "setting-selected" : ""}`}
          onClick={toggleAutoLaunch}
          aria-pressed={autoLaunchApp}
        >
          <span className="setting-icon"><Power size={20} /></span>
          <span className="setting-copy">
            <strong>Запускать приложение при входе в систему</strong>
            <span>Niyin Music будет запускаться автоматически при входе в систему.</span>
          </span>
          <span className={`setting-switch ${autoLaunchApp ? "switch-on" : ""}`} aria-hidden="true"><i /></span>
        </button>
        {autoLaunchError && <div className="error-message">{autoLaunchError}</div>}
        <button
          className={`setting-card ${autoPlayOnLaunch ? "setting-selected" : ""}`}
          onClick={() => setAutoPlayOnLaunch(!autoPlayOnLaunch)}
          aria-pressed={autoPlayOnLaunch}
        >
          <span className="setting-icon"><Play size={20} /></span>
          <span className="setting-copy">
            <strong>Включать музыку при запуске Niyin Music</strong>
            <span>Автоматически продолжать последний выбранный трек.</span>
          </span>
          <span className={`setting-switch ${autoPlayOnLaunch ? "switch-on" : ""}`} aria-hidden="true"><i /></span>
        </button>
      </motion.section>

      <p className="settings-note">Настройки сохраняются автоматически.</p>
    </div>
  );
}

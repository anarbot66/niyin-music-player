import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DisplayMode = "full" | "compact" | "ipod";
export type Theme = "dark" | "light";

interface SettingsState {
  displayMode: DisplayMode;
  theme: Theme;
  autoLaunchApp: boolean;
  autoPlayOnLaunch: boolean;
  setDisplayMode: (mode: DisplayMode) => void;
  setTheme: (theme: Theme) => void;
  setAutoLaunchApp: (enabled: boolean) => void;
  setAutoPlayOnLaunch: (enabled: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(persist(
  (set) => ({
    displayMode: "full",
    theme: "dark",
    autoLaunchApp: false,
    autoPlayOnLaunch: false,
    setDisplayMode: (displayMode) => set({ displayMode }),
    setTheme: (theme) => set({ theme }),
    setAutoLaunchApp: (autoLaunchApp) => set({ autoLaunchApp }),
    setAutoPlayOnLaunch: (autoPlayOnLaunch) => set({ autoPlayOnLaunch }),
  }),
  {
    name: "dot-music-settings",
    version: 2,
    migrate: (persistedState, version) => {
      const saved = persistedState as Partial<SettingsState> & { miniPlayer?: boolean };
      if (version < 2) {
        return {
          ...saved,
          displayMode: saved.displayMode ?? (saved.miniPlayer ? "compact" : "full"),
          theme: saved.theme ?? "dark",
          autoLaunchApp: saved.autoLaunchApp ?? false,
          autoPlayOnLaunch: saved.autoPlayOnLaunch ?? false,
        } as SettingsState;
      }
      return saved as SettingsState;
    },
  },
));

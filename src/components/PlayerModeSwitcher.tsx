import { AppWindow, Disc3, PanelTop } from "lucide-react";
import { motion } from "motion/react";
import { useSettingsStore, type DisplayMode } from "../stores/settingsStore";

const modes: { id: DisplayMode; label: string; Icon: typeof AppWindow }[] = [
  { id: "full", label: "Полный вид", Icon: AppWindow },
  { id: "compact", label: "Компактный вид", Icon: PanelTop },
  { id: "ipod", label: "Вид iPod", Icon: Disc3 },
];

export default function PlayerModeSwitcher() {
  const displayMode = useSettingsStore((state) => state.displayMode);
  const setDisplayMode = useSettingsStore((state) => state.setDisplayMode);

  return (
    <div className="player-mode-switcher" role="group" aria-label="Вид плеера">
      {modes.map(({ id, label, Icon }) => (
        <motion.button
          key={id}
          type="button"
          className={`player-mode-button ${displayMode === id ? "player-mode-active" : ""}`}
          title={label}
          aria-label={label}
          aria-pressed={displayMode === id}
          onClick={() => setDisplayMode(id)}
          whileTap={{ scale: 0.88 }}
        >
          <Icon size={13} strokeWidth={2} />
        </motion.button>
      ))}
    </div>
  );
}

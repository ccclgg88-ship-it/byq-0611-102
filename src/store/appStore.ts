import { create } from 'zustand';
import {
  getSoundEnabled,
  setSoundEnabled,
  getNarrationEnabled,
  setNarrationEnabled,
  getUnlockedLevel,
  setUnlockedLevel,
  getLevelStars,
  setLevelStars as setLevelStarsStorage,
} from '../utils/storage';

interface AppStore {
  soundEnabled: boolean;
  narrationEnabled: boolean;
  unlockedLevel: number;
  levelStars: Record<number, number>;

  toggleSound: () => void;
  toggleNarration: () => void;
  unlockLevel: (levelId: number) => void;
  setLevelStars: (levelId: number, stars: number) => void;
  loadSettings: () => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  soundEnabled: true,
  narrationEnabled: true,
  unlockedLevel: 1,
  levelStars: {},

  toggleSound: () => {
    const next = !get().soundEnabled;
    setSoundEnabled(next);
    set({ soundEnabled: next });
  },

  toggleNarration: () => {
    const next = !get().narrationEnabled;
    setNarrationEnabled(next);
    set({ narrationEnabled: next });
  },

  unlockLevel: (levelId) => {
    const current = get().unlockedLevel;
    if (levelId > current) {
      setUnlockedLevel(levelId);
      set({ unlockedLevel: levelId });
    }
  },

  setLevelStars: (levelId, stars) => {
    const current = get().levelStars[levelId] ?? 0;
    if (stars > current) {
      setLevelStarsStorage(levelId, stars);
      set(s => ({
        levelStars: { ...s.levelStars, [levelId]: stars },
      }));
    }
  },

  loadSettings: () => {
    const soundEnabled = getSoundEnabled();
    const narrationEnabled = getNarrationEnabled();
    const unlockedLevel = getUnlockedLevel();

    const levelStars: Record<number, number> = {};
    for (let i = 1; i <= unlockedLevel; i++) {
      levelStars[i] = getLevelStars(i);
    }

    set({ soundEnabled, narrationEnabled, unlockedLevel, levelStars });
  },
}));

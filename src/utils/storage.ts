import { LeaderboardEntry } from '../types/game';

const KEY_LEADERBOARD = 'wuyun_leaderboard';
const KEY_UNLOCKED = 'wuyun_unlocked';
const KEY_STARS = 'wuyun_stars';
const KEY_SOUND = 'wuyun_sound';
const KEY_NARRATION = 'wuyun_narration';
const KEY_FIRSTPLAY = 'wuyun_firstplay';

export function getLeaderboard(): LeaderboardEntry[] {
  try {
    const data = localStorage.getItem(KEY_LEADERBOARD);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addLeaderboardEntry(entry: LeaderboardEntry): void {
  const board = getLeaderboard();
  board.push(entry);
  board.sort((a, b) => b.score - a.score);
  const trimmed = board.slice(0, 10);
  localStorage.setItem(KEY_LEADERBOARD, JSON.stringify(trimmed));
}

export function getUnlockedLevel(): number {
  const val = localStorage.getItem(KEY_UNLOCKED);
  return val ? parseInt(val, 10) || 1 : 1;
}

export function setUnlockedLevel(level: number): void {
  localStorage.setItem(KEY_UNLOCKED, String(level));
}

export function getLevelStars(levelId: number): number {
  try {
    const data = localStorage.getItem(KEY_STARS);
    if (!data) return 0;
    const map: Record<number, number> = JSON.parse(data);
    return map[levelId] ?? 0;
  } catch {
    return 0;
  }
}

export function setLevelStars(levelId: number, stars: number): void {
  let map: Record<number, number> = {};
  try {
    const data = localStorage.getItem(KEY_STARS);
    if (data) map = JSON.parse(data);
  } catch { /* empty */ }
  if ((map[levelId] ?? 0) < stars) {
    map[levelId] = stars;
    localStorage.setItem(KEY_STARS, JSON.stringify(map));
  }
}

export function getSoundEnabled(): boolean {
  const val = localStorage.getItem(KEY_SOUND);
  return val === null ? true : val === 'true';
}

export function setSoundEnabled(enabled: boolean): void {
  localStorage.setItem(KEY_SOUND, String(enabled));
}

export function getNarrationEnabled(): boolean {
  const val = localStorage.getItem(KEY_NARRATION);
  return val === null ? true : val === 'true';
}

export function setNarrationEnabled(enabled: boolean): void {
  localStorage.setItem(KEY_NARRATION, String(enabled));
}

export function getFirstPlay(): boolean {
  const val = localStorage.getItem(KEY_FIRSTPLAY);
  return val === null ? true : val !== 'false';
}

export function setFirstPlay(): void {
  localStorage.setItem(KEY_FIRSTPLAY, 'false');
}

export function exportBattleReport(levelId: number, score: number, stars: number): string {
  return JSON.stringify({
    levelId,
    score,
    stars,
    date: new Date().toISOString(),
  });
}

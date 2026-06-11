export type YunType = 'form' | 'feeling' | 'perception' | 'volition' | 'consciousness';

export interface Cell {
  yun: YunType;
  isPrajna: boolean;
  row: number;
  col: number;
}

export interface MatchGroup {
  cells: { row: number; col: number }[];
  yun: YunType;
  length: number;
}

export interface BoardSnapshot {
  cells: Cell[][];
  score: number;
  movesLeft: number;
  comboCount: number;
  yunEliminated: Record<YunType, number>;
}

export interface LevelConfig {
  id: number;
  targetScore: number;
  maxMoves: number;
  targetYun?: { yun: YunType; count: number };
  initialBoard?: number[][];
  stars: [number, number, number];
}

export interface NarrationItem {
  levelId: number;
  trigger: 'start' | 'clear' | 'fail';
  speaker: string;
  text: string;
  duration: number;
  skippable: boolean;
}

export interface LeaderboardEntry {
  score: number;
  levelId: number;
  date: string;
  stars: number;
}

export type GamePhase = 'idle' | 'selected' | 'swapping' | 'matching' | 'falling' | 'checking' | 'gameover' | 'cleared';

export const BOARD_SIZE = 8;
export const YUN_TYPES: YunType[] = ['form', 'feeling', 'perception', 'volition', 'consciousness'];
export const YUN_LABELS: Record<YunType, string> = {
  form: '色',
  feeling: '受',
  perception: '想',
  volition: '行',
  consciousness: '识',
};
export const YUN_COLORS: Record<YunType, string> = {
  form: '#e74c3c',
  feeling: '#3498db',
  perception: '#2ecc71',
  volition: '#f39c12',
  consciousness: '#9b59b6',
};
export const MAX_UNDO = 3;
export const MAX_SHUFFLE = 3;
export const COMBO_MULTIPLIER = 1.5;
export const MAX_COMBO_MULTIPLIER = 5;
export const BASE_SCORE = 10;
export const PRAJNA_RADIUS = 1;

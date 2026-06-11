import { create } from 'zustand';
import {
  Cell,
  GamePhase,
  LevelConfig,
  MatchGroup,
  BoardSnapshot,
  YunType,
  YUN_TYPES,
  BOARD_SIZE,
  MAX_UNDO,
  MAX_SHUFFLE,
} from '../types/game';
import { createBoard, cloneCells, applyGravity as applyGravityEngine, removeMatches } from '../engine/board';
import { findMatches, findAllMatchedPositions, detectPrajnaCreation } from '../engine/matcher';
import { calculateMatchScore, countYunEliminated } from '../engine/scorer';
import { isDeadBoard } from '../engine/deadcheck';
import { shuffleBoard } from '../engine/shuffler';

interface GameStore {
  cells: Cell[][];
  phase: GamePhase;
  selectedCell: { row: number; col: number } | null;
  score: number;
  movesLeft: number;
  comboCount: number;
  currentLevel: LevelConfig | null;
  yunEliminated: Record<YunType, number>;
  undoStack: BoardSnapshot[];
  shuffleCount: number;
  currentMatches: MatchGroup[];
  isPaused: boolean;

  initGame: (level: LevelConfig) => void;
  selectCell: (row: number, col: number) => void;
  swapCells: (r1: number, c1: number, r2: number, c2: number) => void;
  processMatches: () => void;
  applyGravity: () => void;
  checkDeadBoard: () => void;
  undo: () => void;
  togglePause: () => void;
  resetGame: () => void;
}

const emptyYunEliminated: Record<YunType, number> = {
  form: 0, feeling: 0, perception: 0, volition: 0, consciousness: 0,
};

function isAdjacent(r1: number, c1: number, r2: number, c2: number): boolean {
  return (Math.abs(r1 - r2) + Math.abs(c1 - c2)) === 1;
}

function performSwap(cells: Cell[][], r1: number, c1: number, r2: number, c2: number): void {
  const temp = cells[r1][c1];
  cells[r1][c1] = cells[r2][c2];
  cells[r2][c2] = temp;
  cells[r1][c1].row = r1;
  cells[r1][c1].col = c1;
  cells[r2][c2].row = r2;
  cells[r2][c2].col = c2;
}

export const useGameStore = create<GameStore>((set, get) => ({
  cells: [],
  phase: 'idle',
  selectedCell: null,
  score: 0,
  movesLeft: 0,
  comboCount: 0,
  currentLevel: null,
  yunEliminated: { ...emptyYunEliminated },
  undoStack: [],
  shuffleCount: 0,
  currentMatches: [],
  isPaused: false,

  initGame: (level) => {
    const cells = createBoard(level);
    set({
      cells,
      phase: 'idle',
      selectedCell: null,
      score: 0,
      movesLeft: level.maxMoves,
      comboCount: 0,
      currentLevel: level,
      yunEliminated: { ...emptyYunEliminated },
      undoStack: [],
      shuffleCount: 0,
      currentMatches: [],
      isPaused: false,
    });
  },

  selectCell: (row, col) => {
    const { phase, selectedCell, cells } = get();
    if (phase === 'swapping' || phase === 'matching' || phase === 'falling' || phase === 'checking') return;
    if (phase === 'gameover' || phase === 'cleared') return;

    if (!selectedCell) {
      set({ selectedCell: { row, col }, phase: 'selected' });
      return;
    }

    if (selectedCell.row === row && selectedCell.col === col) {
      set({ selectedCell: null, phase: 'idle' });
      return;
    }

    if (isAdjacent(selectedCell.row, selectedCell.col, row, col)) {
      get().swapCells(selectedCell.row, selectedCell.col, row, col);
      return;
    }

    set({ selectedCell: { row, col } });
  },

  swapCells: (r1, c1, r2, c2) => {
    const { cells, score, movesLeft, comboCount, yunEliminated, undoStack } = get();

    if (undoStack.length < MAX_UNDO) {
      const snapshot: BoardSnapshot = {
        cells: cloneCells(cells),
        score,
        movesLeft,
        comboCount,
        yunEliminated: { ...yunEliminated },
      };
      undoStack.push(snapshot);
    }

    const newCells = cloneCells(cells);
    performSwap(newCells, r1, c1, r2, c2);

    const matches = findMatches(newCells);

    if (matches.length === 0) {
      performSwap(newCells, r1, c1, r2, c2);
      undoStack.pop();
      set({
        cells: newCells,
        selectedCell: null,
        phase: 'idle',
        undoStack: [...undoStack],
      });
      return;
    }

    set({
      cells: newCells,
      selectedCell: null,
      phase: 'matching',
      movesLeft: movesLeft - 1,
      comboCount: 0,
      undoStack: [...undoStack],
    });
  },

  processMatches: () => {
    const { cells, score, comboCount, yunEliminated, currentLevel } = get();
    const newCells = cloneCells(cells);
    const matches = findMatches(newCells);

    if (matches.length === 0) {
      const { movesLeft } = get();
      if (currentLevel && score >= currentLevel.targetScore) {
        set({ phase: 'cleared' });
      } else if (movesLeft <= 0) {
        set({ phase: 'gameover' });
      } else {
        set({ phase: 'idle', currentMatches: [] });
      }
      return;
    }

    const newCombo = comboCount + 1;
    const matchScore = calculateMatchScore(matches, newCombo);
    const yunCount = countYunEliminated(matches);

    const prajnaPositions = detectPrajnaCreation(matches);
    for (const pos of prajnaPositions) {
      const existing = newCells[pos.row][pos.col];
      if (existing.yun) {
        existing.isPrajna = true;
      }
    }

    const matchedSet = findAllMatchedPositions(matches);
    removeMatches(newCells as (Cell | null)[][], matchedSet, prajnaPositions);

    const newYunEliminated = { ...yunEliminated };
    for (const key of YUN_TYPES) {
      newYunEliminated[key] += yunCount[key];
    }

    set({
      cells: newCells as Cell[][],
      score: score + matchScore,
      comboCount: newCombo,
      yunEliminated: newYunEliminated,
      currentMatches: matches,
      phase: 'falling',
    });
  },

  applyGravity: () => {
    const { cells } = get();
    const newCells = cloneCells(cells) as (Cell | null)[][];
    applyGravityEngine(newCells);
    set({ cells: newCells as Cell[][], phase: 'checking' });
  },

  checkDeadBoard: () => {
    const { cells, shuffleCount, movesLeft, currentLevel, score } = get();
    const matches = findMatches(cells);

    if (matches.length > 0) {
      set({ phase: 'matching' });
      return;
    }

    if (currentLevel && score >= currentLevel.targetScore) {
      set({ phase: 'cleared' });
      return;
    }

    if (movesLeft <= 0) {
      set({ phase: 'gameover' });
      return;
    }

    if (isDeadBoard(cells)) {
      if (shuffleCount < MAX_SHUFFLE) {
        const newCells = cloneCells(cells);
        shuffleBoard(newCells);
        set({ cells: newCells, shuffleCount: shuffleCount + 1, phase: 'idle', currentMatches: [] });
      } else {
        set({ phase: 'gameover' });
      }
    } else {
      set({ phase: 'idle', currentMatches: [] });
    }
  },

  undo: () => {
    const { undoStack } = get();
    if (undoStack.length === 0) return;
    const snapshot = undoStack[undoStack.length - 1];
    set({
      cells: snapshot.cells,
      score: snapshot.score,
      movesLeft: snapshot.movesLeft,
      comboCount: snapshot.comboCount,
      yunEliminated: snapshot.yunEliminated,
      undoStack: undoStack.slice(0, -1),
      phase: 'idle',
      selectedCell: null,
      currentMatches: [],
    });
  },

  togglePause: () => {
    set(s => ({ isPaused: !s.isPaused }));
  },

  resetGame: () => {
    set({
      cells: [],
      phase: 'idle',
      selectedCell: null,
      score: 0,
      movesLeft: 0,
      comboCount: 0,
      currentLevel: null,
      yunEliminated: { ...emptyYunEliminated },
      undoStack: [],
      shuffleCount: 0,
      currentMatches: [],
      isPaused: false,
    });
  },
}));

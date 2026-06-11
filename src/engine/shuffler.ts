import { Cell, BOARD_SIZE, YUN_TYPES, YunType } from '../types/game';
import { isDeadBoard } from './deadcheck';
import { findMatches } from './matcher';

export function shuffleBoard(cells: Cell[][], maxAttempts: number = 100): boolean {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    fisherYatesShuffle(cells);
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        cells[r][c].row = r;
        cells[r][c].col = c;
      }
    }
    const matches = findMatches(cells);
    if (matches.length === 0 && !isDeadBoard(cells)) {
      return true;
    }
  }
  fisherYatesShuffle(cells);
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      cells[r][c].row = r;
      cells[r][c].col = c;
    }
  }
  return false;
}

function fisherYatesShuffle(cells: Cell[][]): void {
  const flat: Cell[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      flat.push(cells[r][c]);
    }
  }
  for (let i = flat.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tempYun = flat[i].yun;
    const tempPrajna = flat[i].isPrajna;
    flat[i].yun = flat[j].yun;
    flat[i].isPrajna = flat[j].isPrajna;
    flat[j].yun = tempYun;
    flat[j].isPrajna = tempPrajna;
  }
}

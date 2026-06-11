import { Cell, BOARD_SIZE } from '../types/game';
import { findMatches } from './matcher';

export function isDeadBoard(cells: Cell[][]): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c + 1 < BOARD_SIZE) {
        swapCells(cells, r, c, r, c + 1);
        const matches = findMatches(cells);
        swapCells(cells, r, c, r, c + 1);
        if (matches.length > 0) return false;
      }
      if (r + 1 < BOARD_SIZE) {
        swapCells(cells, r, c, r + 1, c);
        const matches = findMatches(cells);
        swapCells(cells, r, c, r + 1, c);
        if (matches.length > 0) return false;
      }
    }
  }
  return true;
}

function swapCells(cells: Cell[][], r1: number, c1: number, r2: number, c2: number): void {
  const temp = cells[r1][c1];
  cells[r1][c1] = cells[r2][c2];
  cells[r2][c2] = temp;
  cells[r1][c1].row = r1;
  cells[r1][c1].col = c1;
  cells[r2][c2].row = r2;
  cells[r2][c2].col = c2;
}

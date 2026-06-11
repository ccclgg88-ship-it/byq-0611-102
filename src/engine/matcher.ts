import { Cell, MatchGroup, BOARD_SIZE } from '../types/game';

export function findMatches(cells: Cell[][]): MatchGroup[] {
  const matches: MatchGroup[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let runStart = 0;
    for (let c = 1; c <= BOARD_SIZE; c++) {
      const currentYun = c < BOARD_SIZE ? cells[r][c]?.yun : null;
      const startYun = cells[r][runStart]?.yun;
      if (c < BOARD_SIZE && currentYun === startYun) {
        continue;
      }
      const runLength = c - runStart;
      if (runLength >= 3 && startYun) {
        const matchCells: { row: number; col: number }[] = [];
        for (let k = runStart; k < c; k++) {
          matchCells.push({ row: r, col: k });
        }
        matches.push({
          cells: matchCells,
          yun: startYun,
          length: runLength,
        });
      }
      runStart = c;
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let runStart = 0;
    for (let r = 1; r <= BOARD_SIZE; r++) {
      const currentYun = r < BOARD_SIZE ? cells[r][c]?.yun : null;
      const startYun = cells[runStart][c]?.yun;
      if (r < BOARD_SIZE && currentYun === startYun) {
        continue;
      }
      const runLength = r - runStart;
      if (runLength >= 3 && startYun) {
        const matchCells: { row: number; col: number }[] = [];
        for (let k = runStart; k < r; k++) {
          matchCells.push({ row: k, col: c });
        }
        matches.push({
          cells: matchCells,
          yun: startYun,
          length: runLength,
        });
      }
      runStart = r;
    }
  }

  return matches;
}

export function findAllMatchedPositions(matches: MatchGroup[]): Set<string> {
  const positions = new Set<string>();
  for (const match of matches) {
    for (const cell of match.cells) {
      positions.add(`${cell.row},${cell.col}`);
    }
  }
  return positions;
}

export function detectPrajnaCreation(matches: MatchGroup[]): { row: number; col: number }[] {
  const prajnaPositions: { row: number; col: number }[] = [];
  for (const match of matches) {
    if (match.length >= 4) {
      const centerIndex = Math.floor(match.length / 2);
      prajnaPositions.push({
        row: match.cells[centerIndex].row,
        col: match.cells[centerIndex].col,
      });
    }
  }
  return prajnaPositions;
}

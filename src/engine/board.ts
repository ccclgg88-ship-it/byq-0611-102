import { Cell, BOARD_SIZE, YUN_TYPES, YunType, LevelConfig, PRAJNA_RADIUS } from '../types/game';
import { findMatches } from './matcher';
import { isDeadBoard } from './deadcheck';

export function createBoard(levelConfig?: LevelConfig): Cell[][] {
  if (levelConfig?.initialBoard) {
    return buildFromInitial(levelConfig.initialBoard);
  }

  let cells: Cell[][];
  let attempts = 0;
  const maxAttempts = 1000;

  do {
    cells = generateRandomBoard();
    attempts++;
  } while (attempts < maxAttempts && (findMatches(cells).length > 0 || isDeadBoard(cells)));

  return cells;
}

function buildFromInitial(initialBoard: number[][]): Cell[][] {
  const cells: Cell[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    cells[r] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      const yunIndex = initialBoard[r][c];
      cells[r][c] = {
        yun: YUN_TYPES[yunIndex] || YUN_TYPES[0],
        isPrajna: false,
        row: r,
        col: c,
      };
    }
  }
  return cells;
}

function generateRandomBoard(): Cell[][] {
  const cells: Cell[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    cells[r] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      cells[r][c] = {
        yun: randomYunForPosition(cells, r, c),
        isPrajna: false,
        row: r,
        col: c,
      };
    }
  }
  return cells;
}

function randomYunForPosition(cells: Cell[][], row: number, col: number): YunType {
  const forbidden: Set<YunType> = new Set();

  if (col >= 2 &&
    cells[row][col - 1]?.yun === cells[row][col - 2]?.yun) {
    forbidden.add(cells[row][col - 1].yun);
  }

  if (row >= 2 &&
    cells[row - 1]?.[col]?.yun === cells[row - 2]?.[col]?.yun) {
    forbidden.add(cells[row - 1][col].yun);
  }

  const available = YUN_TYPES.filter(y => !forbidden.has(y));
  return available[Math.floor(Math.random() * available.length)];
}

export function removeMatches(
  cells: (Cell | null)[][],
  matchedPositions: Set<string>,
  prajnaPositions: { row: number; col: number }[]
): number[] {
  const affectedCols = new Set<number>();

  for (const key of matchedPositions) {
    const [r, c] = key.split(',').map(Number);
    cells[r][c] = null;
    affectedCols.add(c);
  }

  for (const pos of prajnaPositions) {
    for (let dr = -PRAJNA_RADIUS; dr <= PRAJNA_RADIUS; dr++) {
      for (let dc = -PRAJNA_RADIUS; dc <= PRAJNA_RADIUS; dc++) {
        const nr = pos.row + dr;
        const nc = pos.col + dc;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
          cells[nr][nc] = null;
          affectedCols.add(nc);
        }
      }
    }
  }

  return Array.from(affectedCols);
}

export function applyGravity(cells: (Cell | null)[][]): boolean {
  let moved = false;

  for (let c = 0; c < BOARD_SIZE; c++) {
    let writeRow = BOARD_SIZE - 1;
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      if (cells[r][c] !== null) {
        const cell = cells[r][c]!;
        if (r !== writeRow) {
          moved = true;
          cell.row = writeRow;
          cell.col = c;
          cells[writeRow][c] = cell;
          cells[r][c] = null;
        }
        writeRow--;
      }
    }

    for (let r = writeRow; r >= 0; r--) {
      moved = true;
      cells[r][c] = {
        yun: YUN_TYPES[Math.floor(Math.random() * YUN_TYPES.length)],
        isPrajna: false,
        row: r,
        col: c,
      };
    }
  }

  return moved;
}

export function cloneCells(cells: (Cell | null)[][]): (Cell | null)[][] {
  const cloned: (Cell | null)[][] = [];
  for (let r = 0; r < cells.length; r++) {
    cloned[r] = [];
    for (let c = 0; c < cells[r].length; c++) {
      const cell = cells[r][c];
      if (cell) {
        cloned[r][c] = {
          yun: cell.yun,
          isPrajna: cell.isPrajna,
          row: cell.row,
          col: cell.col,
        };
      } else {
        cloned[r][c] = null;
      }
    }
  }
  return cloned;
}

import { describe, it, expect } from 'vitest';
import { findMatches, findAllMatchedPositions, detectPrajnaCreation } from '../matcher';
import { calculateComboMultiplier } from '../combo';
import { calculateMatchScore, countYunEliminated } from '../scorer';
import { isDeadBoard } from '../deadcheck';
import { shuffleBoard } from '../shuffler';
import { createBoard, removeMatches, applyGravity, cloneCells } from '../board';
import { Cell, MatchGroup, YunType, YUN_TYPES, BOARD_SIZE, BASE_SCORE, COMBO_MULTIPLIER, MAX_COMBO_MULTIPLIER, PRAJNA_RADIUS } from '../../types/game';

function makeCell(row: number, col: number, yun: YunType, isPrajna = false): Cell {
  return { yun, isPrajna, row, col };
}

function buildBoard(layout: YunType[][]): Cell[][] {
  return layout.map((row, r) => row.map((yun, c) => makeCell(r, c, yun)));
}

function uniformBoard(yun: YunType): Cell[][] {
  return Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => makeCell(r, c, yun))
  );
}

function deadBoardPattern(): Cell[][] {
  const types: YunType[] = ['form', 'feeling', 'perception'];
  const layout: YunType[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row: YunType[] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      const shift = (r * 2) % 3;
      row.push(types[(c + shift) % 3]);
    }
    layout.push(row);
  }
  return buildBoard(layout);
}

function boardWithHorizontalMatch(): Cell[][] {
  const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[c % YUN_TYPES.length])
  );
  layout[3][0] = 'form';
  layout[3][1] = 'form';
  layout[3][2] = 'form';
  return buildBoard(layout);
}

function boardWithVerticalMatch(): Cell[][] {
  const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[(r + c) % YUN_TYPES.length])
  );
  layout[0][3] = 'feeling';
  layout[1][3] = 'feeling';
  layout[2][3] = 'feeling';
  layout[3][3] = 'volition';
  return buildBoard(layout);
}

describe('消除判定 (Matcher)', () => {
  describe('findMatches', () => {
    it('检测横向3连消', () => {
      const cells = boardWithHorizontalMatch();
      const matches = findMatches(cells);
      const horizontal = matches.filter(m => m.cells[0].row === m.cells[1].row);
      expect(horizontal.length).toBeGreaterThanOrEqual(1);
      const h3 = horizontal.find(m => m.yun === 'form' && m.length === 3);
      expect(h3).toBeDefined();
      expect(h3!.cells).toEqual([
        { row: 3, col: 0 },
        { row: 3, col: 1 },
        { row: 3, col: 2 },
      ]);
    });

    it('检测纵向3连消', () => {
      const cells = boardWithVerticalMatch();
      const matches = findMatches(cells);
      const vertical = matches.filter(m => m.cells[0].col === m.cells[1].col);
      expect(vertical.length).toBeGreaterThanOrEqual(1);
      const v3 = vertical.find(m => m.yun === 'feeling' && m.length === 3);
      expect(v3).toBeDefined();
      expect(v3!.cells[0]).toEqual({ row: 0, col: 3 });
      expect(v3!.cells[1]).toEqual({ row: 1, col: 3 });
      expect(v3!.cells[2]).toEqual({ row: 2, col: 3 });
    });

    it('检测4连消', () => {
      const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, () =>
        Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[c % YUN_TYPES.length])
      );
      layout[0][0] = 'form';
      layout[0][1] = 'form';
      layout[0][2] = 'form';
      layout[0][3] = 'form';
      const cells = buildBoard(layout);
      const matches = findMatches(cells);
      const m4 = matches.find(m => m.yun === 'form' && m.length === 4);
      expect(m4).toBeDefined();
      expect(m4!.length).toBe(4);
    });

    it('检测5连消', () => {
      const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, () =>
        Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[c % YUN_TYPES.length])
      );
      layout[2][1] = 'perception';
      layout[3][1] = 'perception';
      layout[4][1] = 'perception';
      layout[5][1] = 'perception';
      layout[6][1] = 'perception';
      const cells = buildBoard(layout);
      const matches = findMatches(cells);
      const m5 = matches.find(m => m.yun === 'perception' && m.length === 5);
      expect(m5).toBeDefined();
      expect(m5!.length).toBe(5);
      expect(m5!.cells).toEqual([
        { row: 2, col: 1 },
        { row: 3, col: 1 },
        { row: 4, col: 1 },
        { row: 5, col: 1 },
        { row: 6, col: 1 },
      ]);
    });

    it('同一棋盘检测多个独立匹配', () => {
      const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, () =>
        Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[c % YUN_TYPES.length])
      );
      layout[0][0] = 'form';
      layout[0][1] = 'form';
      layout[0][2] = 'form';
      layout[5][4] = 'volition';
      layout[6][4] = 'volition';
      layout[7][4] = 'volition';
      const cells = buildBoard(layout);
      const matches = findMatches(cells);
      expect(matches.length).toBeGreaterThanOrEqual(2);
      const formMatch = matches.find(m => m.yun === 'form');
      const volitionMatch = matches.find(m => m.yun === 'volition');
      expect(formMatch).toBeDefined();
      expect(volitionMatch).toBeDefined();
    });

    it('无3连消的棋盘返回空数组', () => {
      const cells = deadBoardPattern();
      const matches = findMatches(cells);
      expect(matches).toEqual([]);
    });

    it('全是同类型的棋盘检测为长连消', () => {
      const cells = uniformBoard('consciousness');
      const matches = findMatches(cells);
      expect(matches.length).toBeGreaterThan(0);
      for (const m of matches) {
        expect(m.length).toBeGreaterThanOrEqual(3);
        expect(m.yun).toBe('consciousness');
      }
    });
  });

  describe('findAllMatchedPositions', () => {
    it('收集所有匹配位置为去重集合', () => {
      const matches: MatchGroup[] = [
        { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }], yun: 'form', length: 3 },
        { cells: [{ row: 0, col: 2 }, { row: 1, col: 2 }, { row: 2, col: 2 }], yun: 'form', length: 3 },
      ];
      const positions = findAllMatchedPositions(matches);
      expect(positions.size).toBe(5);
      expect(positions.has('0,0')).toBe(true);
      expect(positions.has('0,1')).toBe(true);
      expect(positions.has('0,2')).toBe(true);
      expect(positions.has('1,2')).toBe(true);
      expect(positions.has('2,2')).toBe(true);
    });

    it('空匹配返回空集合', () => {
      const positions = findAllMatchedPositions([]);
      expect(positions.size).toBe(0);
    });

    it('无重叠位置时集合大小等于所有单元格数', () => {
      const matches: MatchGroup[] = [
        { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }], yun: 'form', length: 3 },
        { cells: [{ row: 3, col: 4 }, { row: 3, col: 5 }, { row: 3, col: 6 }], yun: 'feeling', length: 3 },
      ];
      const positions = findAllMatchedPositions(matches);
      expect(positions.size).toBe(6);
    });
  });

  describe('detectPrajnaCreation', () => {
    it('4连消返回中心位置', () => {
      const matches: MatchGroup[] = [
        { cells: [{ row: 2, col: 0 }, { row: 2, col: 1 }, { row: 2, col: 2 }, { row: 2, col: 3 }], yun: 'form', length: 4 },
      ];
      const prajna = detectPrajnaCreation(matches);
      expect(prajna.length).toBe(1);
      expect(prajna[0]).toEqual({ row: 2, col: 2 });
    });

    it('5连消返回中心位置', () => {
      const matches: MatchGroup[] = [
        { cells: [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 0 }, { row: 3, col: 0 }, { row: 4, col: 0 }], yun: 'feeling', length: 5 },
      ];
      const prajna = detectPrajnaCreation(matches);
      expect(prajna.length).toBe(1);
      expect(prajna[0]).toEqual({ row: 2, col: 0 });
    });

    it('3连消不产生般若', () => {
      const matches: MatchGroup[] = [
        { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }], yun: 'form', length: 3 },
      ];
      const prajna = detectPrajnaCreation(matches);
      expect(prajna).toEqual([]);
    });

    it('多个4+连消返回多个般若位置', () => {
      const matches: MatchGroup[] = [
        { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }], yun: 'form', length: 4 },
        { cells: [{ row: 2, col: 5 }, { row: 3, col: 5 }, { row: 4, col: 5 }, { row: 5, col: 5 }], yun: 'feeling', length: 4 },
      ];
      const prajna = detectPrajnaCreation(matches);
      expect(prajna.length).toBe(2);
    });

    it('空匹配返回空数组', () => {
      expect(detectPrajnaCreation([])).toEqual([]);
    });
  });
});

describe('Combo 倍率', () => {
  it('combo 0 → 倍率 1', () => {
    expect(calculateComboMultiplier(0)).toBe(1);
  });

  it('combo 1 → 倍率 1.5', () => {
    expect(calculateComboMultiplier(1)).toBeCloseTo(1.5);
  });

  it('combo 2 → 倍率 2.25', () => {
    expect(calculateComboMultiplier(2)).toBeCloseTo(2.25);
  });

  it('combo 3 → 倍率 3.375', () => {
    expect(calculateComboMultiplier(3)).toBeCloseTo(3.375);
  });

  it('combo 4+ → 倍率封顶 5', () => {
    expect(calculateComboMultiplier(4)).toBe(MAX_COMBO_MULTIPLIER);
    expect(calculateComboMultiplier(5)).toBe(MAX_COMBO_MULTIPLIER);
    expect(calculateComboMultiplier(10)).toBe(MAX_COMBO_MULTIPLIER);
  });

  it('负数 combo → 倍率 1', () => {
    expect(calculateComboMultiplier(-1)).toBe(1);
  });
});

describe('得分计算', () => {
  it('单个3连消基础得分 (3 * 10 * 1 = 30)', () => {
    const matches: MatchGroup[] = [
      { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }], yun: 'form', length: 3 },
    ];
    expect(calculateMatchScore(matches, 0)).toBe(30);
  });

  it('带 combo 倍率的得分', () => {
    const matches: MatchGroup[] = [
      { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }], yun: 'form', length: 3 },
    ];
    expect(calculateMatchScore(matches, 1)).toBe(Math.floor(3 * BASE_SCORE * COMBO_MULTIPLIER));
  });

  it('多个匹配的总得分', () => {
    const matches: MatchGroup[] = [
      { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }], yun: 'form', length: 3 },
      { cells: [{ row: 5, col: 4 }, { row: 5, col: 5 }, { row: 5, col: 6 }], yun: 'feeling', length: 3 },
    ];
    expect(calculateMatchScore(matches, 0)).toBe(60);
  });

  it('4连消得分按4个单元格计算', () => {
    const matches: MatchGroup[] = [
      { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }], yun: 'form', length: 4 },
    ];
    expect(calculateMatchScore(matches, 0)).toBe(40);
  });

  it('空匹配得分为0', () => {
    expect(calculateMatchScore([], 0)).toBe(0);
  });

  describe('countYunEliminated', () => {
    it('统计各类蕴的消除数量', () => {
      const matches: MatchGroup[] = [
        { cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }], yun: 'form', length: 3 },
        { cells: [{ row: 2, col: 3 }, { row: 2, col: 4 }], yun: 'feeling', length: 2 },
        { cells: [{ row: 5, col: 5 }, { row: 6, col: 5 }, { row: 7, col: 5 }], yun: 'form', length: 3 },
      ];
      const counts = countYunEliminated(matches);
      expect(counts.form).toBe(6);
      expect(counts.feeling).toBe(2);
      expect(counts.perception).toBe(0);
      expect(counts.volition).toBe(0);
      expect(counts.consciousness).toBe(0);
    });

    it('空匹配返回全零', () => {
      const counts = countYunEliminated([]);
      for (const yun of YUN_TYPES) {
        expect(counts[yun]).toBe(0);
      }
    });

    it('每种蕴类型都有消除', () => {
      const matches: MatchGroup[] = YUN_TYPES.map((yun, i) => ({
        cells: [{ row: i, col: 0 }, { row: i, col: 1 }, { row: i, col: 2 }],
        yun,
        length: 3,
      }));
      const counts = countYunEliminated(matches);
      for (const yun of YUN_TYPES) {
        expect(counts[yun]).toBe(3);
      }
    });
  });
});

describe('死局检测', () => {
  it('存在可行交换的棋盘不是死局', () => {
    const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, (_, r) =>
      Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[(r + c) % YUN_TYPES.length])
    );
    layout[3][3] = 'form';
    layout[3][4] = 'form';
    layout[3][5] = 'form';
    const cells = buildBoard(layout);
    expect(isDeadBoard(cells)).toBe(false);
  });

  it('无任何交换可产生匹配的棋盘是死局', () => {
    const cells = deadBoardPattern();
    expect(isDeadBoard(cells)).toBe(true);
  });

  it('均匀填充相同类型的棋盘不是死局', () => {
    const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, () => 'form')
    );
    const cells = buildBoard(layout);
    expect(isDeadBoard(cells)).toBe(false);
  });

  it('createBoard 生成的棋盘不是死局', () => {
    const cells = createBoard();
    expect(isDeadBoard(cells)).toBe(false);
  });
});

describe('洗牌算法', () => {
  it('洗牌后棋盘无初始匹配（成功时）', () => {
    const cells = createBoard();
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        cells[r][c].yun = YUN_TYPES[(r * 3 + c * 7) % YUN_TYPES.length];
      }
    }
    const result = shuffleBoard(cells, 200);
    if (result) {
      const matches = findMatches(cells);
      expect(matches.length).toBe(0);
    }
  });

  it('洗牌后棋盘不是死局', () => {
    const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[c % YUN_TYPES.length])
    );
    layout[0][0] = 'form';
    layout[0][1] = 'form';
    layout[0][2] = 'form';
    const cells = buildBoard(layout);
    const result = shuffleBoard(cells);
    if (result) {
      expect(isDeadBoard(cells)).toBe(false);
    }
  });

  it('洗牌后棋盘尺寸不变', () => {
    const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[c % YUN_TYPES.length])
    );
    layout[0][0] = 'form';
    layout[0][1] = 'form';
    layout[0][2] = 'form';
    const cells = buildBoard(layout);
    shuffleBoard(cells);
    expect(cells.length).toBe(BOARD_SIZE);
    for (const row of cells) {
      expect(row.length).toBe(BOARD_SIZE);
    }
  });

  it('洗牌后每个单元格坐标正确', () => {
    const layout: YunType[][] = Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[c % YUN_TYPES.length])
    );
    layout[0][0] = 'form';
    layout[0][1] = 'form';
    layout[0][2] = 'form';
    const cells = buildBoard(layout);
    shuffleBoard(cells);
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        expect(cells[r][c].row).toBe(r);
        expect(cells[r][c].col).toBe(c);
      }
    }
  });
});

describe('棋盘管理', () => {
  describe('createBoard', () => {
    it('返回 8x8 棋盘', () => {
      const cells = createBoard();
      expect(cells.length).toBe(BOARD_SIZE);
      for (const row of cells) {
        expect(row.length).toBe(BOARD_SIZE);
      }
    });

    it('生成的棋盘无初始3+匹配', () => {
      const cells = createBoard();
      const matches = findMatches(cells);
      expect(matches.length).toBe(0);
    });

    it('每个单元格坐标正确', () => {
      const cells = createBoard();
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          expect(cells[r][c].row).toBe(r);
          expect(cells[r][c].col).toBe(c);
        }
      }
    });

    it('所有单元格的 yun 为有效类型', () => {
      const cells = createBoard();
      for (const row of cells) {
        for (const cell of row) {
          expect(YUN_TYPES).toContain(cell.yun);
        }
      }
    });

    it('支持通过 LevelConfig 初始布局创建', () => {
      const initial: number[][] = Array.from({ length: BOARD_SIZE }, (_, r) =>
        Array.from({ length: BOARD_SIZE }, (_, c) => (r + c) % YUN_TYPES.length)
      );
      const cells = createBoard({ id: 1, targetScore: 100, maxMoves: 20, stars: [50, 100, 200], initialBoard: initial });
      expect(cells[0][0].yun).toBe(YUN_TYPES[0]);
      expect(cells[0][1].yun).toBe(YUN_TYPES[1]);
    });
  });

  describe('removeMatches', () => {
    it('将匹配位置设为 null', () => {
      const cells: (Cell | null)[][] = buildBoard(
        Array.from({ length: BOARD_SIZE }, () =>
          Array.from({ length: BOARD_SIZE }, () => 'form')
        )
      );
      const matched = new Set<string>(['0,0', '0,1', '0,2']);
      const affected = removeMatches(cells, matched, []);
      expect(cells[0][0]).toBeNull();
      expect(cells[0][1]).toBeNull();
      expect(cells[0][2]).toBeNull();
      expect(cells[0][3]).not.toBeNull();
      expect(affected).toContain(0);
    });

    it('般若位置清除周围半径内单元格', () => {
      const cells: (Cell | null)[][] = buildBoard(
        Array.from({ length: BOARD_SIZE }, () =>
          Array.from({ length: BOARD_SIZE }, () => 'form')
        )
      );
      const matched = new Set<string>(['3,3']);
      const prajnaPositions = [{ row: 3, col: 3 }];
      removeMatches(cells, matched, prajnaPositions);
      for (let dr = -PRAJNA_RADIUS; dr <= PRAJNA_RADIUS; dr++) {
        for (let dc = -PRAJNA_RADIUS; dc <= PRAJNA_RADIUS; dc++) {
          expect(cells[3 + dr][3 + dc]).toBeNull();
        }
      }
    });

    it('返回受影响的列', () => {
      const cells: (Cell | null)[][] = buildBoard(
        Array.from({ length: BOARD_SIZE }, () =>
          Array.from({ length: BOARD_SIZE }, () => 'form')
        )
      );
      const matched = new Set<string>(['0,2', '1,2', '2,2']);
      const affected = removeMatches(cells, matched, []);
      expect(affected).toContain(2);
    });

    it('空匹配不移除任何单元格', () => {
      const cells: (Cell | null)[][] = buildBoard(
        Array.from({ length: BOARD_SIZE }, () =>
          Array.from({ length: BOARD_SIZE }, () => 'form')
        )
      );
      const matched = new Set<string>();
      removeMatches(cells, matched, []);
      for (const row of cells) {
        for (const cell of row) {
          expect(cell).not.toBeNull();
        }
      }
    });
  });

  describe('applyGravity', () => {
    it('空位被上方单元格填充', () => {
      const cells: (Cell | null)[][] = Array.from({ length: BOARD_SIZE }, (_, r) =>
        Array.from({ length: BOARD_SIZE }, (_, c) => makeCell(r, c, 'form'))
      );
      cells[7][0] = null;
      cells[6][0] = null;
      const moved = applyGravity(cells);
      expect(moved).toBe(true);
      expect(cells[7][0]).not.toBeNull();
      expect(cells[6][0]).not.toBeNull();
    });

    it('顶部空位生成新单元格', () => {
      const cells: (Cell | null)[][] = Array.from({ length: BOARD_SIZE }, (_, r) =>
        Array.from({ length: BOARD_SIZE }, (_, c) => makeCell(r, c, 'form'))
      );
      cells[0][0] = null;
      cells[1][0] = null;
      applyGravity(cells);
      for (let r = 0; r < BOARD_SIZE; r++) {
        expect(cells[r][0]).not.toBeNull();
      }
    });

    it('无空位时返回 false', () => {
      const cells: (Cell | null)[][] = Array.from({ length: BOARD_SIZE }, (_, r) =>
        Array.from({ length: BOARD_SIZE }, (_, c) => makeCell(r, c, 'form'))
      );
      const moved = applyGravity(cells);
      expect(moved).toBe(false);
    });

    it('重力下落后单元格坐标更新', () => {
      const cells: (Cell | null)[][] = Array.from({ length: BOARD_SIZE }, (_, r) =>
        Array.from({ length: BOARD_SIZE }, (_, c) => makeCell(r, c, 'form'))
      );
      cells[0][0] = null;
      applyGravity(cells);
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (cells[r][c]) {
            expect(cells[r][c]!.row).toBe(r);
            expect(cells[r][c]!.col).toBe(c);
          }
        }
      }
    });

    it('下落后棋盘无 null', () => {
      const cells: (Cell | null)[][] = Array.from({ length: BOARD_SIZE }, (_, r) =>
        Array.from({ length: BOARD_SIZE }, (_, c) => makeCell(r, c, 'form'))
      );
      cells[0][3] = null;
      cells[2][3] = null;
      cells[5][3] = null;
      applyGravity(cells);
      for (let r = 0; r < BOARD_SIZE; r++) {
        expect(cells[r][3]).not.toBeNull();
      }
    });
  });

  describe('cloneCells', () => {
    it('深拷贝：修改克隆不影响原棋盘', () => {
      const original = buildBoard(
        Array.from({ length: BOARD_SIZE }, (_, r) =>
          Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[(r + c) % YUN_TYPES.length])
        )
      );
      const cloned = cloneCells(original);
      cloned[0][0].yun = 'consciousness';
      cloned[0][0].isPrajna = true;
      expect(original[0][0].yun).not.toBe('consciousness');
      expect(original[0][0].isPrajna).toBe(false);
    });

    it('克隆棋盘内容与原棋盘一致', () => {
      const original = buildBoard(
        Array.from({ length: BOARD_SIZE }, (_, r) =>
          Array.from({ length: BOARD_SIZE }, (_, c) => YUN_TYPES[(r * 3 + c * 7) % YUN_TYPES.length])
        )
      );
      const cloned = cloneCells(original);
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          expect(cloned[r][c].yun).toBe(original[r][c].yun);
          expect(cloned[r][c].isPrajna).toBe(original[r][c].isPrajna);
          expect(cloned[r][c].row).toBe(original[r][c].row);
          expect(cloned[r][c].col).toBe(original[r][c].col);
        }
      }
    });

    it('克隆是独立对象，不是引用', () => {
      const original = createBoard();
      const cloned = cloneCells(original);
      expect(cloned).not.toBe(original);
      for (let r = 0; r < BOARD_SIZE; r++) {
        expect(cloned[r]).not.toBe(original[r]);
        for (let c = 0; c < BOARD_SIZE; c++) {
          expect(cloned[r][c]).not.toBe(original[r][c]);
        }
      }
    });
  });
});

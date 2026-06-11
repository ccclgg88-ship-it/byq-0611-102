import {
  Cell,
  GamePhase,
  YunType,
  BOARD_SIZE,
  YUN_LABELS,
  YUN_COLORS,
} from '../types/game';

export class BoardRenderer {
  private ctx: CanvasRenderingContext2D;
  private cellSize: number;
  private boardPixelSize: number;
  private animTime: number = 0;

  constructor(ctx: CanvasRenderingContext2D, cellSize: number) {
    this.ctx = ctx;
    this.cellSize = cellSize;
    this.boardPixelSize = cellSize * BOARD_SIZE;
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.boardPixelSize, this.boardPixelSize);
  }

  drawBoard(
    cells: Cell[][],
    selectedCell: { row: number; col: number } | null,
    matchPositions: Set<string>,
    phase: GamePhase
  ): void {
    this.animTime = performance.now();
    this.drawBackground();

    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = cells[r][c];
        const isSelected =
          selectedCell !== null &&
          selectedCell.row === r &&
          selectedCell.col === c;
        const isMatched = matchPositions.has(`${r},${c}`);
        this.drawCell(cell, isSelected, isMatched, phase);
      }
    }
  }

  private drawBackground(): void {
    const { ctx, boardPixelSize } = this;
    const radius = 12;

    ctx.save();
    ctx.beginPath();
    this.roundRect(0, 0, boardPixelSize, boardPixelSize, radius);
    ctx.fillStyle = 'rgba(20, 20, 35, 0.85)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < BOARD_SIZE; i++) {
      const pos = i * this.cellSize;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, boardPixelSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(boardPixelSize, pos);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCell(
    cell: Cell,
    isSelected: boolean,
    isMatched: boolean,
    phase: GamePhase
  ): void {
    const { ctx, cellSize } = this;
    const padding = 2;
    const x = cell.col * cellSize + padding;
    const y = cell.row * cellSize + padding;
    const size = cellSize - padding * 2;
    const radius = size * 0.15;
    const color = YUN_COLORS[cell.yun];
    const label = YUN_LABELS[cell.yun];

    let scale = 1;
    let alpha = 1;

    if (isMatched && phase === 'matching') {
      const pulse = (Math.sin(this.animTime * 0.01) + 1) / 2;
      scale = 1 - pulse * 0.3;
      alpha = 1 - pulse * 0.5;
    }

    ctx.save();
    ctx.globalAlpha = alpha;

    const cx = cell.col * cellSize + cellSize / 2;
    const cy = cell.row * cellSize + cellSize / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    const grad = ctx.createLinearGradient(x, y, x, y + size);
    grad.addColorStop(0, this.lightenColor(color, 20));
    grad.addColorStop(1, color);

    ctx.beginPath();
    this.roundRect(x, y, size, size, radius);
    ctx.fillStyle = grad;
    ctx.fill();

    if (isSelected) {
      const pulseVal = (Math.sin(this.animTime * 0.006) + 1) / 2;
      const glowAlpha = 0.6 + pulseVal * 0.4;
      ctx.save();
      ctx.shadowColor = '#d4a843';
      ctx.shadowBlur = 8 + pulseVal * 6;
      ctx.strokeStyle = `rgba(212, 168, 67, ${glowAlpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      this.roundRect(x, y, size, size, radius);
      ctx.stroke();
      ctx.restore();
    }

    if (isMatched && phase === 'matching') {
      const fadeAlpha = alpha * 0.6;
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${fadeAlpha})`;
      ctx.beginPath();
      this.roundRect(x, y, size, size, radius);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${size * 0.45}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 1);

    if (cell.isPrajna) {
      this.drawPrajnaOverlay(cx, cy, size);
    }

    ctx.restore();
  }

  private drawPrajnaOverlay(cx: number, cy: number, cellPixelSize: number): void {
    const { ctx } = this;
    const d = cellPixelSize * 0.18;

    ctx.save();
    ctx.shadowColor = '#ffe082';
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.moveTo(cx, cy - d);
    ctx.lineTo(cx + d, cy);
    ctx.lineTo(cx, cy + d);
    ctx.lineTo(cx - d, cy);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `bold ${cellPixelSize * 0.18}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 224, 130, 0.9)';
    ctx.fillText('般若', cx, cy - cellPixelSize * 0.28);
    ctx.restore();
  }

  updateSize(cellSize: number): void {
    this.cellSize = cellSize;
    this.boardPixelSize = cellSize * BOARD_SIZE;
  }

  private roundRect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const { ctx } = this;
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private lightenColor(hex: string, amount: number): string {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.min(255, ((num >> 16) & 0xff) + amount);
    const g = Math.min(255, ((num >> 8) & 0xff) + amount);
    const b = Math.min(255, (num & 0xff) + amount);
    return `rgb(${r},${g},${b})`;
  }
}

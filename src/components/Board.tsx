import { useRef, useEffect, useCallback, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { useAppStore } from '@/store/appStore';
import {
  playMatchSound,
  playComboSound,
  playPrajnaSound,
  playSwapSound,
  setAudioEnabled,
} from '@/utils/audio';
import {
  BOARD_SIZE,
  YUN_LABELS,
  YUN_COLORS,
  Cell,
  BASE_SCORE,
} from '@/types/game';
import { calculateComboMultiplier } from '@/engine/combo';

interface ScorePopup {
  id: number;
  x: number;
  y: number;
  value: number;
  combo: number;
  createdAt: number;
}

const CELL_GAP = 4;
const MATCH_DELAY = 350;
const FALL_DELAY = 300;
const CHECK_DELAY = 120;
const POPUP_LIFETIME = 1000;

class BoardRenderer {
  private ctx: CanvasRenderingContext2D;
  private cellSize: number;
  private canvasSize: number;

  constructor(ctx: CanvasRenderingContext2D, canvasSize: number) {
    this.ctx = ctx;
    this.canvasSize = canvasSize;
    this.cellSize = canvasSize / BOARD_SIZE;
  }

  updateSize(canvasSize: number) {
    this.canvasSize = canvasSize;
    this.cellSize = canvasSize / BOARD_SIZE;
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvasSize, this.canvasSize);
    this.ctx.fillStyle = '#0d0d2b';
    this.ctx.fillRect(0, 0, this.canvasSize, this.canvasSize);
  }

  drawGrid() {
    this.ctx.strokeStyle = 'rgba(212,168,67,0.08)';
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= BOARD_SIZE; i++) {
      const pos = i * this.cellSize;
      this.ctx.beginPath();
      this.ctx.moveTo(pos, 0);
      this.ctx.lineTo(pos, this.canvasSize);
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.moveTo(0, pos);
      this.ctx.lineTo(this.canvasSize, pos);
      this.ctx.stroke();
    }
  }

  drawBoard(
    cells: Cell[][],
    selectedCell: { row: number; col: number } | null,
    matchedPositions: Set<string>,
    matchProgress: number
  ) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = cells[r]?.[c];
        if (!cell || !cell.yun) continue;

        const x = c * this.cellSize + CELL_GAP;
        const y = r * this.cellSize + CELL_GAP;
        const size = this.cellSize - CELL_GAP * 2;
        const key = `${r},${c}`;
        const isMatched = matchedPositions.has(key);
        const isSelected = selectedCell?.row === r && selectedCell?.col === c;

        this.ctx.save();

        if (isMatched) {
          this.ctx.globalAlpha = 1 - matchProgress * 0.8;
        }

        this.ctx.fillStyle = YUN_COLORS[cell.yun];
        this.roundRect(x, y, size, size, 8);
        this.ctx.fill();

        this.ctx.fillStyle = 'rgba(255,255,255,0.12)';
        this.roundRect(x, y, size, size * 0.45, 8);
        this.ctx.fill();

        this.ctx.fillStyle = '#fff';
        this.ctx.font = `bold ${size * 0.42}px "Noto Serif SC", serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(YUN_LABELS[cell.yun], x + size / 2, y + size / 2 + 1);

        if (cell.isPrajna) {
          const pulse = 0.3 + 0.15 * Math.sin(Date.now() / 300);
          this.ctx.strokeStyle = `rgba(255,215,0,${pulse + 0.4})`;
          this.ctx.lineWidth = 2.5;
          this.roundRect(x - 2, y - 2, size + 4, size + 4, 10);
          this.ctx.stroke();
          this.ctx.fillStyle = `rgba(255,215,0,${pulse * 0.3})`;
          this.roundRect(x, y, size, size, 8);
          this.ctx.fill();
        }

        if (isSelected) {
          this.ctx.strokeStyle = '#d4a843';
          this.ctx.lineWidth = 3;
          this.ctx.shadowColor = '#d4a843';
          this.ctx.shadowBlur = 12;
          this.roundRect(x - 2, y - 2, size + 4, size + 4, 10);
          this.ctx.stroke();
        }

        if (isMatched) {
          this.ctx.fillStyle = `rgba(255,255,255,${matchProgress * 0.5})`;
          this.roundRect(x, y, size, size, 8);
          this.ctx.fill();
        }

        this.ctx.restore();
      }
    }
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number) {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + w - r, y);
    this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    this.ctx.lineTo(x + w, y + h - r);
    this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.ctx.lineTo(x + r, y + h);
    this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    this.ctx.lineTo(x, y + r);
    this.ctx.quadraticCurveTo(x, y, x + r, y);
    this.ctx.closePath();
  }
}

function useGameLoop() {
  const phase = useGameStore((s) => s.phase);
  const processMatches = useGameStore((s) => s.processMatches);
  const applyGravity = useGameStore((s) => s.applyGravity);
  const checkDeadBoard = useGameStore((s) => s.checkDeadBoard);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    if (phase === 'matching') {
      timer = setTimeout(() => processMatches(), MATCH_DELAY);
    } else if (phase === 'falling') {
      timer = setTimeout(() => applyGravity(), FALL_DELAY);
    } else if (phase === 'checking') {
      timer = setTimeout(() => checkDeadBoard(), CHECK_DELAY);
    }

    return () => clearTimeout(timer);
  }, [phase, processMatches, applyGravity, checkDeadBoard]);
}

export default function Board() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<BoardRenderer | null>(null);
  const rafRef = useRef(0);
  const animStartRef = useRef(0);
  const prevPhaseRef = useRef('');
  const popupIdRef = useRef(0);

  const [canvasSize, setCanvasSize] = useState(0);
  const [popups, setPopups] = useState<ScorePopup[]>([]);

  const cells = useGameStore((s) => s.cells);
  const phase = useGameStore((s) => s.phase);
  const selectedCell = useGameStore((s) => s.selectedCell);
  const selectCell = useGameStore((s) => s.selectCell);
  const currentMatches = useGameStore((s) => s.currentMatches);
  const comboCount = useGameStore((s) => s.comboCount);
  const isPaused = useGameStore((s) => s.isPaused);
  const soundEnabled = useAppStore((s) => s.soundEnabled);

  useEffect(() => {
    setAudioEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const size = Math.floor(
          Math.min(entry.contentRect.width, entry.contentRect.height)
        );
        setCanvasSize(size);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!canvasRef.current || canvasSize === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvasRef.current.width = canvasSize * dpr;
    canvasRef.current.height = canvasSize * dpr;
    canvasRef.current.style.width = `${canvasSize}px`;
    canvasRef.current.style.height = `${canvasSize}px`;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (rendererRef.current) {
        rendererRef.current.updateSize(canvasSize);
      } else {
        rendererRef.current = new BoardRenderer(ctx, canvasSize);
      }
    }
  }, [canvasSize]);

  useEffect(() => {
    if (phase === 'matching') {
      animStartRef.current = Date.now();
    }
    prevPhaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (prevPhaseRef.current === 'selected' && phase === 'matching') {
      playSwapSound();
    }
  }, [phase]);

  useEffect(() => {
    if (currentMatches.length > 0 && phase === 'falling') {
      playMatchSound();
      if (comboCount > 1) {
        playComboSound(comboCount);
      }
      const hasPrajna = currentMatches.some((m) => m.length >= 4);
      if (hasPrajna) {
        playPrajnaSound();
      }
    }
  }, [currentMatches, comboCount, phase]);

  useEffect(() => {
    if (currentMatches.length > 0 && canvasSize > 0) {
      const multiplier = calculateComboMultiplier(comboCount);
      const cellSize = canvasSize / BOARD_SIZE;
      const now = Date.now();
      const newPopups: ScorePopup[] = currentMatches.map((match) => {
        const centerIdx = Math.floor(match.cells.length / 2);
        const center = match.cells[centerIdx];
        const value = Math.floor(match.cells.length * BASE_SCORE * multiplier);
        return {
          id: popupIdRef.current++,
          x: center.col * cellSize + cellSize / 2,
          y: center.row * cellSize,
          value,
          combo: comboCount,
          createdAt: now,
        };
      });
      setPopups((prev) => [...prev, ...newPopups]);
    }
  }, [currentMatches, canvasSize, comboCount]);

  useEffect(() => {
    if (popups.length === 0) return;
    const now = Date.now();
    const alive = popups.filter((p) => now - p.createdAt < POPUP_LIFETIME);
    if (alive.length !== popups.length) {
      setPopups(alive);
    }
    const timer = setTimeout(() => {
      setPopups((prev) =>
        prev.filter((p) => Date.now() - p.createdAt < POPUP_LIFETIME)
      );
    }, 200);
    return () => clearTimeout(timer);
  }, [popups]);

  useEffect(() => {
    if (!rendererRef.current || canvasSize === 0 || cells.length === 0) return;

    const render = () => {
      const renderer = rendererRef.current;
      if (!renderer) return;

      const matchedPositions = new Set<string>();
      if (phase === 'matching') {
        for (const match of currentMatches) {
          for (const cell of match.cells) {
            matchedPositions.add(`${cell.row},${cell.col}`);
          }
        }
      }

      const elapsed = Date.now() - animStartRef.current;
      const matchProgress =
        phase === 'matching' ? Math.min(elapsed / MATCH_DELAY, 1) : 0;

      renderer.clear();
      renderer.drawGrid();
      renderer.drawBoard(cells, selectedCell, matchedPositions, matchProgress);

      if (phase === 'matching' && matchProgress < 1) {
        rafRef.current = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(rafRef.current);
  }, [cells, selectedCell, phase, currentMatches, canvasSize]);

  useGameLoop();

  const getCellFromEvent = useCallback(
    (clientX: number, clientY: number) => {
      if (!canvasRef.current) return null;
      const rect = canvasRef.current.getBoundingClientRect();
      const cellSize = rect.width / BOARD_SIZE;
      const col = Math.floor((clientX - rect.left) / cellSize);
      const row = Math.floor((clientY - rect.top) / cellSize);
      if (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE) {
        return { row, col };
      }
      return null;
    },
    []
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (isPaused) return;
      const pos = getCellFromEvent(e.clientX, e.clientY);
      if (pos) selectCell(pos.row, pos.col);
    },
    [selectCell, isPaused, getCellFromEvent]
  );

  const handleTouch = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (isPaused) return;
      e.preventDefault();
      const touch = e.touches[0];
      const pos = getCellFromEvent(touch.clientX, touch.clientY);
      if (pos) selectCell(pos.row, pos.col);
    },
    [selectCell, isPaused, getCellFromEvent]
  );

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        onTouchStart={handleTouch}
        className="rounded-xl shadow-2xl"
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          boxShadow: '0 0 40px rgba(212,168,67,0.15)',
        }}
      />

      {popups.map((popup) => {
        const age = Date.now() - popup.createdAt;
        const progress = Math.min(age / POPUP_LIFETIME, 1);
        return (
          <div
            key={popup.id}
            className="pointer-events-none absolute font-bold text-yellow-300"
            style={{
              left: popup.x,
              top: popup.y - progress * 40,
              opacity: 1 - progress,
              fontSize: popup.combo > 1 ? '1.25rem' : '1rem',
              textShadow: '0 0 10px rgba(212,168,67,0.8)',
              transform: `translateX(-50%) scale(${1 + progress * 0.2})`,
              transition: 'none',
            }}
          >
            +{popup.value}
          </div>
        );
      })}
    </div>
  );
}

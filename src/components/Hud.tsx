import { Undo2, Pause, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { useAppStore } from '@/store/appStore';
import { YUN_LABELS, YUN_COLORS, MAX_UNDO, YunType } from '@/types/game';
import { calculateComboMultiplier } from '@/engine/combo';

export default function Hud() {
  const score = useGameStore((s) => s.score);
  const movesLeft = useGameStore((s) => s.movesLeft);
  const comboCount = useGameStore((s) => s.comboCount);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const yunEliminated = useGameStore((s) => s.yunEliminated);
  const undoStack = useGameStore((s) => s.undoStack);
  const phase = useGameStore((s) => s.phase);
  const undo = useGameStore((s) => s.undo);
  const togglePause = useGameStore((s) => s.togglePause);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const toggleSound = useAppStore((s) => s.toggleSound);

  const comboMultiplier = comboCount > 0 ? calculateComboMultiplier(comboCount) : 0;
  const canUndo = undoStack.length > 0 && phase === 'idle';

  const targetYun = currentLevel?.targetYun;
  const targetYunKey = typeof targetYun === 'object' && targetYun !== null ? (targetYun as { yun: YunType; count: number }).yun : null;
  const targetYunCount = typeof targetYun === 'object' && targetYun !== null ? (targetYun as { yun: YunType; count: number }).count : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div className="pointer-events-auto flex items-center justify-between p-3">
        <div className="flex flex-col items-start">
          <span className="text-xs text-yellow-400/70">分数</span>
          <span
            className="text-lg font-bold text-yellow-300"
            style={{ textShadow: '0 0 8px rgba(212,168,67,0.3)' }}
          >
            {score}{' '}
            <span className="text-sm font-normal text-yellow-400/50">
              / {currentLevel?.targetScore ?? 0}
            </span>
          </span>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-xs text-yellow-400/70">步数</span>
          <span
            className={`text-lg font-bold ${
              movesLeft <= 5 ? 'text-red-400' : 'text-white'
            }`}
            style={movesLeft <= 5 ? { textShadow: '0 0 8px rgba(231,76,60,0.5)' } : undefined}
          >
            {movesLeft}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={undo}
            disabled={!canUndo}
            className={`relative rounded-lg p-2 transition ${
              canUndo
                ? 'bg-white/10 text-yellow-300 hover:bg-white/20'
                : 'cursor-not-allowed bg-white/5 text-gray-600'
            }`}
            title={`撤销 (${undoStack.length}/${MAX_UNDO})`}
          >
            <Undo2 className="h-5 w-5" />
            {undoStack.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-yellow-600 text-[10px] font-bold text-white">
                {undoStack.length}
              </span>
            )}
          </button>

          <button
            onClick={togglePause}
            className="rounded-lg bg-white/10 p-2 text-yellow-300 transition hover:bg-white/20"
          >
            <Pause className="h-5 w-5" />
          </button>

          <button
            onClick={toggleSound}
            className="rounded-lg bg-white/10 p-2 text-yellow-300 transition hover:bg-white/20"
          >
            {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {targetYunKey && (
        <div className="pointer-events-auto absolute left-3 top-16 flex items-center gap-2 rounded-lg bg-black/30 px-3 py-1.5 backdrop-blur-sm">
          <span
            className="inline-block h-3 w-3 rounded-full"
            style={{ backgroundColor: YUN_COLORS[targetYunKey] }}
          />
          <span className="text-sm text-gray-300">
            {YUN_LABELS[targetYunKey]} {yunEliminated[targetYunKey]} / {targetYunCount}
          </span>
        </div>
      )}

      {comboCount > 0 && (
        <div className="pointer-events-none absolute right-3 top-16 animate-pulse">
          <span
            className="rounded-lg bg-yellow-600/30 px-3 py-1 text-lg font-bold text-yellow-300 backdrop-blur-sm"
            style={{ textShadow: '0 0 12px rgba(212,168,67,0.6)' }}
          >
            ×{comboMultiplier.toFixed(1)}
          </span>
        </div>
      )}
    </div>
  );
}

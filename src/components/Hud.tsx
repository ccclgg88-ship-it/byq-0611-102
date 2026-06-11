import { Undo2, Pause, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { useAppStore } from '@/store/appStore';
import { YUN_LABELS, YUN_COLORS, MAX_UNDO, YunType } from '@/types/game';
import { calculateComboMultiplier } from '@/engine/combo';

interface HudProps {
  onUndo: () => void;
  onPause: () => void;
}

export default function Hud({ onUndo, onPause }: HudProps) {
  const score = useGameStore((s) => s.score);
  const movesLeft = useGameStore((s) => s.movesLeft);
  const comboCount = useGameStore((s) => s.comboCount);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const yunEliminated = useGameStore((s) => s.yunEliminated);
  const undoStack = useGameStore((s) => s.undoStack);
  const phase = useGameStore((s) => s.phase);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const toggleSound = useAppStore((s) => s.toggleSound);

  const comboMultiplier = comboCount > 0 ? calculateComboMultiplier(comboCount) : 0;
  const canUndo = undoStack.length > 0 && (phase === 'idle' || phase === 'selected');

  const targetYun = currentLevel?.targetYun;
  const targetYunKey = typeof targetYun === 'object' && targetYun !== null ? (targetYun as { yun: YunType; count: number }).yun : null;
  const targetYunCount = typeof targetYun === 'object' && targetYun !== null ? (targetYun as { yun: YunType; count: number }).count : 0;

  return (
    <div
      className="flex w-full flex-col gap-1 px-3 pb-2 pt-3"
      style={{
        background: 'linear-gradient(180deg, rgba(13,13,43,0.95) 0%, rgba(13,13,43,0.7) 100%)',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex flex-col items-start">
          <span className="text-[10px] text-yellow-400/60">分数</span>
          <span
            className="text-base font-bold text-yellow-300"
            style={{ textShadow: '0 0 8px rgba(212,168,67,0.3)' }}
          >
            {score}
            <span className="text-xs font-normal text-yellow-400/40">
              /{currentLevel?.targetScore ?? 0}
            </span>
          </span>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-[10px] text-yellow-400/60">步数</span>
          <span
            className={`text-base font-bold ${
              movesLeft <= 5 ? 'text-red-400' : 'text-white'
            }`}
            style={movesLeft <= 5 ? { textShadow: '0 0 8px rgba(231,76,60,0.5)' } : undefined}
          >
            {movesLeft}
          </span>
        </div>

        {comboCount > 0 && (
          <div className="animate-pulse-gold flex flex-col items-center">
            <span className="text-[10px] text-yellow-400/60">连击</span>
            <span
              className="text-base font-bold text-yellow-300"
              style={{ textShadow: '0 0 12px rgba(212,168,67,0.6)' }}
            >
              ×{comboMultiplier.toFixed(1)}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className={`relative rounded-lg p-1.5 transition ${
              canUndo
                ? 'bg-white/10 text-yellow-300 hover:bg-white/20'
                : 'cursor-not-allowed bg-white/5 text-gray-600'
            }`}
            title={`撤销 (${undoStack.length}/${MAX_UNDO})`}
          >
            <Undo2 className="h-4 w-4" />
            {undoStack.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-yellow-600 text-[9px] font-bold text-white">
                {undoStack.length}
              </span>
            )}
          </button>

          <button
            onClick={onPause}
            className="rounded-lg bg-white/10 p-1.5 text-yellow-300 transition hover:bg-white/20"
          >
            <Pause className="h-4 w-4" />
          </button>

          <button
            onClick={toggleSound}
            className="rounded-lg bg-white/10 p-1.5 text-yellow-300 transition hover:bg-white/20"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {targetYunKey && (
        <div className="flex items-center gap-2 rounded-lg bg-black/20 px-2 py-1">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: YUN_COLORS[targetYunKey] }}
          />
          <span className="text-xs text-gray-300">
            {YUN_LABELS[targetYunKey]} {yunEliminated[targetYunKey]} / {targetYunCount}
          </span>
          <div className="ml-auto h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, (yunEliminated[targetYunKey] / targetYunCount) * 100)}%`,
                backgroundColor: YUN_COLORS[targetYunKey],
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

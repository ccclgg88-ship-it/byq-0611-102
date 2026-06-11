import { RotateCcw, Play, ArrowLeft } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';

interface PauseModalProps {
  onContinue: () => void;
  onRestart: () => void;
  onBack: () => void;
}

export default function PauseModal({ onContinue, onRestart, onBack }: PauseModalProps) {
  const togglePause = useGameStore((s) => s.togglePause);

  const handleContinue = () => {
    togglePause();
    onContinue();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className="flex flex-col gap-4 rounded-2xl border border-yellow-600/40 p-8 shadow-2xl backdrop-blur-md"
        style={{
          minWidth: 280,
          background: 'linear-gradient(145deg, rgba(26,26,62,0.95), rgba(40,30,60,0.95))',
        }}
      >
        <h2
          className="text-center text-2xl font-bold tracking-widest text-yellow-400"
          style={{ textShadow: '0 0 12px rgba(212,168,67,0.4)' }}
        >
          暂停
        </h2>

        <button
          onClick={handleContinue}
          className="flex items-center justify-center gap-2 rounded-xl bg-yellow-600/20 px-6 py-3 text-yellow-300 transition hover:bg-yellow-600/30"
        >
          <Play className="h-5 w-5" />
          继续
        </button>

        <button
          onClick={onRestart}
          className="flex items-center justify-center gap-2 rounded-xl bg-yellow-600/20 px-6 py-3 text-yellow-300 transition hover:bg-yellow-600/30"
        >
          <RotateCcw className="h-5 w-5" />
          重新开始
        </button>

        <button
          onClick={onBack}
          className="flex items-center justify-center gap-2 rounded-xl bg-yellow-600/20 px-6 py-3 text-yellow-300 transition hover:bg-yellow-600/30"
        >
          <ArrowLeft className="h-5 w-5" />
          返回选关
        </button>
      </div>
    </div>
  );
}

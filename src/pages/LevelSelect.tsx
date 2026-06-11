import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Volume2, VolumeX, MessageSquare, MessageSquareOff } from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { YUN_COLORS, YUN_LABELS, YunType, LevelConfig } from '@/types/game';
import StarRating from '@/components/StarRating';
import levelsData from '@/data/levels.json';

const LEVELS = levelsData as LevelConfig[];

export default function LevelSelect() {
  const navigate = useNavigate();
  const unlockedLevel = useAppStore((s) => s.unlockedLevel);
  const levelStars = useAppStore((s) => s.levelStars);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const narrationEnabled = useAppStore((s) => s.narrationEnabled);
  const toggleSound = useAppStore((s) => s.toggleSound);
  const toggleNarration = useAppStore((s) => s.toggleNarration);
  const [totalMerit, setTotalMerit] = useState(0);

  useEffect(() => {
    useAppStore.getState().loadSettings();
  }, []);

  useEffect(() => {
    let total = 0;
    for (let i = 1; i <= unlockedLevel; i++) {
      total += (levelStars[i] ?? 0) * 100;
    }
    setTotalMerit(total);
  }, [unlockedLevel, levelStars]);

  const handleLevelClick = (levelId: number) => {
    if (levelId <= unlockedLevel) {
      navigate(`/game/${levelId}`);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col items-center"
      style={{
        background: 'linear-gradient(180deg, #0d0d2b 0%, #1a1a3e 50%, #0d0d2b 100%)',
      }}
    >
      <div className="flex w-full max-w-2xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2">
          <span
            className="text-xl font-bold text-yellow-400"
            style={{ textShadow: '0 0 12px rgba(212,168,67,0.5)', fontFamily: '"Noto Serif SC", serif' }}
          >
            五蕴消解
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-yellow-300/70">
            功德 <span className="font-bold text-yellow-300">{totalMerit}</span>
          </span>
          <button onClick={toggleSound} className="rounded-lg p-2 text-yellow-300/70 hover:text-yellow-300">
            {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
          <button onClick={toggleNarration} className="rounded-lg p-2 text-yellow-300/70 hover:text-yellow-300">
            {narrationEnabled ? <MessageSquare className="h-5 w-5" /> : <MessageSquareOff className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div className="w-full max-w-2xl px-6 pb-8">
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {LEVELS.map((level) => {
            const isUnlocked = level.id <= unlockedLevel;
            const stars = levelStars[level.id] ?? 0;
            const targetYunKey = level.targetYun?.yun;

            return (
              <button
                key={level.id}
                onClick={() => handleLevelClick(level.id)}
                disabled={!isUnlocked}
                className={`relative flex flex-col items-center gap-1 rounded-xl border p-3 transition-all duration-200 ${
                  isUnlocked
                    ? 'border-yellow-600/30 bg-white/5 hover:border-yellow-500/60 hover:bg-white/10 hover:shadow-lg hover:shadow-yellow-900/20'
                    : 'cursor-not-allowed border-gray-700/30 bg-black/20 opacity-50'
                }`}
              >
                <span
                  className={`text-lg font-bold ${
                    isUnlocked ? 'text-yellow-300' : 'text-gray-600'
                  }`}
                  style={isUnlocked ? { textShadow: '0 0 8px rgba(212,168,67,0.3)' } : undefined}
                >
                  {level.id}
                </span>

                {isUnlocked && targetYunKey && (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: YUN_COLORS[targetYunKey as YunType] }}
                    title={`消除 ${YUN_LABELS[targetYunKey as YunType]}`}
                  />
                )}

                {isUnlocked ? (
                  <StarRating stars={stars} size="sm" />
                ) : (
                  <span className="text-xs text-gray-600">🔒</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pb-6 text-center text-xs text-gray-500">
        诸行无常 · 五蕴皆空
      </div>
    </div>
  );
}

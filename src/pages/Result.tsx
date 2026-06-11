import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Download, RotateCcw, ChevronRight } from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { LevelConfig, LeaderboardEntry, YUN_LABELS, YunType } from '@/types/game';
import { addLeaderboardEntry, getLeaderboard, exportBattleReport } from '@/utils/storage';
import StarRating from '@/components/StarRating';
import levelsData from '@/data/levels.json';

const LEVELS = levelsData as LevelConfig[];

export default function Result() {
  const { levelId } = useParams<{ levelId: string }>();
  const navigate = useNavigate();
  const levelNum = parseInt(levelId ?? '1', 10);
  const level = LEVELS.find((l) => l.id === levelNum);
  const levelStars = useAppStore((s) => s.levelStars);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [animatedScore, setAnimatedScore] = useState(0);
  const stars = levelStars[levelNum] ?? 0;

  useEffect(() => {
    setLeaderboard(getLeaderboard());
  }, []);

  useEffect(() => {
    const target = levelStars[levelNum] !== undefined
      ? (level?.stars[2] ?? 0) * (levelStars[levelNum] / 3)
      : 0;
    let current = 0;
    const step = Math.max(1, Math.ceil(target / 30));
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      setAnimatedScore(current);
      if (current >= target) clearInterval(timer);
    }, 33);
    return () => clearInterval(timer);
  }, [levelNum, level, levelStars]);

  const handleExport = () => {
    if (!level) return;
    const report = exportBattleReport(levelNum, animatedScore, stars);
    const blob = new Blob([report], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wuyun_report_lv${levelNum}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReplay = () => {
    navigate(`/game/${levelNum}`);
  };

  const handleNext = () => {
    navigate(`/game/${levelNum + 1}`);
  };

  const totalMerit = Object.entries(levelStars).reduce((sum, [, s]) => sum + s * 100, 0);

  if (!level) {
    return (
      <div className="flex min-h-screen items-center justify-center text-gray-400">
        关卡不存在
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center px-4 py-8"
      style={{
        background: 'linear-gradient(180deg, #0d0d2b 0%, #1a1a3e 50%, #0d0d2b 100%)',
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-yellow-600/30 p-6"
        style={{
          background: 'linear-gradient(145deg, rgba(26,26,62,0.9), rgba(40,30,60,0.9))',
        }}
      >
        <h1
          className="mb-4 text-center text-2xl font-bold tracking-widest text-yellow-400"
          style={{ textShadow: '0 0 12px rgba(212,168,67,0.4)', fontFamily: '"Noto Serif SC", serif' }}
        >
          第 {levelNum} 关 · 功德圆满
        </h1>

        <div className="mb-4 flex justify-center">
          <StarRating stars={stars} size="lg" />
        </div>

        <div className="mb-4 text-center">
          <span className="text-sm text-yellow-400/60">得分</span>
          <div
            className="text-4xl font-bold text-yellow-300"
            style={{ textShadow: '0 0 16px rgba(212,168,67,0.5)' }}
          >
            {animatedScore}
          </div>
        </div>

        {level.targetYun && (
          <div className="mb-4 flex items-center justify-center gap-2 rounded-lg bg-black/20 px-3 py-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: `var(--yun-${level.targetYun.yun})` }}
            />
            <span className="text-sm text-gray-300">
              {YUN_LABELS[level.targetYun.yun as YunType]} 消除完成
            </span>
          </div>
        )}

        <div className="mb-4 text-center">
          <span className="text-xs text-yellow-400/50">今日功德分</span>
          <div className="text-lg font-bold text-yellow-300">{totalMerit}</div>
        </div>

        <div className="mb-4 flex justify-center gap-3">
          <button
            onClick={handleReplay}
            className="flex items-center gap-1 rounded-xl bg-yellow-600/20 px-4 py-2 text-yellow-300 transition hover:bg-yellow-600/30"
          >
            <RotateCcw className="h-4 w-4" />
            重玩
          </button>
          {levelNum < LEVELS.length && (
            <button
              onClick={handleNext}
              className="flex items-center gap-1 rounded-xl bg-yellow-600/30 px-4 py-2 text-yellow-200 transition hover:bg-yellow-600/40"
            >
              下一关
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={handleExport}
            className="flex items-center gap-1 rounded-xl bg-white/10 px-4 py-2 text-gray-300 transition hover:bg-white/20"
          >
            <Download className="h-4 w-4" />
            战报
          </button>
        </div>
      </div>

      <div className="mt-6 w-full max-w-md">
        <h2 className="mb-3 text-center text-sm font-bold tracking-wider text-yellow-400/70">
          功德排行榜
        </h2>
        <div className="rounded-xl border border-yellow-600/20 bg-black/20 p-4">
          {leaderboard.length === 0 ? (
            <p className="text-center text-sm text-gray-500">暂无记录</p>
          ) : (
            <div className="flex flex-col gap-2">
              {leaderboard.slice(0, 10).map((entry, idx) => (
                <div
                  key={`${entry.levelId}-${entry.date}`}
                  className="flex items-center justify-between rounded-lg px-3 py-1.5"
                  style={{
                    background: idx === 0 ? 'rgba(212,168,67,0.1)' : 'transparent',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 text-center text-sm font-bold ${
                        idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-amber-600' : 'text-gray-500'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm text-gray-300">第 {entry.levelId} 关</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StarRating stars={entry.stars} size="sm" />
                    <span className="text-sm font-bold text-yellow-300">{entry.score}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <button
        onClick={() => navigate('/')}
        className="mt-6 text-sm text-yellow-400/50 hover:text-yellow-400"
      >
        返回选关
      </button>
    </div>
  );
}

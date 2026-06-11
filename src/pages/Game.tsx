import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameStore } from '@/store/gameStore';
import { useAppStore } from '@/store/appStore';
import { LevelConfig } from '@/types/game';
import { playLevelClearSound, playLevelFailSound, setAudioEnabled } from '@/utils/audio';
import { getFirstPlay, setFirstPlay } from '@/utils/storage';
import Board from '@/components/Board';
import Hud from '@/components/Hud';
import Narration from '@/components/Narration';
import PauseModal from '@/components/PauseModal';
import levelsData from '@/data/levels.json';

const LEVELS = levelsData as LevelConfig[];

export default function Game() {
  const { levelId } = useParams<{ levelId: string }>();
  const navigate = useNavigate();
  const levelNum = parseInt(levelId ?? '1', 10);

  const initGame = useGameStore((s) => s.initGame);
  const phase = useGameStore((s) => s.phase);
  const score = useGameStore((s) => s.score);
  const isPaused = useGameStore((s) => s.isPaused);
  const resetGame = useGameStore((s) => s.resetGame);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const togglePause = useGameStore((s) => s.togglePause);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const unlockLevel = useAppStore((s) => s.unlockLevel);
  const narrationEnabled = useAppStore((s) => s.narrationEnabled);

  const [showNarration, setShowNarration] = useState(false);
  const [narrationTrigger, setNarrationTrigger] = useState<'start' | 'clear' | 'fail'>('start');
  const [gameStarted, setGameStarted] = useState(false);
  const [prevPhase, setPrevPhase] = useState(phase);

  const level = LEVELS.find((l) => l.id === levelNum);

  useEffect(() => {
    setAudioEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (!level) return;
    resetGame();
    initGame(level);
    setGameStarted(false);
    setPrevPhase('idle');
    const isFirstPlay = getFirstPlay();
    if (narrationEnabled || (levelNum === 1 && isFirstPlay)) {
      setShowNarration(true);
      setNarrationTrigger('start');
    } else {
      setGameStarted(true);
    }
  }, [levelNum]);

  useEffect(() => {
    if (phase === 'cleared' && prevPhase !== 'cleared') {
      playLevelClearSound();
      if (level) {
        const stars = score >= level.stars[2] ? 3 : score >= level.stars[1] ? 2 : score >= level.stars[0] ? 1 : 0;
        unlockLevel(level.id + 1);
        useAppStore.getState().setLevelStars(level.id, stars);
      }
      setTimeout(() => {
        if (narrationEnabled) {
          setNarrationTrigger('clear');
          setShowNarration(true);
        } else {
          navigate(`/result/${levelNum}`);
        }
      }, 800);
    }
    if (phase === 'gameover' && prevPhase !== 'gameover') {
      playLevelFailSound();
      if (narrationEnabled) {
        setTimeout(() => {
          setNarrationTrigger('fail');
          setShowNarration(true);
        }, 500);
      }
    }
    setPrevPhase(phase);
  }, [phase, prevPhase, narrationEnabled, level, score, levelNum, navigate, unlockLevel]);

  const handleNarrationComplete = useCallback(() => {
    setShowNarration(false);
    if (!gameStarted) {
      setGameStarted(true);
      if (levelNum === 1) setFirstPlay();
    }
    if (narrationTrigger === 'clear') {
      navigate(`/result/${levelNum}`);
    }
  }, [gameStarted, narrationTrigger, levelNum, navigate]);

  const handleRestart = useCallback(() => {
    if (!level) return;
    resetGame();
    initGame(level);
    setGameStarted(true);
  }, [level, resetGame, initGame]);

  const handleBack = useCallback(() => {
    resetGame();
    navigate('/');
  }, [resetGame, navigate]);

  const handleContinue = useCallback(() => {
    togglePause();
  }, [togglePause]);

  if (!level) {
    return (
      <div className="flex min-h-screen items-center justify-center text-gray-400">
        关卡不存在
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-screen flex-col items-center overflow-hidden"
      style={{ background: '#0d0d2b' }}
    >
      <div className="relative z-10 flex w-full max-w-2xl flex-col">
        <div className="pointer-events-auto z-20">
          <Hud
            onUndo={useGameStore.getState().undo}
            onPause={togglePause}
          />
        </div>

        <div
          className="pointer-events-auto flex items-center justify-center"
          style={{ padding: '8px 8px 16px 8px' }}
        >
          <div className="w-full max-w-lg">
            <Board />
          </div>
        </div>
      </div>

      {isPaused && (
        <PauseModal
          onContinue={handleContinue}
          onRestart={handleRestart}
          onBack={handleBack}
        />
      )}

      {showNarration && (
        <Narration
          levelId={levelNum}
          trigger={narrationTrigger}
          onComplete={handleNarrationComplete}
        />
      )}

      {phase === 'gameover' && !showNarration && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div
            className="flex flex-col items-center gap-4 rounded-2xl border border-yellow-600/40 p-8"
            style={{
              background: 'linear-gradient(145deg, rgba(26,26,62,0.95), rgba(40,30,60,0.95))',
            }}
          >
            <h2 className="text-2xl font-bold text-red-400" style={{ textShadow: '0 0 12px rgba(231,76,60,0.5)' }}>
              未能悟道
            </h2>
            <p className="text-gray-300">得分：{score}</p>
            <div className="flex gap-3">
              <button
                onClick={handleRestart}
                className="rounded-xl bg-yellow-600/20 px-6 py-2 text-yellow-300 hover:bg-yellow-600/30"
              >
                再试一次
              </button>
              <button
                onClick={handleBack}
                className="rounded-xl bg-white/10 px-6 py-2 text-gray-300 hover:bg-white/20"
              >
                返回选关
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

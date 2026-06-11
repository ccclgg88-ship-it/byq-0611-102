import { useEffect, useRef } from 'react';
import { GamePhase } from '../types/game';

interface GameLoopCallbacks {
  onLogicUpdate: (dt: number) => void;
  onRender: (dt: number) => void;
  getPhase: () => GamePhase;
  isPaused: () => boolean;
}

export function useGameLoop(callbacks: GameLoopCallbacks): void {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();
    let accumulator = 0;
    const logicStep = 1000 / 30;

    function loop(now: number) {
      const dt = now - lastTime;
      lastTime = now;

      if (!callbacksRef.current.isPaused()) {
        accumulator += dt;

        while (accumulator >= logicStep) {
          callbacksRef.current.onLogicUpdate(logicStep);
          accumulator -= logicStep;
        }

        callbacksRef.current.onRender(dt);
      }

      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);
}

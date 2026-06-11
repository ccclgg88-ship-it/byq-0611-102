import { useEffect, useState, useCallback, useRef } from 'react';
import { SkipForward } from 'lucide-react';
import { NarrationItem } from '@/types/game';
import narrationData from '@/data/narration.json';

interface NarrationProps {
  levelId: number;
  trigger: 'start' | 'clear' | 'fail';
  onComplete: () => void;
}

export default function Narration({ levelId, trigger, onComplete }: NarrationProps) {
  const [displayedText, setDisplayedText] = useState('');
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const narration = (narrationData as NarrationItem[]).find(
    (n) => n.levelId === levelId && n.trigger === trigger
  );

  const doComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (narration) setDisplayedText(narration.text);
    setTimeout(() => onCompleteRef.current(), 500);
  }, [narration]);

  useEffect(() => {
    if (!narration) {
      onCompleteRef.current();
      return;
    }

    completedRef.current = false;
    setDisplayedText('');

    const text = narration.text;
    const charDelay = narration.duration / text.length;
    let idx = 0;

    const typeTimer = setInterval(() => {
      idx++;
      setDisplayedText(text.slice(0, idx));
      if (idx >= text.length) {
        clearInterval(typeTimer);
        doComplete();
      }
    }, charDelay);

    const autoTimer = setTimeout(doComplete, narration.duration);

    return () => {
      clearInterval(typeTimer);
      clearTimeout(autoTimer);
    };
  }, [narration, doComplete]);

  if (!narration) return null;

  return (
    <div className="absolute bottom-4 left-4 z-40 max-w-sm">
      <div
        className="rounded-xl border-2 border-yellow-600/50 p-4 backdrop-blur-md"
        style={{
          background: 'linear-gradient(135deg, rgba(26,26,62,0.92), rgba(40,30,60,0.92))',
        }}
      >
        <div
          className="mb-2 text-sm font-bold tracking-wider text-yellow-400"
          style={{ textShadow: '0 0 8px rgba(212,168,67,0.3)' }}
        >
          {narration.speaker}
        </div>
        <p className="min-h-[3rem] text-base leading-relaxed text-gray-200">
          {displayedText}
          {!completedRef.current && <span className="animate-pulse text-yellow-400">|</span>}
        </p>
        <button
          onClick={doComplete}
          disabled={!narration.skippable}
          className={`mt-3 flex items-center gap-1 text-sm transition ${
            narration.skippable
              ? 'text-yellow-400 hover:text-yellow-300'
              : 'cursor-not-allowed text-gray-600'
          }`}
        >
          <SkipForward className="h-4 w-4" />
          跳过
        </button>
      </div>
    </div>
  );
}

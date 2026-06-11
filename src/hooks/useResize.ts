import { useEffect, useRef } from 'react';

export function useResize(
  containerRef: React.RefObject<HTMLDivElement | null>,
  callback: (width: number, height: number) => void
): void {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;

    function compute() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const targetRatio = 16 / 9;

      let fitW: number;
      let fitH: number;

      if (w / h > targetRatio) {
        fitH = h;
        fitW = h * targetRatio;
      } else {
        fitW = w;
        fitH = w / targetRatio;
      }

      callbackRef.current(fitW, fitH);
    }

    function onResize() {
      if (timerId !== null) {
        clearTimeout(timerId);
      }
      timerId = setTimeout(compute, 100);
    }

    compute();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      if (timerId !== null) {
        clearTimeout(timerId);
      }
    };
  }, []);
}

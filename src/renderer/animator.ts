export interface SwapData {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export interface MatchData {
  positions: Set<string>;
}

export interface FallData {
  moves: { row: number; col: number; fromRow: number }[];
}

export interface ShuffleData {}

export type AnimationData = SwapData | MatchData | FallData | ShuffleData;

export interface Animation {
  type: 'swap' | 'match' | 'fall' | 'shuffle';
  startTime: number;
  duration: number;
  data: AnimationData;
}

export class Animator {
  private animations: Animation[] = [];

  static SWAP_DURATION = 200;
  static MATCH_DURATION = 300;
  static FALL_DURATION = 250;
  static SHUFFLE_DURATION = 500;

  add(animation: Animation): void {
    this.animations.push(animation);
  }

  update(currentTime: number): { active: Animation[]; completed: Animation[] } {
    const active: Animation[] = [];
    const completed: Animation[] = [];

    for (const anim of this.animations) {
      const elapsed = currentTime - anim.startTime;
      if (elapsed >= anim.duration) {
        completed.push(anim);
      } else {
        active.push(anim);
      }
    }

    this.animations = active;
    return { active, completed };
  }

  clear(): void {
    this.animations = [];
  }

  hasActive(): boolean {
    return this.animations.length > 0;
  }
}

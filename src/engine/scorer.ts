import { BASE_SCORE, YunType, MatchGroup } from '../types/game';
import { calculateComboMultiplier } from './combo';

export function calculateMatchScore(matches: MatchGroup[], comboCount: number): number {
  const multiplier = calculateComboMultiplier(comboCount);
  let totalCells = 0;
  for (const match of matches) {
    totalCells += match.cells.length;
  }
  return Math.floor(totalCells * BASE_SCORE * multiplier);
}

export function countYunEliminated(matches: MatchGroup[]): Record<YunType, number> {
  const counts: Record<YunType, number> = {
    form: 0, feeling: 0, perception: 0, volition: 0, consciousness: 0,
  };
  for (const match of matches) {
    counts[match.yun] += match.cells.length;
  }
  return counts;
}

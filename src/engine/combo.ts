import { COMBO_MULTIPLIER, MAX_COMBO_MULTIPLIER } from '../types/game';

export function calculateComboMultiplier(comboCount: number): number {
  if (comboCount <= 0) return 1;
  let multiplier = 1;
  for (let i = 0; i < comboCount; i++) {
    multiplier *= COMBO_MULTIPLIER;
    if (multiplier >= MAX_COMBO_MULTIPLIER) {
      multiplier = MAX_COMBO_MULTIPLIER;
      break;
    }
  }
  return Math.min(multiplier, MAX_COMBO_MULTIPLIER);
}

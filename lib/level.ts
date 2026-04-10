export const LEVEL_BASE_XP = 120;
export const LEVEL_GROWTH_FACTOR = 1.3;

export type LevelInfo = {
  level: number;
  xpIntoLevel: number;
  xpNeededForNextLevel: number;
  nextLevelTotalXp: number;
  progressPercent: number;
};

function getRequiredXpForStep(step: number): number {
  return Math.max(1, Math.round(LEVEL_BASE_XP * Math.pow(LEVEL_GROWTH_FACTOR, step - 1)));
}

export function getLevelInfo(totalXp: number): LevelInfo {
  const normalizedXp = Math.max(0, Math.floor(totalXp));

  let level = 1;
  let xpIntoLevel = normalizedXp;
  let xpSpentBeforeCurrentLevel = 0;
  let step = 1;
  let xpNeededForNextLevel = getRequiredXpForStep(step);

  while (xpIntoLevel >= xpNeededForNextLevel) {
    xpIntoLevel -= xpNeededForNextLevel;
    xpSpentBeforeCurrentLevel += xpNeededForNextLevel;
    level += 1;
    step += 1;
    xpNeededForNextLevel = getRequiredXpForStep(step);
  }

  const nextLevelTotalXp = xpSpentBeforeCurrentLevel + xpNeededForNextLevel;
  const progressPercent = (xpIntoLevel / xpNeededForNextLevel) * 100;

  return {
    level,
    xpIntoLevel,
    xpNeededForNextLevel,
    nextLevelTotalXp,
    progressPercent,
  };
}

export type DifficultyMode = 'normal' | 'challenge';

export type GameScreenState =
  | 'title'
  | 'playing'
  | 'riddle'
  | 'dialogue'
  | 'memory'
  | 'mishloach'
  | 'decree'
  | 'grogger'
  | 'paused'
  | 'victory'
  | 'timeout';

export const CHALLENGE_TIME_LIMIT_SEC = 480; // 8 minutes for the 10-room palace
export const BASE_RIDDLE_POINTS = 200;
export const CHALLENGE_RIDDLE_BONUS = 50;
export const FIRST_TRY_BONUS = 50;
export const HINT_PENALTY = 40;
export const WRONG_ANSWER_PENALTY = 15;
export const THRONE_COMPLETION_BONUS = 250;

export interface BestRecord {
  bestScore: number;
  bestTimeSec: number; // fastest clear time in seconds
  bestStars: number;
}

export interface StoredRecords {
  normal?: BestRecord;
  challenge?: BestRecord;
}

export const STORAGE_KEY = 'shushan_escape_best_v1';

export function calculateRiddleSolveDelta(
  difficulty: DifficultyMode,
  wrongAttemptsOnThisRiddle: number
): number {
  let pts = BASE_RIDDLE_POINTS;
  if (difficulty === 'challenge') pts += CHALLENGE_RIDDLE_BONUS;
  if (wrongAttemptsOnThisRiddle === 0) pts += FIRST_TRY_BONUS;
  return pts;
}

export function applyScorePenalty(currentScore: number, penalty: number): number {
  return Math.max(0, currentScore - penalty);
}

export function calculateVictoryBonus(
  difficulty: DifficultyMode,
  elapsedSec: number
): number {
  if (difficulty === 'challenge') {
    const remaining = Math.max(0, CHALLENGE_TIME_LIMIT_SEC - elapsedSec);
    return THRONE_COMPLETION_BONUS + Math.min(400, Math.floor(remaining));
  }
  return THRONE_COMPLETION_BONUS;
}

export function calculateStars(params: {
  difficulty: DifficultyMode;
  elapsedSec: number;
  hintsUsed: number;
  wrongAnswers: number;
}): 1 | 2 | 3 {
  const { difficulty, elapsedSec, hintsUsed, wrongAnswers } = params;
  const timeGoodFor3 =
    difficulty === 'challenge'
      ? CHALLENGE_TIME_LIMIT_SEC - elapsedSec >= 90
      : elapsedSec <= 480;

  if (hintsUsed <= 2 && wrongAnswers <= 4 && timeGoodFor3) {
    return 3;
  }
  if (hintsUsed <= 5 && wrongAnswers <= 8) {
    return 2;
  }
  return 1;
}

export function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getDisplayTimerSeconds(
  difficulty: DifficultyMode,
  elapsedSec: number
): number {
  if (difficulty === 'challenge') {
    return Math.max(0, CHALLENGE_TIME_LIMIT_SEC - elapsedSec);
  }
  return elapsedSec;
}

export function mergeBestRecord(
  existing: BestRecord | undefined,
  run: { score: number; elapsedSec: number; stars: number }
): { record: BestRecord; isNewBest: boolean } {
  const roundedTime = Math.max(1, Math.round(run.elapsedSec));
  if (!existing) {
    return {
      record: {
        bestScore: run.score,
        bestTimeSec: roundedTime,
        bestStars: run.stars,
      },
      isNewBest: true,
    };
  }
  const isNewBest =
    run.score > existing.bestScore ||
    (run.score === existing.bestScore && roundedTime < existing.bestTimeSec);

  return {
    record: {
      bestScore: Math.max(existing.bestScore, run.score),
      bestTimeSec: Math.min(existing.bestTimeSec, roundedTime),
      bestStars: Math.max(existing.bestStars, run.stars),
    },
    isNewBest,
  };
}

export function loadStoredRecords(): StoredRecords {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredRecords;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveStoredRecords(records: StoredRecords): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

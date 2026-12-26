import { DifficultyMode } from './gameLogic';

export type AchievementId =
  | 'first_escape'
  | 'speed_runner'
  | 'no_hints'
  | 'all_ornaments'
  | 'flawless_scholar'
  | 'challenge_master'
  | 'secret_finder'
  | 'social_hero'
  | 'sky_climber'
  | 'minigame_champion'
  | 'halfway_explorer'
  | 'treasure_hunter';

export type AchievementIconType =
  | 'crown'
  | 'bolt'
  | 'scroll'
  | 'gem'
  | 'star'
  | 'trophy'
  | 'key'
  | 'people'
  | 'ladder'
  | 'puzzle'
  | 'compass'
  | 'coins';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  icon: AchievementIconType;
}

export interface AchievementUnlockRecord {
  unlockedAt: number;
}

export type StoredAchievements = Partial<Record<AchievementId, AchievementUnlockRecord>>;

export interface RunAchievementInput {
  elapsedSec: number;
  hintsUsed: number;
  wrongAnswers: number;
  ornamentsCollected: number;
  totalOrnaments: number;
  difficulty: DifficultyMode;
  completedGame: boolean;
  score?: number;
  scrollsSolved?: number;
  secretRoomFound?: boolean;
  npcsTalkedCount?: number;
  totalNpcs?: number;
  elevatedScrollsSolved?: number;
  totalElevatedScrolls?: number;
  miniGamesCompleted?: number;
  totalMiniGames?: number;
}

export const ACHIEVEMENTS_STORAGE_KEY = 'shushan_escape_achievements_v1';
export const SPEED_RUN_LIMIT_SEC = 240; // Under 4 minutes for the 10-room palace
export const TREASURE_HUNTER_SCORE_THRESHOLD = 3000;

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first_escape',
    title: 'אורח המשתה המלכותי',
    description: 'הגעתם לחדר הכס של המלך אחשוורוש',
    icon: 'crown',
  },
  {
    id: 'speed_runner',
    title: 'שליח המלך המהיר',
    description: 'סיימתם את כל 10 החדרים בפחות מ-4 דקות',
    icon: 'bolt',
  },
  {
    id: 'no_hints',
    title: 'חכם כמרדכי',
    description: 'פתרתם את כל 10 החידות ללא שימוש ברמזים',
    icon: 'scroll',
  },
  {
    id: 'all_ornaments',
    title: 'אספן אוצרות שושן',
    description: 'אספתם את כל 10 קישוטי הפורים הנסתרים בארמון',
    icon: 'gem',
  },
  {
    id: 'flawless_scholar',
    title: 'בקיא במגילת אסתר',
    description: 'עניתם נכון על כל 10 החידות ללא אף טעות',
    icon: 'star',
  },
  {
    id: 'challenge_master',
    title: 'גיבור המצב המאתגר',
    description: 'ניצחתם במשחק במצב מאתגר עם טיימר',
    icon: 'trophy',
  },
  {
    id: 'secret_finder',
    title: 'מגלה חדר הסתרים',
    description: 'מצאתם את כפתור הזהב הסודי ופתחתם את חדר הסתרים',
    icon: 'key',
  },
  {
    id: 'social_hero',
    title: 'ידיד גיבורי המגילה',
    description: 'שוחחתם עם כל 5 גיבורי המגילה בארמון',
    icon: 'people',
  },
  {
    id: 'sky_climber',
    title: 'מטפס המרפסות',
    description: 'טיפסתם והגעתם אל כל 3 המגילות הגבוהות בקפיצה',
    icon: 'ladder',
  },
  {
    id: 'minigame_champion',
    title: 'אלוף אתגרי השערים',
    description: 'השלמתם את כל 4 מיני-משחקי פתיחת השערים',
    icon: 'puzzle',
  },
  {
    id: 'halfway_explorer',
    title: 'חוקר הארמון המתמיד',
    description: 'פתחתם לפחות 5 שערי זהב במסע אחד',
    icon: 'compass',
  },
  {
    id: 'treasure_hunter',
    title: 'צייד האוצר המלכותי',
    description: 'צברתם מעל 3,000 נקודות במשחק אחד',
    icon: 'coins',
  },
];

/**
 * Evaluates which achievements are earned by a run (both mid-run & on victory)
 * and merges them with existing persisted records.
 */
export function evaluateRunAchievements(
  existing: StoredAchievements,
  run: RunAchievementInput,
  nowMs: number = Date.now()
): {
  updated: StoredAchievements;
  earnedThisRun: AchievementId[];
  newlyUnlocked: AchievementId[];
} {
  const earnedThisRun: AchievementId[] = [];

  if (run.ornamentsCollected >= run.totalOrnaments && run.totalOrnaments > 0) {
    earnedThisRun.push('all_ornaments');
  }
  if (run.secretRoomFound) {
    earnedThisRun.push('secret_finder');
  }
  if (
    typeof run.npcsTalkedCount === 'number' &&
    typeof run.totalNpcs === 'number' &&
    run.totalNpcs > 0 &&
    run.npcsTalkedCount >= run.totalNpcs
  ) {
    earnedThisRun.push('social_hero');
  }
  if (
    typeof run.elevatedScrollsSolved === 'number' &&
    typeof run.totalElevatedScrolls === 'number' &&
    run.totalElevatedScrolls > 0 &&
    run.elevatedScrollsSolved >= run.totalElevatedScrolls
  ) {
    earnedThisRun.push('sky_climber');
  }
  if (
    typeof run.miniGamesCompleted === 'number' &&
    typeof run.totalMiniGames === 'number' &&
    run.totalMiniGames > 0 &&
    run.miniGamesCompleted >= run.totalMiniGames
  ) {
    earnedThisRun.push('minigame_champion');
  }
  if (typeof run.scrollsSolved === 'number' && run.scrollsSolved >= 5) {
    earnedThisRun.push('halfway_explorer');
  }
  if (typeof run.score === 'number' && run.score >= TREASURE_HUNTER_SCORE_THRESHOLD) {
    earnedThisRun.push('treasure_hunter');
  }

  if (run.completedGame) {
    earnedThisRun.push('first_escape');
    if (run.elapsedSec < SPEED_RUN_LIMIT_SEC) {
      earnedThisRun.push('speed_runner');
    }
    if (run.hintsUsed === 0) {
      earnedThisRun.push('no_hints');
    }
    if (run.wrongAnswers === 0) {
      earnedThisRun.push('flawless_scholar');
    }
    if (run.difficulty === 'challenge') {
      earnedThisRun.push('challenge_master');
    }
  }

  const updated: StoredAchievements = { ...existing };
  const newlyUnlocked: AchievementId[] = [];

  for (const id of earnedThisRun) {
    if (!updated[id]) {
      updated[id] = { unlockedAt: nowMs };
      newlyUnlocked.push(id);
    }
  }

  return { updated, earnedThisRun, newlyUnlocked };
}

export function countUnlockedAchievements(stored: StoredAchievements): number {
  return ACHIEVEMENTS.reduce((acc, a) => acc + (stored[a.id] ? 1 : 0), 0);
}

export function loadStoredAchievements(): StoredAchievements {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredAchievements;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveStoredAchievements(records: StoredAchievements): void {
  try {
    window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage privacy errors cleanly
  }
}

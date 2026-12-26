import { DifficultyMode } from './gameLogic';
import { AgeTier } from './riddles';

export const LEADERBOARD_STORAGE_KEY = 'shushan_escape_leaderboard_v1';
export const MAX_LEADERBOARD_ENTRIES = 25;
export const MAX_PLAYER_NAME_LENGTH = 20;

export type LeaderboardFilter = 'all' | AgeTier;

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  elapsedSec: number;
  stars: 1 | 2 | 3;
  ageTier: AgeTier;
  difficulty: DifficultyMode;
  playedAt: number;
}

export interface NewLeaderboardEntryInput {
  playerName: string;
  score: number;
  elapsedSec: number;
  stars: 1 | 2 | 3;
  ageTier: AgeTier;
  difficulty: DifficultyMode;
}

/**
 * Cleans user-entered player name: collapses whitespace, strips control characters,
 * and caps length cleanly without silently inventing a fallback name when empty.
 */
export function sanitizePlayerName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_PLAYER_NAME_LENGTH);
}

/**
 * Sorts leaderboard entries by highest score first, then fastest completion time,
 * then earlier timestamp for deterministic tie-breaking.
 */
export function compareLeaderboardEntries(
  a: LeaderboardEntry,
  b: LeaderboardEntry
): number {
  if (b.score !== a.score) return b.score - a.score;
  if (a.elapsedSec !== b.elapsedSec) return a.elapsedSec - b.elapsedSec;
  return a.playedAt - b.playedAt;
}

export function filterLeaderboardEntries(
  entries: readonly LeaderboardEntry[],
  filter: LeaderboardFilter
): LeaderboardEntry[] {
  const sorted = [...entries].sort(compareLeaderboardEntries);
  if (filter === 'all') return sorted;
  return sorted.filter((entry) => entry.ageTier === filter);
}

/**
 * Inserts a new named run into the local classroom/family leaderboard, sorts, caps
 * at MAX_LEADERBOARD_ENTRIES, and returns 1-based overall and age-tier ranks.
 */
export function addLeaderboardEntry(
  existing: readonly LeaderboardEntry[],
  input: NewLeaderboardEntryInput,
  nowMs = Date.now()
): {
  entries: LeaderboardEntry[];
  savedEntry: LeaderboardEntry;
  overallRank: number;
  tierRank: number;
} {
  const cleanName = sanitizePlayerName(input.playerName);
  if (!cleanName) {
    throw new Error('Player name must not be empty');
  }

  const savedEntry: LeaderboardEntry = {
    id: `lb_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
    playerName: cleanName,
    score: Math.max(0, Math.round(input.score)),
    elapsedSec: Math.max(1, Math.round(input.elapsedSec)),
    stars: input.stars,
    ageTier: input.ageTier,
    difficulty: input.difficulty,
    playedAt: nowMs,
  };

  const merged = [...existing, savedEntry]
    .sort(compareLeaderboardEntries)
    .slice(0, MAX_LEADERBOARD_ENTRIES);

  const overallIdx = merged.findIndex((e) => e.id === savedEntry.id);
  const tierList = merged.filter((e) => e.ageTier === savedEntry.ageTier);
  const tierIdx = tierList.findIndex((e) => e.id === savedEntry.id);

  return {
    entries: merged,
    savedEntry,
    overallRank: overallIdx >= 0 ? overallIdx + 1 : -1,
    tierRank: tierIdx >= 0 ? tierIdx + 1 : -1,
  };
}

function isValidEntry(candidate: unknown): candidate is LeaderboardEntry {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.playerName === 'string' &&
    obj.playerName.trim().length > 0 &&
    typeof obj.score === 'number' &&
    Number.isFinite(obj.score) &&
    typeof obj.elapsedSec === 'number' &&
    Number.isFinite(obj.elapsedSec) &&
    (obj.stars === 1 || obj.stars === 2 || obj.stars === 3) &&
    (obj.ageTier === 'young' || obj.ageTier === 'older') &&
    (obj.difficulty === 'normal' || obj.difficulty === 'challenge') &&
    typeof obj.playedAt === 'number'
  );
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidEntry)
      .sort(compareLeaderboardEntries)
      .slice(0, MAX_LEADERBOARD_ENTRIES);
  } catch {
    return [];
  }
}

export function saveLeaderboard(entries: readonly LeaderboardEntry[]): void {
  try {
    window.localStorage.setItem(
      LEADERBOARD_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_LEADERBOARD_ENTRIES))
    );
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

export function clearLeaderboard(): void {
  try {
    window.localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
  } catch {
    // Ignore cleanly
  }
}

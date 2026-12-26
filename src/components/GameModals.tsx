import React, { useState } from 'react';
import {
  BestRecord,
  DifficultyMode,
  formatTimer,
} from '../game/gameLogic';
import { MAX_PLAYER_NAME_LENGTH, sanitizePlayerName } from '../game/leaderboard';
import { AGE_TIER_INFO, AgeTier } from '../game/riddles';
import {
  ACHIEVEMENTS,
  AchievementId,
  StoredAchievements,
  countUnlockedAchievements,
} from '../game/achievements';
import {
  AchievementBadgeIcon,
  CrownBadgeIcon,
  RoyalStarIcon,
  RoyalTitleEmblem,
} from './PalaceIcons';

interface AchievementsGridProps {
  storedAchievements: StoredAchievements;
  newlyUnlockedIds?: readonly AchievementId[];
}

function AchievementsGrid({
  storedAchievements,
  newlyUnlockedIds = [],
}: AchievementsGridProps) {
  const newlySet = new Set(newlyUnlockedIds);

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-right"
      data-testid="achievements-grid"
    >
      {ACHIEVEMENTS.map((ach) => {
        const isUnlocked = Boolean(storedAchievements[ach.id]);
        const isNew = newlySet.has(ach.id);

        return (
          <div
            key={ach.id}
            data-unlocked={isUnlocked ? 'true' : 'false'}
            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
              isNew
                ? 'border-[#facc15] bg-[#452110] shadow-[0_0_12px_rgba(250,204,21,0.28)]'
                : isUnlocked
                ? 'border-[#b5873d] bg-[#2e1a10]'
                : 'border-[#573c22] bg-[#190e09]/90 opacity-70'
            }`}
          >
            <div className="mt-0.5">
              <AchievementBadgeIcon type={ach.icon} unlocked={isUnlocked} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={`text-xs sm:text-sm font-extrabold leading-tight ${
                    isUnlocked ? 'text-[#ffeb99]' : 'text-[#b59c78]'
                  }`}
                >
                  {ach.title}
                </span>
                {isNew && (
                  <span className="shrink-0 rounded bg-[#b52039] px-1.5 py-0.5 text-[10px] font-black text-[#fff4c2]">
                    חדש!
                  </span>
                )}
                {!isNew && isUnlocked && (
                  <span className="shrink-0 text-xs font-black text-[#86efac]" aria-label="הושג">
                    ✓
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#d8c19a]">
                {ach.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface TitleScreenProps {
  ageTier: AgeTier;
  onSelectAgeTier: (tier: AgeTier) => void;
  difficulty: DifficultyMode;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  bestRecord?: BestRecord;
  storedAchievements: StoredAchievements;
  leaderboardCount: number;
  onOpenAchievements: () => void;
  onOpenLeaderboard: () => void;
  onStart: () => void;
}

export function TitleScreen({
  ageTier,
  onSelectAgeTier,
  difficulty,
  onSelectDifficulty,
  bestRecord,
  storedAchievements,
  leaderboardCount,
  onOpenAchievements,
  onOpenLeaderboard,
  onStart,
}: TitleScreenProps) {
  const unlockedCount = countUnlockedAchievements(storedAchievements);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col items-center justify-between px-4 py-4 sm:py-6 pointer-events-none"
      style={{
        background:
          'radial-gradient(ellipse at center, rgba(24, 12, 6, 0.36) 0%, rgba(18, 9, 4, 0.72) 100%)',
      }}
      data-testid="title-screen"
    >
      {/* Top calm spacing & Royal SVG Title Emblem */}
      <div className="w-full flex flex-col items-center pt-1 sm:pt-3 pointer-events-auto">
        <RoyalTitleEmblem />
        <p className="hud-text-shadow mt-1.5 max-w-lg text-center text-sm sm:text-lg font-bold text-[#fff4d4]">
          שוחחו עם גיבורי המגילה, מצאו את 10 המגילות וגלו את חדר הסתרים בדרך לחדר הכס
        </p>
      </div>

      {/* Center-bottom focused Royal Action Panel */}
      <div className="w-full max-w-md rounded-2xl border-2 border-[#d4a246] bg-[#24130c]/92 px-4 py-4 sm:px-6 sm:py-5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] pointer-events-auto">
        {/* Age / Grade Tier Selector (Grades 1–3 vs Grades 4–6) */}
        <div className="mb-3">
          <div className="mb-1.5 text-center text-xs font-extrabold tracking-wide text-[#e8c67c]">
            רמת שאלות לפי גיל
          </div>
          <div
            className="grid grid-cols-2 gap-2"
            role="radiogroup"
            aria-label="בחירת רמת גיל ושאלות"
          >
            {(['young', 'older'] as const).map((tier) => {
              const info = AGE_TIER_INFO[tier];
              const isSelected = ageTier === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  data-testid={`age-tier-${tier}`}
                  onClick={() => onSelectAgeTier(tier)}
                  className={`rounded-xl border-2 px-2.5 py-2 text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#f4c95d] bg-[#6e247a] text-[#fff6da] shadow-md'
                      : 'border-[#6b4d24] bg-[#331e14] text-[#d6be96] hover:border-[#b5873d]'
                  }`}
                >
                  <div className="text-sm sm:text-base font-extrabold">{info.label}</div>
                  <div className="mt-0.5 text-[10px] sm:text-[11px] opacity-90 leading-tight">
                    {info.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Game Mode Toggle (Normal vs Timed Challenge) */}
        <div className="mb-3.5">
          <div className="mb-1.5 text-center text-xs font-extrabold tracking-wide text-[#e8c67c]">
            מצב משחק
          </div>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="בחירת רמת קושי">
            <button
              type="button"
              role="radio"
              aria-checked={difficulty === 'normal'}
              onClick={() => onSelectDifficulty('normal')}
              className={`rounded-xl border-2 px-2.5 py-2 text-center transition-colors cursor-pointer ${
                difficulty === 'normal'
                  ? 'border-[#f4c95d] bg-[#8f182e] text-[#fff6da] shadow-md'
                  : 'border-[#6b4d24] bg-[#331e14] text-[#d6be96] hover:border-[#b5873d]'
              }`}
            >
              <div className="text-sm sm:text-base font-extrabold">רגיל</div>
              <div className="mt-0.5 text-[10px] sm:text-[11px] opacity-90">ללא הגבלת זמן</div>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={difficulty === 'challenge'}
              onClick={() => onSelectDifficulty('challenge')}
              className={`rounded-xl border-2 px-2.5 py-2 text-center transition-colors cursor-pointer ${
                difficulty === 'challenge'
                  ? 'border-[#f4c95d] bg-[#8f182e] text-[#fff6da] shadow-md'
                  : 'border-[#6b4d24] bg-[#331e14] text-[#d6be96] hover:border-[#b5873d]'
              }`}
            >
              <div className="text-sm sm:text-base font-extrabold">מאתגר</div>
              <div className="mt-0.5 text-[10px] sm:text-[11px] opacity-90">טיימר 8 דקות + בונוס</div>
            </button>
          </div>
        </div>

        {/* Saved High Score Readout */}
        {bestRecord && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-[#8c6428] bg-[#1a0e08] px-3.5 py-2 text-xs font-bold text-[#f4d78e]">
            <span className="inline-flex items-center gap-1.5">
              <CrownBadgeIcon className="w-4 h-4" />
              <span>שיא אישי ({difficulty === 'challenge' ? 'מאתגר' : 'רגיל'})</span>
            </span>
            <span className="tabular-nums text-[#fff1c2]">
              {bestRecord.bestScore} נק׳ · {formatTimer(bestRecord.bestTimeSec)}
            </span>
          </div>
        )}

        {/* Primary Start CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full rounded-xl border-2 border-[#ffdf85] bg-[#b52039] px-6 py-3.5 font-royal text-xl sm:text-2xl font-black text-[#fff8e1] shadow-[0_6px_20px_rgba(143,24,46,0.6)] hover:bg-[#cc2743] active:scale-[0.99] transition-transform cursor-pointer"
        >
          התחל משחק
        </button>

        {/* Achievements & Classroom Leaderboard Buttons */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenAchievements}
            data-testid="open-achievements-btn"
            className="flex items-center justify-between rounded-xl border border-[#8c6428] bg-[#1d100a] px-3 py-2 text-xs sm:text-sm font-bold text-[#f2d282] hover:border-[#d4a246] hover:bg-[#2a170e] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <AchievementBadgeIcon type="trophy" unlocked={unlockedCount > 0} />
              <span className="truncate">הישגים</span>
            </span>
            <span className="tabular-nums font-extrabold text-[#ffdf73]">
              {unlockedCount}/{ACHIEVEMENTS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            data-testid="open-leaderboard-btn"
            className="flex items-center justify-between rounded-xl border border-[#8c6428] bg-[#1d100a] px-3 py-2 text-xs sm:text-sm font-bold text-[#f2d282] hover:border-[#d4a246] hover:bg-[#2a170e] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <CrownBadgeIcon className="w-4 h-4 shrink-0" />
              <span className="truncate">טבלת שיאים</span>
            </span>
            <span className="tabular-nums font-extrabold text-[#ffdf73]">
              {leaderboardCount}
            </span>
          </button>
        </div>
      </div>

      {/* Single flat borderless control hint line in bottom safe margin */}
      <div className="hud-text-shadow text-center text-xs sm:text-sm font-medium text-[#f2dfba]/90">
        חיצים / WASD תנועה · Space קפיצה · גרירת עכבר מבט · E מגילה או שיחה · N מוזיקה · M צלילים · P השהיה
      </div>
    </div>
  );
}

interface AchievementsModalProps {
  storedAchievements: StoredAchievements;
  onClose: () => void;
}

export function AchievementsModal({
  storedAchievements,
  onClose,
}: AchievementsModalProps) {
  const unlockedCount = countUnlockedAchievements(storedAchievements);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/82 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievements-modal-title"
      data-testid="achievements-modal"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto animate-modal-enter rounded-2xl border-2 border-[#d4a246] bg-[#24130c] p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div className="mb-4 flex items-center justify-between border-b border-[#7a5828] pb-3">
          <div className="flex items-center gap-2">
            <AchievementBadgeIcon type="trophy" unlocked={unlockedCount > 0} />
            <h2
              id="achievements-modal-title"
              className="font-royal text-2xl sm:text-3xl font-black text-[#ffeb99]"
            >
              הישגי ארמון שושן
            </h2>
          </div>
          <span className="tabular-nums rounded-lg border border-[#b5873d] bg-[#1a0e08] px-2.5 py-1 text-sm font-black text-[#ffdf73]">
            {unlockedCount}/{ACHIEVEMENTS.length}
          </span>
        </div>

        <AchievementsGrid storedAchievements={storedAchievements} />

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl border-2 border-[#d4a246] bg-[#3a2216] px-5 py-2.5 text-sm font-extrabold text-[#fff2c6] hover:bg-[#4c2d1d] cursor-pointer"
        >
          סגור
        </button>
      </div>
    </div>
  );
}

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onExitTitle: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onExitTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/82 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      data-testid="pause-modal"
    >
      <div className="w-full max-w-sm animate-modal-enter rounded-2xl border-2 border-[#d4a246] bg-[#26150d] p-6 text-center shadow-[0_24px_56px_rgba(0,0,0,0.8)]">
        <div className="mx-auto mb-2 flex justify-center">
          <CrownBadgeIcon className="w-9 h-9" />
        </div>
        <h2 id="pause-title" className="font-royal text-3xl font-black text-[#fff2c6]">
          המשחק מושהה
        </h2>
        <p className="mt-1.5 text-sm text-[#e5cfa3]">
          אפשר להמשיך לחקור את ארמון שושן מתי שתרצו
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded-xl border-2 border-[#ffdf85] bg-[#b52039] px-5 py-3 text-base font-extrabold text-[#fff8e1] hover:bg-[#cc2743] cursor-pointer"
          >
            המשך משחק
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full rounded-xl border-2 border-[#9e712d] bg-[#3a2216] px-5 py-2.5 text-sm font-bold text-[#f7e2b5] hover:bg-[#4a2c1d] cursor-pointer"
          >
            התחל מחדש
          </button>
          <button
            type="button"
            onClick={onExitTitle}
            className="w-full rounded-xl border border-[#6e4d23] bg-[#1f120b] px-5 py-2.5 text-sm font-bold text-[#d8be92] hover:bg-[#2c1a10] cursor-pointer"
          >
            חזרה למסך הפתיחה
          </button>
        </div>
      </div>
    </div>
  );
}

export interface VictorySnapshot {
  elapsedSec: number;
  score: number;
  hintsUsed: number;
  wrongAnswers: number;
  ornamentsCollected: number;
  stars: 1 | 2 | 3;
  isNewBest: boolean;
  ageTier: AgeTier;
  difficulty: DifficultyMode;
  bestScore: number;
  storedAchievements: StoredAchievements;
  newlyUnlockedAchievements: AchievementId[];
}

interface VictoryModalProps {
  snapshot: VictorySnapshot;
  onSaveToLeaderboard: (playerName: string) => {
    overallRank: number;
    tierRank: number;
    entryId: string;
  };
  onOpenLeaderboard: () => void;
  onPlayAgain: () => void;
  onExitTitle: () => void;
}

export function VictoryModal({
  snapshot,
  onSaveToLeaderboard,
  onOpenLeaderboard,
  onPlayAgain,
  onExitTitle,
}: VictoryModalProps) {
  const unlockedCount = countUnlockedAchievements(snapshot.storedAchievements);
  const [playerName, setPlayerName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [savedInfo, setSavedInfo] = useState<{
    name: string;
    tierRank: number;
    overallRank: number;
  } | null>(null);

  const handleSubmitName = (e: React.FormEvent) => {
    e.preventDefault();
    if (savedInfo) return;
    const cleaned = sanitizePlayerName(playerName);
    if (!cleaned) {
      setNameError('אנא כתבו שם לפני השמירה לטבלת השיאים');
      return;
    }
    setNameError(null);
    const res = onSaveToLeaderboard(cleaned);
    setSavedInfo({
      name: cleaned,
      tierRank: res.tierRank,
      overallRank: res.overallRank,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/68 p-3 sm:p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
      data-testid="victory-modal"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto animate-modal-enter rounded-2xl border-2 border-[#f4c95d] bg-[#26140c]/96 p-5 sm:p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="mb-1.5 flex justify-center gap-2" aria-label={`${snapshot.stars} מתוך 3 כוכבים`}>
          <RoyalStarIcon filled={snapshot.stars >= 1} size={38} />
          <RoyalStarIcon filled={snapshot.stars >= 2} size={44} />
          <RoyalStarIcon filled={snapshot.stars >= 3} size={38} />
        </div>

        <h2
          id="victory-title"
          className="font-royal text-3xl sm:text-4xl font-black text-[#ffeb99]"
        >
          הגעתם אל המלך אחשוורוש!
        </h2>
        <p className="mt-1 text-sm sm:text-base font-bold text-[#f7dfb0]">
          פורים שמח! המלך מברך אתכם בשרביט הזהב ({AGE_TIER_INFO[snapshot.ageTier].label})!
        </p>

        {snapshot.isNewBest && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#facc15] bg-[#8f182e] px-3 py-1 text-xs font-extrabold text-[#fff4c2]">
            <CrownBadgeIcon className="w-4 h-4" />
            <span>שיא אישי חדש נשמר!</span>
          </div>
        )}

        {/* 4 Mastery Stat Tiles */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-xl border border-[#9e712d] bg-[#1a0e09] p-2.5">
            <div className="text-[11px] font-bold text-[#d8ba84]">ניקוד סופי</div>
            <div className="tabular-nums mt-0.5 text-xl sm:text-2xl font-black text-[#ffdf73]">
              {Math.round(snapshot.score)}
            </div>
          </div>

          <div className="rounded-xl border border-[#9e712d] bg-[#1a0e09] p-2.5">
            <div className="text-[11px] font-bold text-[#d8ba84]">זמן</div>
            <div className="tabular-nums mt-0.5 text-xl sm:text-2xl font-black text-[#fff3d1]">
              {formatTimer(snapshot.elapsedSec)}
            </div>
          </div>

          <div className="rounded-xl border border-[#9e712d] bg-[#1a0e09] p-2.5">
            <div className="text-[11px] font-bold text-[#d8ba84]">רמזים</div>
            <div className="tabular-nums mt-0.5 text-xl sm:text-2xl font-black text-[#f4c95d]">
              {snapshot.hintsUsed}
            </div>
          </div>

          <div className="rounded-xl border border-[#9e712d] bg-[#1a0e09] p-2.5">
            <div className="text-[11px] font-bold text-[#d8ba84]">קישוטים נסתרים</div>
            <div className="tabular-nums mt-0.5 text-xl sm:text-2xl font-black text-[#7dd3fc]">
              {snapshot.ornamentsCollected}/10
            </div>
          </div>
        </div>

        {/* Local Classroom / Family Named Leaderboard Save Form */}
        <section
          className="mt-4 rounded-xl border border-[#a87c32] bg-[#1d100a] p-3.5 text-right"
          aria-label="שמירת שם בטבלת השיאים"
          data-testid="victory-leaderboard-section"
        >
          {savedInfo ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#bbf7d0]">
                <CrownBadgeIcon className="w-5 h-5 shrink-0" />
                <span>
                  נשמר בשם &ldquo;{savedInfo.name}&rdquo;!{' '}
                  {savedInfo.tierRank > 0
                    ? `מקום #${savedInfo.tierRank} ב${AGE_TIER_INFO[snapshot.ageTier].label}`
                    : 'נשמר בהצלחה'}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                data-testid="victory-open-leaderboard-btn"
                className="rounded-lg border border-[#f4c95d] bg-[#3a2216] px-3.5 py-1.5 text-xs font-extrabold text-[#ffeb99] hover:bg-[#4c2d1d] cursor-pointer"
              >
                צפו בטבלת השיאים
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitName} noValidate>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="leaderboard-player-name"
                  className="text-xs sm:text-sm font-extrabold text-[#ffdf73]"
                >
                  הוסיפו את שמכם לטבלת השיאים הכיתתית / המשפחתית
                </label>
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="text-xs font-bold text-[#e5cfa3] underline hover:text-[#ffeb99] cursor-pointer"
                >
                  צפייה בטבלה
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="leaderboard-player-name"
                  type="text"
                  value={playerName}
                  maxLength={MAX_PLAYER_NAME_LENGTH}
                  onChange={(e) => {
                    setPlayerName(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  placeholder="למשל: נועה (כיתה ג׳2)"
                  data-testid="leaderboard-name-input"
                  className="flex-1 rounded-xl border border-[#8c6428] bg-[#120905] px-3.5 py-2 text-sm font-bold text-[#fff4d4] placeholder-[#9c8260] focus:border-[#f4c95d] focus:outline-none"
                />
                <button
                  type="submit"
                  data-testid="save-leaderboard-btn"
                  className="rounded-xl border-2 border-[#f4c95d] bg-[#6e247a] px-5 py-2 text-sm font-extrabold text-[#fff8e1] hover:bg-[#822c91] cursor-pointer"
                >
                  שמור בטבלה
                </button>
              </div>
              {nameError && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-bold text-[#fca5a5]"
                  data-testid="leaderboard-name-error"
                >
                  {nameError}
                </p>
              )}
            </form>
          )}
        </section>

        {/* Dedicated Achievements Panel inside Victory Screen */}
        <section
          className="mt-4 rounded-xl border border-[#8c6428] bg-[#1c0f09] p-3.5 text-right"
          aria-label="חלונית הישגים"
          data-testid="victory-achievements-panel"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <AchievementBadgeIcon type="trophy" unlocked={unlockedCount > 0} />
              <h3 className="font-royal text-lg font-black text-[#ffdf73]">
                הישגים שנצברו
              </h3>
            </div>
            <span className="tabular-nums text-xs font-extrabold text-[#f2d282]">
              {unlockedCount}/{ACHIEVEMENTS.length} הושלמו
            </span>
          </div>
          <AchievementsGrid
            storedAchievements={snapshot.storedAchievements}
            newlyUnlockedIds={snapshot.newlyUnlockedAchievements}
          />
        </section>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full rounded-xl border-2 border-[#ffdf85] bg-[#b52039] px-6 py-3 font-royal text-xl font-black text-[#fff8e1] hover:bg-[#cc2743] cursor-pointer"
          >
            שחק שוב
          </button>
          <button
            type="button"
            onClick={onExitTitle}
            className="w-full rounded-xl border border-[#785525] bg-[#1e110a] px-5 py-3 text-sm font-bold text-[#dfc598] hover:bg-[#2c1a10] cursor-pointer"
          >
            חזרה למסך הפתיחה
          </button>
        </div>
      </div>
    </div>
  );
}

interface TimeoutModalProps {
  scrollsSolved: number;
  score: number;
  onRetry: () => void;
  onExitTitle: () => void;
}

export function TimeoutModal({
  scrollsSolved,
  score,
  onRetry,
  onExitTitle,
}: TimeoutModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/82 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="timeout-title"
      data-testid="timeout-modal"
    >
      <div className="w-full max-w-sm animate-modal-enter rounded-2xl border-2 border-[#d4a246] bg-[#26150d] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <h2 id="timeout-title" className="font-royal text-3xl font-black text-[#ffd875]">
          הזמן תם!
        </h2>
        <p className="mt-1.5 text-sm font-medium text-[#ebd6ae]">
          כמעט הגעתם אל חדר הכס של המלך אחשוורוש — נסו שוב ותצליחו!
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[#9e712d] bg-[#1a0e09] p-3">
            <div className="text-xs font-bold text-[#d8ba84]">מגילות שנמצאו</div>
            <div className="tabular-nums mt-1 text-2xl font-black text-[#fff3d1]">
              {scrollsSolved}/10
            </div>
          </div>
          <div className="rounded-xl border border-[#9e712d] bg-[#1a0e09] p-3">
            <div className="text-xs font-bold text-[#d8ba84]">ניקוד</div>
            <div className="tabular-nums mt-1 text-2xl font-black text-[#ffdf73]">
              {Math.round(score)}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="w-full rounded-xl border-2 border-[#ffdf85] bg-[#b52039] px-5 py-3 font-royal text-xl font-black text-[#fff8e1] hover:bg-[#cc2743] cursor-pointer"
          >
            נסה שוב
          </button>
          <button
            type="button"
            onClick={onExitTitle}
            className="w-full rounded-xl border border-[#785525] bg-[#1e110a] px-5 py-2.5 text-sm font-bold text-[#dfc598] hover:bg-[#2c1a10] cursor-pointer"
          >
            חזרה למסך הפתיחה
          </button>
        </div>
      </div>
    </div>
  );
}

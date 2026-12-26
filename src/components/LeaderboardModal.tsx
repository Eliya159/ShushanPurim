import React, { useState } from 'react';
import {
  LeaderboardEntry,
  LeaderboardFilter,
  filterLeaderboardEntries,
} from '../game/leaderboard';
import { formatTimer } from '../game/gameLogic';
import { AGE_TIER_INFO } from '../game/riddles';
import { CrownBadgeIcon, RoyalStarIcon } from './PalaceIcons';

interface LeaderboardModalProps {
  entries: readonly LeaderboardEntry[];
  initialFilter?: LeaderboardFilter;
  highlightEntryId?: string | null;
  onClearAll: () => void;
  onClose: () => void;
}

const FILTER_TABS: ReadonlyArray<{ id: LeaderboardFilter; label: string }> = [
  { id: 'all', label: 'הכול' },
  { id: 'young', label: AGE_TIER_INFO.young.label },
  { id: 'older', label: AGE_TIER_INFO.older.label },
];

export function LeaderboardModal({
  entries,
  initialFilter = 'all',
  highlightEntryId = null,
  onClearAll,
  onClose,
}: LeaderboardModalProps) {
  const [filter, setFilter] = useState<LeaderboardFilter>(initialFilter);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const visibleEntries = filterLeaderboardEntries(entries, filter);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/84 p-3 sm:p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
      data-testid="leaderboard-modal"
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col animate-modal-enter rounded-2xl border-2 border-[#d4a246] bg-[#24130c] p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.88)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#7a5828] pb-3">
          <div className="flex items-center gap-2">
            <CrownBadgeIcon className="w-6 h-6 shrink-0" />
            <div>
              <h2
                id="leaderboard-modal-title"
                className="font-royal text-2xl sm:text-3xl font-black text-[#ffeb99] leading-none"
              >
                טבלת שיאי הארמון
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#d9bc86]">
                טבלה מקומית לכיתה ולמשפחה (שמורה בדפדפן)
              </p>
            </div>
          </div>
          <span className="tabular-nums rounded-lg border border-[#b5873d] bg-[#1a0e08] px-2.5 py-1 text-xs font-black text-[#ffdf73]">
            {visibleEntries.length} שיאים
          </span>
        </div>

        {/* Segmented Age-Tier Filter Tabs */}
        <div
          className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-[#6e4d23] bg-[#190e08] p-1"
          role="tablist"
          aria-label="סינון טבלת שיאים לפי שכבת גיל"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`leaderboard-filter-${tab.id}`}
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-2 py-1.5 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#8f182e] text-[#fff6da] shadow-sm border border-[#f4c95d]/70'
                    : 'text-[#d8bc8b] hover:bg-[#2c180f]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Entries List / Empty State */}
        <div
          className="mt-3 flex-1 overflow-y-auto pr-0.5 space-y-2 min-h-[180px]"
          data-testid="leaderboard-list"
        >
          {visibleEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#7a5828] bg-[#1a0e08]/80 px-4 py-10 text-center">
              <CrownBadgeIcon className="w-8 h-8 opacity-75" />
              <p className="mt-2.5 text-sm sm:text-base font-extrabold text-[#ffeb99]">
                עדיין אין שיאים שמורים בקבוצה זו
              </p>
              <p className="mt-1 text-xs font-medium text-[#d8be92]">
                השלימו את ההרפתקה עד לחדר הכס והכניסו את שמכם כדי להוביל את הטבלה!
              </p>
            </div>
          ) : (
            visibleEntries.map((entry, idx) => {
              const rank = idx + 1;
              const isHighlighted = highlightEntryId === entry.id;
              const rankColor =
                rank === 1
                  ? 'bg-[#eab308] text-[#24130c] border-[#fef08a]'
                  : rank === 2
                  ? 'bg-[#cbd5e1] text-[#1e293b] border-[#f8fafc]'
                  : rank === 3
                  ? 'bg-[#c2783e] text-[#fff7ed] border-[#fdba74]'
                  : 'bg-[#2c1910] text-[#e5cfa3] border-[#6e4d23]';

              return (
                <div
                  key={entry.id}
                  data-testid="leaderboard-row"
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                    isHighlighted
                      ? 'border-[#facc15] bg-[#452110] shadow-[0_0_14px_rgba(250,204,21,0.28)]'
                      : 'border-[#6e4d23] bg-[#1b0f09]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-black ${rankColor}`}
                    >
                      {rank}
                    </span>
                    <div className="min-w-0 text-right">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm sm:text-base font-extrabold text-[#fff4d4]">
                          {entry.playerName}
                        </span>
                        {isHighlighted && (
                          <span className="shrink-0 rounded bg-[#b52039] px-1.5 py-0.5 text-[10px] font-black text-[#fff4c2]">
                            חדש!
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] font-semibold text-[#d4b886]">
                        <span>{AGE_TIER_INFO[entry.ageTier].label}</span>
                        <span>·</span>
                        <span>{entry.difficulty === 'challenge' ? 'מאתגר' : 'רגיל'}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 align-middle">
                          {[1, 2, 3].map((s) => (
                            <RoyalStarIcon key={s} filled={entry.stars >= s} size={12} />
                          ))}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-left">
                    <div className="tabular-nums text-base sm:text-lg font-black text-[#ffdf73]">
                      {entry.score} <span className="text-[11px] font-bold">נק׳</span>
                    </div>
                    <div className="tabular-nums text-[11px] font-bold text-[#e5cfa3]">
                      {formatTimer(entry.elapsedSec)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Actions + Safe 2-step Reset */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#5c3d1e] pt-3">
          {entries.length > 0 ? (
            confirmingReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmingReset(false);
                  }}
                  data-testid="confirm-clear-leaderboard-btn"
                  className="rounded-lg border border-[#f87171] bg-[#7f1d1d] px-3 py-1.5 text-xs font-extrabold text-[#fee2e2] hover:bg-[#991b1b] cursor-pointer"
                >
                  אשר מחיקת הכול
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="rounded-lg border border-[#785525] bg-[#1e110a] px-2.5 py-1.5 text-xs font-bold text-[#d8bc8b] hover:bg-[#2c1a10] cursor-pointer"
                >
                  ביטול
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                data-testid="clear-leaderboard-btn"
                className="rounded-lg border border-[#6e4d23] bg-[#1b0f09] px-3 py-1.5 text-xs font-bold text-[#d4b886] hover:border-[#f87171] hover:text-[#fecaca] cursor-pointer"
              >
                איפוס טבלה
              </button>
            )
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            data-testid="close-leaderboard-btn"
            className="rounded-xl border-2 border-[#d4a246] bg-[#3a2216] px-6 py-2 text-sm font-extrabold text-[#fff2c6] hover:bg-[#4c2d1d] cursor-pointer"
          >
            סגור
          </button>
        </div>
      </div>
    </div>
  );
}

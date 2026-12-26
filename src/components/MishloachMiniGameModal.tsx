import React, { useRef, useState } from 'react';
import {
  MISHLOACH_BONUS_POINTS,
  MISHLOACH_TARGET_COUNT,
  MishloachItemId,
  createMishloachGameState,
  selectMishloachItem,
} from '../game/purimMiniGames';
import { palaceAudio } from '../game/audio';

interface MishloachMiniGameModalProps {
  onComplete: (bonusPoints: number) => void;
}

function MishloachItemSvg({ id }: { id: MishloachItemId }) {
  switch (id) {
    case 'hamantaschen':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <path d="M32 9L56 50H8L32 9z" fill="#eab364" stroke="#78350f" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="32" cy="36" r="9.5" fill="#3b1d14" />
          <circle cx="30" cy="34" r="1.6" fill="#fde68a" />
          <circle cx="35" cy="37" r="1.5" fill="#fde68a" />
        </svg>
      );
    case 'grapeJuice':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <rect x="27" y="8" width="10" height="10" rx="2" fill="#f59e0b" stroke="#78350f" strokeWidth="2.4" />
          <path d="M24 18h16l5 12v24a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V30l5-12z" fill="#7e22ce" stroke="#3b0764" strokeWidth="2.6" />
          <rect x="23" y="34" width="18" height="13" rx="2.5" fill="#fef3c7" />
          <circle cx="32" cy="40.5" r="4" fill="#9333ea" />
        </svg>
      );
    case 'candy':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <path d="M12 22l10 10-10 10 3-10-3-10zM52 22L42 32l10 10-3-10 3-10z" fill="#f43f5e" stroke="#881337" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="13" fill="#fb7185" stroke="#881337" strokeWidth="2.6" />
          <path d="M24 25c4 3 12 11 16 14M28 21c4 3 11 10 15 13" stroke="#fff1f2" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'cookie':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <circle cx="32" cy="32" r="20" fill="#d99b43" stroke="#78350f" strokeWidth="3" />
          <circle cx="24" cy="25" r="2.8" fill="#451a03" />
          <circle cx="39" cy="23" r="2.6" fill="#451a03" />
          <circle cx="32" cy="34" r="3" fill="#451a03" />
          <circle cx="23" cy="39" r="2.5" fill="#451a03" />
          <circle cx="40" cy="40" r="2.7" fill="#451a03" />
        </svg>
      );
    case 'grapes':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <path d="M32 10c2 4 1 8 0 10" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 14c7-5 13-2 11 4-4 2-8 1-11-4z" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
          <circle cx="24" cy="28" r="6" fill="#9333ea" stroke="#3b0764" strokeWidth="2" />
          <circle cx="36" cy="28" r="6" fill="#a855f7" stroke="#3b0764" strokeWidth="2" />
          <circle cx="30" cy="36" r="6" fill="#7e22ce" stroke="#3b0764" strokeWidth="2" />
          <circle cx="22" cy="38" r="5.5" fill="#a855f7" stroke="#3b0764" strokeWidth="2" />
          <circle cx="38" cy="38" r="5.5" fill="#9333ea" stroke="#3b0764" strokeWidth="2" />
          <circle cx="30" cy="47" r="6" fill="#9333ea" stroke="#3b0764" strokeWidth="2" />
        </svg>
      );
    case 'oldShoe':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <path d="M12 44V24h14l4 10h16c4 0 7 3 7 7v5H12v-2z" fill="#78716c" stroke="#292524" strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="11" y="45" width="43" height="5" rx="2" fill="#44403c" />
        </svg>
      );
    case 'broom':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <path d="M46 10L24 38" stroke="#92400e" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M17 34l14 11-9 11-12-9 7-13z" fill="#ca8a04" stroke="#713f12" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );
    case 'stone':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <path d="M14 44l5-19 16-8 16 9 3 18-12 7H22l-8-7z" fill="#94a3b8" stroke="#334155" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M24 27l7 5M36 39l6-4" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'hamanHat':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <path d="M10 44L32 16l22 28H10z" fill="#312e81" stroke="#1e1b4b" strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="8" y="42" width="48" height="7" rx="3.5" fill="#4338ca" stroke="#1e1b4b" strokeWidth="2.4" />
          <circle cx="32" cy="31" r="4" fill="#facc15" />
        </svg>
      );
  }
}

export function MishloachMiniGameModal({ onComplete }: MishloachMiniGameModalProps) {
  const [game, setGame] = useState(() => createMishloachGameState());
  const completedCalledRef = useRef(false);

  const handleSelectItem = (itemId: MishloachItemId) => {
    if (game.completed) return;
    const { state: next, outcome } = selectMishloachItem(game, itemId);
    if (outcome === 'ignored') return;

    setGame(next);

    if (outcome === 'wrong') {
      palaceAudio.playWrong();
    } else if (outcome === 'packed') {
      palaceAudio.playBasketPack(next.packedIds.length);
    } else if (outcome === 'completed') {
      palaceAudio.playGroggerComplete();
      if (!completedCalledRef.current) {
        completedCalledRef.current = true;
        window.setTimeout(() => {
          onComplete(MISHLOACH_BONUS_POINTS);
        }, 1050);
      }
    }
  };

  const packedCount = game.packedIds.length;
  const pct = Math.round((packedCount / MISHLOACH_TARGET_COUNT) * 100);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/84 p-3 sm:p-5 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mishloach-modal-title"
      data-testid="mishloach-modal"
    >
      <div className="w-full max-w-lg animate-modal-enter rounded-2xl border-2 border-[#f4c95d] bg-[#24130c] p-5 sm:p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        <div className="text-xs font-extrabold tracking-wide text-[#f4c95d]">
          אתגר פתיחת שער אולם המשתה (שער #4)
        </div>
        <h2
          id="mishloach-modal-title"
          className="font-royal mt-1 text-2xl sm:text-3xl font-black text-[#ffeb99]"
        >
          סדרו את משלוח המנות!
        </h2>
        <p className="mt-1 text-xs sm:text-sm font-medium text-[#e8d2a6]">
          בחרו רק את 5 המאכלים והמשקאות הטעימים שמתאימים לסלסילת הפורים (היזהרו מחפצים מצחיקים!)
        </p>

        {/* Royal Basket Progress Bar */}
        <div className="mt-3.5 rounded-xl border border-[#8c6428] bg-[#170c07] p-3">
          <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
            <span className="text-[#ffdf73]">🧺 סלסילת משלוח המנות</span>
            <span
              className="tabular-nums text-[#86efac]"
              data-testid="mishloach-progress-readout"
            >
              {packedCount}/{MISHLOACH_TARGET_COUNT} מאכלים
            </span>
          </div>
          <div className="mt-2 h-3.5 w-full overflow-hidden rounded-full border border-[#a87c32] bg-[#0e0704]">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${pct}%`,
                background: game.completed
                  ? '#22c55e'
                  : 'linear-gradient(90deg, #b52039 0%, #f59e0b 65%, #fde047 100%)',
              }}
            />
          </div>
        </div>

        {/* 3x3 Purim Treats & Distractors Grid */}
        <div
          className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5"
          data-testid="mishloach-items-grid"
        >
          {game.items.map((item) => {
            const isPacked = game.packedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={isPacked || game.completed}
                onClick={() => handleSelectItem(item.id)}
                data-testid={`mishloach-item-${item.id}`}
                data-valid={item.isValidTreat ? 'true' : 'false'}
                className={`flex flex-col items-center justify-center rounded-xl border-2 px-2 py-2.5 transition-all cursor-pointer disabled:cursor-default ${
                  isPacked
                    ? 'border-[#22c55e] bg-[#173620] text-[#bbf7d0]'
                    : 'border-[#9e712d] bg-[#331c12] text-[#fff2cc] hover:border-[#ffdf85] hover:bg-[#462619] active:scale-95'
                }`}
              >
                <MishloachItemSvg id={item.id} />
                <span className="mt-1 text-xs font-extrabold leading-tight">
                  {item.label}
                </span>
                {isPacked && (
                  <span className="mt-0.5 text-[10px] font-black text-[#86efac]">
                    ✓ בסלסילה
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Live Feedback Banner */}
        <div className="mt-4 min-h-[42px] flex items-center justify-center">
          {game.lastMessage ? (
            <div
              role="status"
              data-testid="mishloach-feedback"
              className={`w-full rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-extrabold ${
                game.lastMessage.type === 'complete'
                  ? 'border-[#22c55e] bg-[#14331d] text-[#bbf7d0]'
                  : game.lastMessage.type === 'packed'
                  ? 'border-[#eab308] bg-[#36220e] text-[#fef08a]'
                  : 'border-[#f87171] bg-[#3d1519] text-[#fecaca]'
              }`}
            >
              {game.lastMessage.type === 'complete'
                ? `🎉 ${game.lastMessage.text} (+${MISHLOACH_BONUS_POINTS} נק׳)`
                : game.lastMessage.text}
            </div>
          ) : (
            <span className="text-xs font-bold text-[#d9be8d]">
              לחצו על 5 מאכלים טעימים כדי להרכיב את משלוח המנות המלכותי
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

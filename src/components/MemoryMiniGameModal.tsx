import React, { useEffect, useRef, useState } from 'react';
import {
  MEMORY_BONUS_POINTS,
  MEMORY_TOTAL_PAIRS,
  PurimMemorySymbolId,
  createMemoryGameState,
  flipMemoryCard,
  resolveMemoryMismatch,
} from '../game/purimMiniGames';
import { palaceAudio } from '../game/audio';

interface MemoryMiniGameModalProps {
  onComplete: (bonusPoints: number) => void;
}

function MemorySymbolSvg({ id }: { id: PurimMemorySymbolId }) {
  if (id === 'crown') {
    return (
      <svg viewBox="0 0 64 64" className="w-11 h-11 sm:w-12 sm:h-12" aria-hidden="true">
        <path
          d="M10 46L6 20l15 11 11-17 11 17 15-11-4 26H10z"
          fill="#facc15"
          stroke="#713f12"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="10" y="46" width="44" height="8" rx="3" fill="#eab308" stroke="#713f12" strokeWidth="2.5" />
        <circle cx="32" cy="14" r="4" fill="#e11d48" />
        <circle cx="17" cy="36" r="3" fill="#2563eb" />
        <circle cx="32" cy="35" r="3.5" fill="#e11d48" />
        <circle cx="47" cy="36" r="3" fill="#2563eb" />
      </svg>
    );
  }
  if (id === 'scroll') {
    return (
      <svg viewBox="0 0 64 64" className="w-11 h-11 sm:w-12 sm:h-12" aria-hidden="true">
        <rect x="14" y="14" width="36" height="36" rx="4" fill="#fef0c7" stroke="#78350f" strokeWidth="3" />
        <rect x="10" y="8" width="9" height="48" rx="4.5" fill="#d97706" stroke="#78350f" strokeWidth="2.5" />
        <rect x="45" y="8" width="9" height="48" rx="4.5" fill="#d97706" stroke="#78350f" strokeWidth="2.5" />
        <path d="M23 24h18M23 32h18M23 40h13" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'grogger') {
    return (
      <svg viewBox="0 0 64 64" className="w-11 h-11 sm:w-12 sm:h-12" aria-hidden="true">
        <rect x="28" y="34" width="8" height="22" rx="3.5" fill="#92400e" stroke="#451a03" strokeWidth="2.5" />
        <circle cx="32" cy="24" r="10" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" />
        <rect x="27" y="14" width="29" height="19" rx="4" fill="#b91c1c" stroke="#450a0a" strokeWidth="2.5" />
        <circle cx="32" cy="24" r="4" fill="#fef08a" />
        <path d="M40 20h10M40 27h10" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  // hamantaschen
  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11 sm:w-12 sm:h-12" aria-hidden="true">
      <path
        d="M32 9L56 50H8L32 9z"
        fill="#eab364"
        stroke="#78350f"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="36" r="10" fill="#3b1d14" />
      <circle cx="29" cy="33" r="1.7" fill="#fde68a" />
      <circle cx="35" cy="35" r="1.6" fill="#fde68a" />
      <circle cx="32" cy="39" r="1.5" fill="#fde68a" />
    </svg>
  );
}

export function MemoryMiniGameModal({ onComplete }: MemoryMiniGameModalProps) {
  const [game, setGame] = useState(() => createMemoryGameState());
  const mismatchTimerRef = useRef<number | null>(null);
  const completedCalledRef = useRef(false);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current !== null) {
        window.clearTimeout(mismatchTimerRef.current);
      }
    };
  }, []);

  const handleCardClick = (cardId: number) => {
    if (game.completed || game.awaitingMismatchHide) return;

    const { state: next, outcome } = flipMemoryCard(game, cardId);
    if (outcome === 'ignored') return;

    setGame(next);

    if (outcome === 'first_flipped') {
      palaceAudio.playCardFlip();
    } else if (outcome === 'matched') {
      if (next.completed) {
        palaceAudio.playGroggerComplete();
        if (!completedCalledRef.current) {
          completedCalledRef.current = true;
          window.setTimeout(() => {
            onComplete(MEMORY_BONUS_POINTS);
          }, 950);
        }
      } else {
        palaceAudio.playCorrect();
      }
    } else if (outcome === 'mismatched') {
      palaceAudio.playWrong();
      mismatchTimerRef.current = window.setTimeout(() => {
        setGame((cur) => resolveMemoryMismatch(cur));
        mismatchTimerRef.current = null;
      }, 680);
    }
  };

  const progressPct = Math.round((game.matchedPairs / MEMORY_TOTAL_PAIRS) * 100);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/84 p-3 sm:p-5 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-modal-title"
      data-testid="memory-modal"
    >
      <div className="w-full max-w-lg animate-modal-enter rounded-2xl border-2 border-[#f4c95d] bg-[#24130c] p-5 sm:p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        <div className="text-xs font-extrabold tracking-wide text-[#f4c95d]">
          אתגר פתיחת שער גלריית העמודים (שער #3)
        </div>
        <h2
          id="memory-modal-title"
          className="font-royal mt-1 text-2xl sm:text-3xl font-black text-[#ffeb99]"
        >
          משחק זיכרון: סמלי פורים
        </h2>
        <p className="mt-1 text-xs sm:text-sm font-medium text-[#e8d2a6]">
          מצאו את 4 זוגות הסמלים הזהים כדי לפתוח את שער הזהב!
        </p>

        {/* Progress & Moves Row */}
        <div className="mt-3.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-extrabold">
          <span className="text-[#ffdf73] tabular-nums" data-testid="memory-pairs-readout">
            זוגות שנמצאו: {game.matchedPairs}/{MEMORY_TOTAL_PAIRS}
          </span>
          <span className="text-[#d9be8d] tabular-nums">מהלכים: {game.moves}</span>
        </div>
        <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full border border-[#a87c32] bg-[#140a06]">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              background: game.completed
                ? '#22c55e'
                : 'linear-gradient(90deg, #b52039 0%, #eab308 100%)',
            }}
          />
        </div>

        {/* 4x2 Purim Memory Cards Grid */}
        <div
          className="mt-4 grid grid-cols-4 gap-2 sm:gap-2.5"
          data-testid="memory-cards-grid"
        >
          {game.cards.map((card) => {
            const isFaceUp = card.flipped || card.matched;
            return (
              <button
                key={card.cardId}
                type="button"
                disabled={isFaceUp || game.awaitingMismatchHide || game.completed}
                onClick={() => handleCardClick(card.cardId)}
                data-testid={`memory-card-${card.cardId}`}
                data-symbol={card.symbolId}
                aria-label={isFaceUp ? card.label : `קלף סגור ${card.cardId + 1}`}
                className={`flex aspect-[4/5] flex-col items-center justify-center rounded-xl border-2 p-1.5 transition-all cursor-pointer disabled:cursor-default ${
                  card.matched
                    ? 'border-[#22c55e] bg-[#173620] shadow-[0_0_14px_rgba(34,197,94,0.3)]'
                    : isFaceUp
                    ? 'border-[#ffdf85] bg-[#fff5d9] text-[#351d0a]'
                    : 'border-[#b5873d] bg-[#3e1a4a] hover:border-[#ffdf85] hover:bg-[#512261] active:scale-95'
                }`}
              >
                {isFaceUp ? (
                  <>
                    <MemorySymbolSvg id={card.symbolId} />
                    <span
                      className={`mt-1 text-[10px] sm:text-[11px] font-black leading-tight ${
                        card.matched ? 'text-[#bbf7d0]' : 'text-[#4a260a]'
                      }`}
                    >
                      {card.label}
                    </span>
                  </>
                ) : (
                  <svg viewBox="0 0 48 48" className="w-8 h-8 opacity-90" aria-hidden="true">
                    <circle cx="24" cy="24" r="17" fill="none" stroke="#f4c95d" strokeWidth="2.5" />
                    <path
                      d="M24 11l3.6 8.6L37 20.5l-7.2 6.1 2.2 9.2L24 31l-8 4.8 2.2-9.2L11 20.5l9.4-.9L24 11z"
                      fill="#f4c95d"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>

        {/* Status Footer */}
        <div className="mt-4 min-h-[28px] text-xs sm:text-sm font-extrabold">
          {game.completed ? (
            <span className="text-[#86efac]">
              🎉 כל הזוגות נמצאו! +{MEMORY_BONUS_POINTS} נק׳ — שער הזהב נפתח!
            </span>
          ) : (
            <span className="text-[#d9be8d]">
              לחצו על שני קלפים בכל תור כדי לחשוף זוגות תואמים
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

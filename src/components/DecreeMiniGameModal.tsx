import React, { useState } from 'react';
import {
  DECREE_BONUS_POINTS,
  DecreeGameState,
  createDecreeGameState,
  selectDecreeWord,
} from '../game/purimMiniGames';
import { AgeTier } from '../game/riddles';
import { palaceAudio } from '../game/audio';

interface DecreeMiniGameModalProps {
  ageTier: AgeTier;
  onComplete: (bonusPoints: number) => void;
}

export function DecreeMiniGameModal({
  ageTier,
  onComplete,
}: DecreeMiniGameModalProps) {
  const [game, setGame] = useState<DecreeGameState>(() =>
    createDecreeGameState(ageTier)
  );
  const [doneTriggered, setDoneTriggered] = useState(false);

  const handleSelectWord = (wordId: string) => {
    if (doneTriggered || game.completed) return;
    const res = selectDecreeWord(game, wordId);
    if (res.outcome === 'ignored') return;

    setGame(res.state);

    if (res.outcome === 'wrong') {
      palaceAudio.playWrong();
      return;
    }

    if (res.outcome === 'placed') {
      palaceAudio.playDecreeStamp(res.state.activeSlotIndex);
      return;
    }

    if (res.outcome === 'completed') {
      palaceAudio.playGroggerComplete();
      setDoneTriggered(true);
      window.setTimeout(() => {
        onComplete(DECREE_BONUS_POINTS);
      }, 950);
    }
  };

  const { template, filledSlots, activeSlotIndex, usedWordIds, completed } = game;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/84 p-3 sm:p-5 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="decree-modal-title"
      data-testid="decree-minigame-modal"
    >
      <div className="w-full max-w-xl animate-modal-enter rounded-2xl border-2 border-[#f4c95d] bg-[#24130b] p-4 sm:p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        {/* Header */}
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#a5b4fc]/60 bg-[#2e1b4d] px-3 py-1 text-xs font-extrabold text-[#e0e7ff]">
          אתגר פתיחת שער חדר הסופרים · +{DECREE_BONUS_POINTS} נק׳
        </div>

        <h2
          id="decree-modal-title"
          className="font-royal mt-2 text-2xl sm:text-3xl font-black text-[#ffeb99]"
        >
          פענוח איגרת המלך
        </h2>
        <p className="mt-1 text-xs sm:text-sm font-bold text-[#ecd4a6]">
          השלימו את 3 המילים החסרות באיגרת המלכותית לפי הסדר כדי לחתום אותה בטבעת המלך!
        </p>

        {/* Royal Parchment Decree Display */}
        <div className="parchment-scroll mt-4 rounded-xl border-2 border-[#b5873d] px-4 py-4 sm:px-6 sm:py-5 text-right text-[#2f1a08]">
          <div className="mb-2 flex items-center justify-between border-b border-[#b5873d]/50 pb-1.5 text-xs font-extrabold text-[#8f1d31]">
            <span>{template.title}</span>
            <span className="tabular-nums">
              {Math.min(3, activeSlotIndex)}/3 מילים שובצו
            </span>
          </div>

          <p className="font-royal text-lg sm:text-2xl font-black leading-relaxed text-[#2b1506]">
            <span>{template.segments[0]}</span>
            {[0, 1, 2].map((slotIdx) => {
              const value = filledSlots[slotIdx];
              const isActive = !completed && activeSlotIndex === slotIdx;
              return (
                <React.Fragment key={slotIdx}>
                  <span
                    data-testid={`decree-slot-${slotIdx}`}
                    className={`mx-1 inline-block min-w-[76px] rounded-lg border-2 px-2.5 py-0.5 text-center transition-colors ${
                      value
                        ? 'border-[#15803d] bg-[#dcfce7] text-[#14532d]'
                        : isActive
                        ? 'border-[#b52039] bg-[#fff0c2] text-[#8f1d31] shadow-[0_0_0_2px_rgba(181,32,57,0.28)]'
                        : 'border-[#b5873d]/60 bg-[#f2dfc0] text-[#7c5c33]'
                    }`}
                  >
                    {value ?? (isActive ? '____ ?' : '____')}
                  </span>
                  <span>{template.segments[slotIdx + 1]}</span>
                </React.Fragment>
              );
            })}
          </p>

          {!completed && activeSlotIndex < 3 && (
            <div className="mt-3 rounded-lg border border-[#9e712d]/50 bg-[#f7e7bf] px-3 py-1.5 text-xs sm:text-sm font-bold text-[#522e0c]">
              רמז למילה הבאה (#{activeSlotIndex + 1}): {template.slotHints[activeSlotIndex]}
            </div>
          )}
        </div>

        {/* Shuffled Wax-Seal Word Bank */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {game.wordBank.map((opt) => {
            const isUsed = usedWordIds.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                disabled={isUsed || completed}
                onClick={() => handleSelectWord(opt.id)}
                data-testid={`decree-word-${opt.id}`}
                className={`rounded-xl border-2 px-3 py-2.5 text-sm sm:text-base font-black transition-all cursor-pointer disabled:cursor-default ${
                  isUsed
                    ? 'border-[#15803d]/60 bg-[#143322] text-[#86efac] opacity-60 line-through'
                    : 'border-[#d4a246] bg-[#361d12] text-[#fff4d4] hover:border-[#fde047] hover:bg-[#4a2818] active:scale-95'
                }`}
              >
                {opt.text}
              </button>
            );
          })}
        </div>

        {/* Live Feedback Banner */}
        <div
          role="status"
          className={`mt-3.5 min-h-[42px] flex items-center justify-center rounded-xl border px-3 py-2 text-xs sm:text-sm font-extrabold ${
            game.lastMessage?.type === 'complete'
              ? 'border-[#22c55e] bg-[#143824] text-[#bbf7d0]'
              : game.lastMessage?.type === 'wrong'
              ? 'border-[#f59e0b] bg-[#3d1e0c] text-[#fde68a]'
              : game.lastMessage?.type === 'placed'
              ? 'border-[#38bdf8] bg-[#13293d] text-[#bae6fd]'
              : 'border-[#6e4c1e] bg-[#1b0e08] text-[#e5cfa3]'
          }`}
        >
          {game.lastMessage?.text ??
            'בחרו ממאגר המילים את המילה המתאימה למשבצת המסומנת באדום!'}
        </div>
      </div>
    </div>
  );
}

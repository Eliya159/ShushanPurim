import React, { useEffect, useState } from 'react';
import {
  AGE_TIER_INFO,
  AgeTier,
  PurimRiddle,
  RIDDLE_DIFFICULTY_INFO,
} from '../game/riddles';
import { HINT_PENALTY } from '../game/gameLogic';

interface RiddleModalProps {
  scrollNumber: number; // 1..10
  totalScrolls?: number;
  zoneName: string;
  ageTier: AgeTier;
  riddle: PurimRiddle;
  npcClue?: { characterName: string; text: string } | null;
  onUseHint: () => void;
  onWrongAttempt: () => void;
  onSolved: (wrongAttemptsOnThisRiddle: number) => void;
  onClose: () => void;
}

const OPTION_LETTERS = ['א', 'ב', 'ג', 'ד'];

export function RiddleModal({
  scrollNumber,
  totalScrolls = 10,
  zoneName,
  ageTier,
  riddle,
  npcClue,
  onUseHint,
  onWrongAttempt,
  onSolved,
  onClose,
}: RiddleModalProps) {
  const [hintRevealed, setHintRevealed] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [triedWrongIndices, setTriedWrongIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{
    type: 'wrong' | 'correct';
    text: string;
  } | null>(null);
  const [isSolved, setIsSolved] = useState(false);
  const levelInfo = RIDDLE_DIFFICULTY_INFO[riddle.level];

  const handleSelectOption = (idx: number) => {
    if (isSolved) return;

    if (idx === riddle.correctIndex) {
      setIsSolved(true);
      setFeedback({ type: 'correct', text: riddle.correctFact });
      window.setTimeout(() => {
        onSolved(wrongCount);
      }, 1150);
    } else {
      if (!triedWrongIndices.includes(idx)) {
        setTriedWrongIndices((prev) => [...prev, idx]);
        setWrongCount((c) => c + 1);
        onWrongAttempt();
      }
      setFeedback({ type: 'wrong', text: riddle.wrongFeedback[idx] });
    }
  };

  const handleRevealHint = () => {
    if (hintRevealed || isSolved) return;
    setHintRevealed(true);
    onUseHint();
  };

  // Allow keyboard 1-4 selection & Escape to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isSolved) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        e.preventDefault();
        handleSelectOption(num - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/80 p-3 sm:p-6 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="riddle-modal-title"
      data-testid="riddle-modal"
    >
      <div className="relative w-full max-w-xl animate-modal-enter">
        {/* Top Wooden & Gold Megillah Roller Rod */}
        <div className="mx-auto flex items-center justify-between px-2">
          <div className="h-5 w-7 rounded-full border-2 border-[#4d2909] bg-[#eab949]" />
          <div className="h-4 flex-1 rounded-sm border-y-2 border-[#4d2909] bg-[#824d1d] shadow-md" />
          <div className="h-5 w-7 rounded-full border-2 border-[#4d2909] bg-[#eab949]" />
        </div>

        {/* Antique Parchment Body */}
        <div className="parchment-scroll -my-1.5 mx-2 sm:mx-4 rounded-md px-5 py-5 sm:px-8 sm:py-6 text-[#341f0b]">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#b5873d]/55 pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#8f1d31]">
                <span>
                  מגילה {scrollNumber} מתוך {totalScrolls} · {zoneName} · {AGE_TIER_INFO[ageTier].label} · {riddle.topic}
                </span>
                <span
                  data-testid="riddle-difficulty-badge"
                  className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-black leading-none ${levelInfo.badgeClass}`}
                >
                  רמה: {levelInfo.label}
                </span>
              </div>
              <h2
                id="riddle-modal-title"
                className="font-royal mt-1 text-xl sm:text-2xl font-black leading-snug text-[#2b1506]"
              >
                {riddle.question}
              </h2>
            </div>
            {!isSolved && (
              <button
                type="button"
                onClick={onClose}
                aria-label="סגור מגילה"
                className="shrink-0 flex h-9 w-9 items-center justify-center rounded-lg border border-[#9e712d] bg-[#e6ce9a] text-[#452409] font-bold hover:bg-[#d8bc80] cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Free Character Clue Banner (if player talked to this room's character) */}
          {npcClue && !isSolved && (
            <div
              className="mt-3 rounded-lg border border-[#15803d]/60 bg-[#ecfdf5] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#14532d]"
              data-testid="riddle-npc-clue-banner"
            >
              <span className="font-black text-[#166534]">
                💬 רמז מ{npcClue.characterName}:{' '}
              </span>
              {npcClue.text}
            </div>
          )}

          {/* 4 Multiple Choice Options */}
          <div className="mt-4 grid grid-cols-1 gap-2.5">
            {riddle.options.map((opt, idx) => {
              const isWrongTried = triedWrongIndices.includes(idx);
              const isCorrectChosen = isSolved && idx === riddle.correctIndex;

              let btnStyle =
                'border-[#b5873d] bg-[#fff7e2] text-[#2f1a08] hover:border-[#8f1d31] hover:bg-[#fff0c9]';
              if (isCorrectChosen) {
                btnStyle =
                  'border-[#15803d] bg-[#dcfce7] text-[#14532d] shadow-[0_0_0_2px_rgba(21,128,61,0.35)]';
              } else if (isWrongTried) {
                btnStyle =
                  'border-[#b91c1c]/45 bg-[#f4e2c2] text-[#7c4d2e] line-through opacity-75';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isSolved || isWrongTried}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex items-center gap-3 rounded-lg border-2 px-3.5 py-2.5 text-right font-bold transition-colors cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#9e712d] bg-[#ebd39b] text-sm font-black text-[#452409]">
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="text-sm sm:text-base leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Educational Feedback Banner */}
          {feedback && (
            <div
              role="status"
              className={`mt-4 rounded-lg border-2 px-4 py-3 text-sm sm:text-base font-bold leading-snug ${
                feedback.type === 'correct'
                  ? 'border-[#15803d] bg-[#dcfce7] text-[#14532d]'
                  : 'border-[#b45309] bg-[#fef3c7] text-[#78350f]'
              }`}
            >
              {feedback.type === 'correct' ? '🎉 ' : '💡 '}
              {feedback.text}
            </div>
          )}

          {/* Hint Box */}
          {hintRevealed && !isSolved && (
            <div className="mt-3 rounded-lg border border-[#9c6f27] bg-[#f7e7bf] px-4 py-2.5 text-sm font-medium text-[#4a2b0d]">
              <span className="font-extrabold text-[#8f1d31]">רמז המגילה: </span>
              {riddle.hint}
            </div>
          )}

          {/* Footer Action Row */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#b5873d]/45">
            {!isSolved ? (
              <button
                type="button"
                disabled={hintRevealed}
                onClick={handleRevealHint}
                className="rounded-lg border-2 border-[#9e712d] bg-[#edd499] px-4 py-2 text-sm font-extrabold text-[#472508] hover:bg-[#e5c273] disabled:opacity-55 cursor-pointer disabled:cursor-default"
              >
                {hintRevealed ? 'הרמז הוצג' : `רמז (-${HINT_PENALTY} נק׳)`}
              </button>
            ) : (
              <span className="text-sm font-extrabold text-[#15803d]">
                שער הזהב נפתח! ממשיכים אל החדר הבא...
              </span>
            )}
            <span className="text-xs font-semibold text-[#6e491d]">
              בחרו תשובה לפתיחת שער הזהב
            </span>
          </div>
        </div>

        {/* Bottom Wooden & Gold Megillah Roller Rod */}
        <div className="mx-auto flex items-center justify-between px-2">
          <div className="h-5 w-7 rounded-full border-2 border-[#4d2909] bg-[#eab949]" />
          <div className="h-4 flex-1 rounded-sm border-y-2 border-[#4d2909] bg-[#824d1d] shadow-md" />
          <div className="h-5 w-7 rounded-full border-2 border-[#4d2909] bg-[#eab949]" />
        </div>
      </div>
    </div>
  );
}

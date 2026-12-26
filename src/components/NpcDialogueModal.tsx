import React, { useEffect } from 'react';
import {
  NpcCharacterId,
  PalaceNpcDef,
  getNpcDialogueForAge,
} from '../game/palaceNpcs';
import { AgeTier } from '../game/riddles';

interface NpcDialogueModalProps {
  npc: PalaceNpcDef;
  ageTier: AgeTier;
  riddleTopic: string;
  riddleClue: string;
  scrollAlreadySolved: boolean;
  clueUnlocked: boolean;
  onUnlockClue: () => void;
  onClose: () => void;
}

function CharacterPortrait({ characterId }: { characterId: NpcCharacterId }) {
  const palette: Record<
    NpcCharacterId,
    { bg: string; robe: string; accent: string; beard?: boolean; crown?: boolean }
  > = {
    mordechai: { bg: '#172554', robe: '#1d4ed8', accent: '#f4c95d', beard: true },
    hatach: { bg: '#052e16', robe: '#15803d', accent: '#fde047' },
    hegai: { bg: '#1e1b4b', robe: '#4338ca', accent: '#38bdf8', beard: true },
    charvona: { bg: '#450a0a', robe: '#991b1b', accent: '#fbbf24', beard: true },
    esther: { bg: '#3b0764', robe: '#7e22ce', accent: '#facc15', crown: true },
  };
  const p = palette[characterId];

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-16 w-16 shrink-0 rounded-full border-2 border-[#f4c95d] shadow-md"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="32" fill={p.bg} />
      {/* Shoulders & royal robe */}
      <path d="M12 64 C14 46 22 42 32 42 C42 42 50 46 52 64 Z" fill={p.robe} />
      <path d="M24 44 L32 54 L40 44" fill="none" stroke={p.accent} strokeWidth="3" />
      {/* Face */}
      <circle cx="32" cy="28" r="11" fill="#f1c7a0" />
      <circle cx="28" cy="27" r="1.5" fill="#2b190d" />
      <circle cx="36" cy="27" r="1.5" fill="#2b190d" />
      <path d="M28.5 32 Q32 35 35.5 32" fill="none" stroke="#6b3d22" strokeWidth="1.6" strokeLinecap="round" />
      {p.beard && (
        <path
          d="M23 32 Q32 45 41 32 Q37 38 32 39 Q27 38 23 32 Z"
          fill={characterId === 'mordechai' ? '#d1d5db' : '#4a2c18'}
        />
      )}
      {p.crown ? (
        <>
          <path d="M20 24 Q20 14 32 14 Q44 14 44 24" fill="#3b2314" />
          <path
            d="M22 19 L25 11 L32 15 L39 11 L42 19 Z"
            fill={p.accent}
            stroke="#78350f"
            strokeWidth="1.2"
          />
          <circle cx="32" cy="15.5" r="1.8" fill="#e11d48" />
        </>
      ) : (
        <>
          <ellipse cx="32" cy="17" rx="12" ry="5.5" fill={p.accent} />
          <path d="M21 18 Q32 8 43 18 Z" fill={p.robe} />
        </>
      )}
    </svg>
  );
}

export function NpcDialogueModal({
  npc,
  ageTier,
  riddleTopic,
  riddleClue,
  scrollAlreadySolved,
  clueUnlocked,
  onUnlockClue,
  onClose,
}: NpcDialogueModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const storyText = getNpcDialogueForAge(npc, ageTier);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/78 p-3 sm:p-6 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="npc-dialogue-title"
      data-testid="npc-dialogue-modal"
    >
      <div className="w-full max-w-lg animate-modal-enter rounded-2xl border-2 border-[#f4c95d] bg-[#25130b] p-5 sm:p-6 text-right shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        {/* Character Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#8c6428] pb-3.5">
          <div className="flex items-center gap-3">
            <CharacterPortrait characterId={npc.characterId} />
            <div>
              <div className="text-xs font-extrabold text-[#f2cf7e]">
                {npc.role} · {npc.zoneName}
              </div>
              <h2
                id="npc-dialogue-title"
                className="font-royal text-2xl sm:text-3xl font-black text-[#fff3cc]"
              >
                {npc.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור שיחה"
            className="shrink-0 flex h-9 w-9 items-center justify-center rounded-lg border border-[#8c6428] bg-[#361d12] text-[#f4d78e] font-bold hover:bg-[#492818] cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Story Speech Bubble */}
        <div className="mt-4 rounded-xl border border-[#7a5828] bg-[#1a0d08] px-4 py-3.5 text-sm sm:text-base leading-relaxed font-semibold text-[#fdf2d6]">
          ״{storyText}״
        </div>

        {/* Scroll Location Direction Hint */}
        {!scrollAlreadySolved && (
          <div className="mt-3 rounded-lg border border-[#6e4e20] bg-[#2f1a0f] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#ffdf73]">
            🧭 {npc.scrollDirectionHint}
          </div>
        )}

        {/* Free Story Clue Section for This Room's Riddle */}
        {!scrollAlreadySolved && (
          <div className="mt-4">
            {clueUnlocked ? (
              <div
                className="rounded-xl border-2 border-[#4ade80]/70 bg-[#142b1c] px-4 py-3 text-sm font-bold text-[#dcfce7]"
                data-testid="npc-clue-revealed"
              >
                <div className="text-xs font-extrabold text-[#86efac]">
                  רמז חינם למגילה ({riddleTopic}):
                </div>
                <p className="mt-1 leading-snug">{riddleClue}</p>
              </div>
            ) : (
              <button
                type="button"
                onClick={onUnlockClue}
                data-testid="npc-clue-btn"
                className="w-full rounded-xl border-2 border-[#f4c95d] bg-[#3d2110] px-4 py-2.5 text-sm sm:text-base font-extrabold text-[#ffeb99] hover:bg-[#4f2a15] cursor-pointer"
              >
                בקש רמז חינם למגילה בחדר (ללא הורדת ניקוד)
              </button>
            )}
          </div>
        )}

        {scrollAlreadySolved && (
          <div className="mt-4 rounded-xl border border-[#4ade80]/55 bg-[#15281c] px-4 py-2.5 text-sm font-bold text-[#bbf7d0]">
            ✓ כבר פתרתם את המגילה בחדר הזה! השער קדימה פתוח עבורכם.
          </div>
        )}

        {/* Continue Journey CTA */}
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl border-2 border-[#ffdf85] bg-[#b52039] px-5 py-3 font-royal text-lg sm:text-xl font-black text-[#fff8e1] hover:bg-[#cc2743] cursor-pointer"
        >
          המשך במסע
        </button>
      </div>
    </div>
  );
}

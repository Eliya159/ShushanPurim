import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  GROGGER_BONUS_POINTS,
  GROGGER_MAX_PROGRESS,
  GroggerState,
  applyGroggerSpin,
  createInitialGroggerState,
  getGroggerStageLabel,
  tickGroggerState,
} from '../game/grogger';
import { palaceAudio } from '../game/audio';

interface GroggerMiniGameModalProps {
  onComplete: (bonusPoints: number) => void;
}

export function GroggerMiniGameModal({ onComplete }: GroggerMiniGameModalProps) {
  const [grogger, setGrogger] = useState<GroggerState>(() => createInitialGroggerState());
  const [bladeAngleDeg, setBladeAngleDeg] = useState(0);
  const [pulseTick, setPulseTick] = useState(0);

  const stateRef = useRef<GroggerState>(grogger);
  stateRef.current = grogger;
  const angleRef = useRef(0);
  const completedEmittedRef = useRef(false);
  const autoProceedTimerRef = useRef<number | null>(null);

  const finishMiniGame = useCallback(() => {
    if (completedEmittedRef.current) return;
    completedEmittedRef.current = true;
    if (autoProceedTimerRef.current !== null) {
      window.clearTimeout(autoProceedTimerRef.current);
      autoProceedTimerRef.current = null;
    }
    onComplete(GROGGER_BONUS_POINTS);
  }, [onComplete]);

  const handleSpinImpulse = useCallback(() => {
    const prev = stateRef.current;
    if (prev.completed) return;

    const next = applyGroggerSpin(prev);
    stateRef.current = next;
    setGrogger(next);
    setPulseTick((n) => n + 1);

    if (next.completed) {
      palaceAudio.playGroggerComplete();
      autoProceedTimerRef.current = window.setTimeout(() => {
        finishMiniGame();
      }, 1250);
    } else {
      palaceAudio.playGroggerClick(next.progress / GROGGER_MAX_PROGRESS);
    }
  }, [finishMiniGame]);

  // Smooth inertial blade rotation + gentle progress tick
  useEffect(() => {
    let rafId = 0;
    let lastMs = performance.now();

    const step = (nowMs: number) => {
      const dt = Math.min(0.08, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const cur = stateRef.current;
      const next = tickGroggerState(cur, dt);
      if (
        Math.abs(next.progress - cur.progress) > 0.05 ||
        Math.abs(next.angularVelocity - cur.angularVelocity) > 0.05
      ) {
        stateRef.current = next;
        setGrogger(next);
      }

      if (next.angularVelocity > 0.02) {
        angleRef.current = (angleRef.current + (next.angularVelocity * 180) / Math.PI * dt) % 360;
        setBladeAngleDeg(angleRef.current);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      if (autoProceedTimerRef.current !== null) {
        window.clearTimeout(autoProceedTimerRef.current);
      }
    };
  }, []);

  // Spacebar / Enter support for fast joyful keyboard rattling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (stateRef.current.completed) {
          finishMiniGame();
        } else {
          handleSpinImpulse();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishMiniGame, handleSpinImpulse]);

  const pct = Math.min(100, Math.round(grogger.progress));
  const stageText = getGroggerStageLabel(grogger.progress);
  const sealShakeX =
    grogger.completed ? 0 : pulseTick % 2 === 0 ? -2 : 2;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#120905]/84 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="grogger-modal-title"
      data-testid="grogger-modal"
    >
      <div className="w-full max-w-md animate-modal-enter rounded-2xl border-2 border-[#f4c95d] bg-[#26140c] p-5 sm:p-6 text-center shadow-[0_26px_64px_rgba(0,0,0,0.88)]">
        <div className="text-xs font-extrabold tracking-wide text-[#f4c95d]">
          שער חדר הכס — משימת פורים אחרונה!
        </div>
        <h2
          id="grogger-modal-title"
          className="mt-1 font-royal text-2xl sm:text-3xl font-black text-[#ffeb99]"
        >
          רעשן פורים — שוברים את חותם המן!
        </h2>
        <p className="mt-1.5 text-sm font-semibold text-[#ecd5aa]">
          {stageText}
        </p>

        {/* Interactive Wooden & Gold Purim Ra'ashan (Grogger) */}
        <div className="relative my-5 flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={handleSpinImpulse}
            disabled={grogger.completed}
            data-testid="grogger-spin-btn"
            aria-label="סובבו את הרעשן"
            className="group relative flex h-48 w-48 items-center justify-center rounded-full border-2 border-[#c8963e] bg-[#1a0e08] shadow-[0_0_32px_rgba(244,201,93,0.22)] transition-transform active:scale-95 hover:border-[#ffdf85] cursor-pointer disabled:cursor-default focus:outline-none focus:ring-4 focus:ring-[#f4c95d]/50"
          >
            {/* Subtle festive pulse ring */}
            <div
              className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-[#d4a246]/45"
              style={{
                transform: `rotate(${-bladeAngleDeg * 0.35}deg)`,
              }}
            />

            <svg
              viewBox="0 0 180 180"
              className="h-40 w-40 overflow-visible"
              aria-hidden="true"
            >
              {/* Fixed wooden handle pointing downward */}
              <rect
                x="82"
                y="92"
                width="16"
                height="66"
                rx="7"
                fill="#7c4a1d"
                stroke="#d4a246"
                strokeWidth="2.5"
              />
              <rect x="85" y="102" width="4" height="44" rx="2" fill="#a8682c" opacity="0.65" />
              <circle cx="90" cy="154" r="9" fill="#e6b843" stroke="#5c361a" strokeWidth="2" />

              {/* Rotating Ra'ashan paddle box & ratchet gear */}
              <g transform={`rotate(${bladeAngleDeg} 90 86)`}>
                {/* Golden ratchet gear wheel */}
                <circle
                  cx="90"
                  cy="86"
                  r="19"
                  fill="#e6b843"
                  stroke="#7c4a1d"
                  strokeWidth="2.5"
                />
                {/* Wooden clacker wing extending from gear */}
                <rect
                  x="86"
                  y="24"
                  width="46"
                  height="68"
                  rx="8"
                  fill="#99162d"
                  stroke="#f4c95d"
                  strokeWidth="3"
                />
                {/* Decorative Purim crown stripe on paddle */}
                <rect x="94" y="34" width="30" height="48" rx="4" fill="#b52039" />
                <polygon
                  points="109,43 114,55 123,50 119,66 99,66 95,50 104,55"
                  fill="#ffdf73"
                />
                {/* Wooden tongue clapper strip */}
                <rect
                  x="82"
                  y="32"
                  width="8"
                  height="52"
                  rx="3"
                  fill="#d99b43"
                  stroke="#5c361a"
                  strokeWidth="1.5"
                />
                {/* Center brass pivot pin */}
                <circle
                  cx="90"
                  cy="86"
                  r="8"
                  fill="#ffeb99"
                  stroke="#5c361a"
                  strokeWidth="2"
                />
              </g>
            </svg>
          </button>

          {!grogger.completed && (
            <span className="mt-2.5 text-xs font-bold text-[#d8bc8b]">
              לחצו שוב ושוב על הרעשן (או הקישו על מקש הרווח Space)
            </span>
          )}
        </div>

        {/* Haman Seal Progress Bar */}
        <div
          className="rounded-xl border border-[#8c6428] bg-[#1a0e08] p-3"
          style={{
            transform: `translateX(${grogger.spins > 0 ? sealShakeX : 0}px)`,
            transition: 'transform 60ms ease-out',
          }}
        >
          <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
            <span className="text-[#f4d78e]">
              {grogger.completed ? 'החותם נשבר!' : 'עוצמת הרעשן'}
            </span>
            <span
              className="tabular-nums text-sm font-black text-[#ffdf73]"
              data-testid="grogger-progress-value"
            >
              {pct}%
            </span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-lg border border-[#6e4d23] bg-[#2b170e]">
            <div
              className={`h-full transition-all duration-100 ${
                grogger.completed
                  ? 'bg-[#22c55e]'
                  : 'bg-gradient-to-l from-[#fde047] via-[#f59e0b] to-[#b52039]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {grogger.completed && (
          <div className="mt-4 space-y-2.5">
            <div className="rounded-xl border border-[#86efac]/70 bg-[#143321] px-3 py-2 text-sm font-black text-[#bbf7d0]">
              כל הכבוד! +{GROGGER_BONUS_POINTS} נק׳ בונוס רעשן פורים!
            </div>
            <button
              type="button"
              onClick={finishMiniGame}
              data-testid="grogger-enter-throne-btn"
              className="w-full rounded-xl border-2 border-[#ffdf85] bg-[#b52039] px-6 py-3 font-royal text-xl font-black text-[#fff8e1] hover:bg-[#cc2743] cursor-pointer"
            >
              היכנסו אל המלך אחשוורוש!
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

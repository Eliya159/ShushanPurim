import React from 'react';
import { TouchControlsState } from '../game/PalaceScene';

interface TouchControlsProps {
  onControlChange: (key: keyof TouchControlsState, pressed: boolean) => void;
}

interface PadButtonProps {
  label: string;
  controlKey: keyof TouchControlsState;
  onControlChange: (key: keyof TouchControlsState, pressed: boolean) => void;
  children: React.ReactNode;
}

function PadButton({ label, controlKey, onControlChange, children }: PadButtonProps) {
  const press = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    onControlChange(controlKey, true);
  };
  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onControlChange(controlKey, false);
  };

  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      className="flex h-12 w-12 sm:h-13 sm:w-13 items-center justify-center rounded-xl border-2 border-[#d4a246] bg-[#2a1710]/90 text-[#fde6a4] shadow-[0_4px_12px_rgba(0,0,0,0.6)] active:scale-95 active:bg-[#7d162a] transition-transform cursor-pointer"
    >
      {children}
    </button>
  );
}

/**
 * Ergonomic on-screen directional, turn, and jump controls for touch/tablet and mouse accessibility.
 * Uses dir="ltr" internally so physical Left/Right arrows always match screen left/right!
 */
export function TouchControls({ onControlChange }: TouchControlsProps) {
  const pressJump = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    onControlChange('jump', true);
  };
  const releaseJump = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onControlChange('jump', false);
  };

  return (
    <div
      dir="ltr"
      className="pointer-events-auto flex items-end gap-2"
      aria-label="כפתורי תנועה, סיבוב וקפיצה"
    >
      <div className="grid grid-cols-3 grid-rows-2 gap-1.5">
        <div />
        <PadButton label="התקדם קדימה" controlKey="forward" onControlChange={onControlChange}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <path d="M12 5l7 9H5l7-9z" fill="currentColor" />
          </svg>
        </PadButton>
        <div />

        <PadButton label="הסתובב שמאלה" controlKey="turnLeft" onControlChange={onControlChange}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <path d="M6 12l9-7v14l-9-7z" fill="currentColor" />
          </svg>
        </PadButton>

        <PadButton label="חזור אחורה" controlKey="backward" onControlChange={onControlChange}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <path d="M12 19l-7-9h14l-7 9z" fill="currentColor" />
          </svg>
        </PadButton>

        <PadButton label="הסתובב ימינה" controlKey="turnRight" onControlChange={onControlChange}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
            <path d="M18 12l-9 7V5l9 7z" fill="currentColor" />
          </svg>
        </PadButton>
      </div>

      {/* Dedicated Jump Button for climbing crates & balconies */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="קפוץ"
        data-testid="jump-btn"
        onPointerDown={pressJump}
        onPointerUp={releaseJump}
        onPointerCancel={releaseJump}
        onPointerLeave={releaseJump}
        className="flex h-14 w-14 sm:h-15 sm:w-15 flex-col items-center justify-center rounded-2xl border-2 border-[#ffdf85] bg-[#6e247a]/92 text-[#fff6da] shadow-[0_4px_14px_rgba(0,0,0,0.65)] active:scale-95 active:bg-[#8f182e] transition-transform cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M12 4l6 6h-4v8h-4v-8H6l6-6z"
            fill="currentColor"
          />
        </svg>
        <span className="text-[11px] font-black leading-none mt-0.5">קפוץ</span>
      </button>
    </div>
  );
}

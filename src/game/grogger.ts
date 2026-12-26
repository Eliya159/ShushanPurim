/**
 * Pure, deterministic state logic for the Purim Ra'ashan (Grogger) mini-game
 * that shatters Haman's seal to open Gate #5 into King Achashverosh's Throne Room.
 */

export const GROGGER_BONUS_POINTS = 75;
export const GROGGER_MAX_PROGRESS = 100;
export const GROGGER_SPIN_GAIN = 9.5;
export const GROGGER_DECAY_PER_SEC = 5.0;
export const GROGGER_MAX_ANGULAR_VEL = 28; // rad/s

export interface GroggerState {
  progress: number; // 0..100
  spins: number;
  angularVelocity: number; // rad/s
  completed: boolean;
}

export function createInitialGroggerState(): GroggerState {
  return {
    progress: 0,
    spins: 0,
    angularVelocity: 0,
    completed: false,
  };
}

/**
 * Registers one user spin impulse (click, tap, drag step, or Spacebar press).
 */
export function applyGroggerSpin(state: GroggerState): GroggerState {
  if (state.completed) return state;

  const nextProgress = Math.min(
    GROGGER_MAX_PROGRESS,
    state.progress + GROGGER_SPIN_GAIN
  );
  const completed = nextProgress >= GROGGER_MAX_PROGRESS;
  const nextVel = Math.min(
    GROGGER_MAX_ANGULAR_VEL,
    state.angularVelocity + 9.5
  );

  return {
    progress: nextProgress,
    spins: state.spins + 1,
    angularVelocity: nextVel,
    completed,
  };
}

/**
 * Advances angular damping and gentle progress decay between spins.
 */
export function tickGroggerState(state: GroggerState, dtSec: number): GroggerState {
  const dt = Math.max(0, Math.min(dtSec, 0.2));
  const velDamp = Math.exp(-3.4 * dt);
  const nextVel = state.angularVelocity * velDamp;

  if (state.completed) {
    return {
      ...state,
      angularVelocity: nextVel < 0.05 ? 0 : nextVel,
    };
  }

  // Gentle decay so the bar feels energetic without frustrating younger kids
  const nextProgress = Math.max(0, state.progress - GROGGER_DECAY_PER_SEC * dt);

  return {
    ...state,
    progress: nextProgress,
    angularVelocity: nextVel < 0.05 ? 0 : nextVel,
  };
}

/**
 * Friendly Hebrew status text reflecting how close the player is to breaking Haman's seal.
 */
export function getGroggerStageLabel(progress: number): string {
  if (progress >= GROGGER_MAX_PROGRESS) {
    return 'חותם המן נשבר! שער הכס נפתח לפניכם!';
  }
  if (progress >= 70) {
    return 'כמעט שם! החותם נסדק — המשיכו להרעיש!';
  }
  if (progress >= 35) {
    return 'איזה רעש פורים שמח! עוד כמה סיבובים!';
  }
  return 'הקישו מהר על הרעשן או על מקש הרווח!';
}

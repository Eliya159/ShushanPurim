import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import {
  GATES,
  GRID_COLS,
  GRID_ROWS,
  HIDDEN_ORNAMENTS,
  PALACE_GRID_ROWS,
  PLAYER_SPAWN,
  SCROLLS,
  SECRET_ROOM,
  THRONE_POS,
  TILE_SIZE,
  ZONE_NAMES,
  getZoneIndexForZ,
} from '../game/palaceMap';
import { PALACE_NPCS, getZoneTheme } from '../game/palaceNpcs';
import { PlayerHudTelemetry } from '../game/PalaceScene';

export interface MiniMapHandle {
  draw: (
    telemetry: PlayerHudTelemetry,
    solvedScrolls: readonly boolean[],
    collectedOrnaments: readonly boolean[]
  ) => void;
}

interface MiniMapProps {
  solvedScrolls: readonly boolean[];
  collectedOrnaments: readonly boolean[];
  currentZoneIdx: number;
}

const CELL_PX = 6;
const VIEW_ROWS = 28; // Player-centered rolling radar window (shows ~4.5 rooms at once!)
const MAP_W = GRID_COLS * CELL_PX; // 102px
const MAP_H = VIEW_ROWS * CELL_PX; // 168px

function isSecretAlcoveCell(c: number, r: number): boolean {
  return c >= 1 && c <= 3 && r >= 38 && r <= 40;
}

export const MiniMap = forwardRef<MiniMapHandle, MiniMapProps>(function MiniMap(
  { solvedScrolls, collectedOrnaments, currentZoneIdx },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastTelemetryRef = useRef<PlayerHudTelemetry>({
    x: PLAYER_SPAWN.x,
    z: PLAYER_SPAWN.z,
    yaw: PLAYER_SPAWN.yaw,
    zoneIndex: 0,
    nearbyScrollId: null,
    nearbyNpcId: null,
    nearLockedGateId: null,
    secretDoorOpen: false,
    secretTreasureCollected: false,
  });

  const renderMap = (
    telemetry: PlayerHudTelemetry,
    solved: readonly boolean[],
    ornaments: readonly boolean[]
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Player-centered rolling viewport biased slightly North so upcoming rooms stay visible
    const playerRow = telemetry.z / TILE_SIZE;
    const maxStartRow = Math.max(0, GRID_ROWS - VIEW_ROWS);
    const startRow = Math.max(
      0,
      Math.min(maxStartRow, playerRow - VIEW_ROWS * 0.56)
    );
    const offsetY = startRow * CELL_PX;

    // Background parchment/stone slab
    ctx.fillStyle = '#20140e';
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    ctx.save();
    ctx.translate(0, -offsetY);

    const firstVisibleRow = Math.max(0, Math.floor(startRow));
    const lastVisibleRow = Math.min(GRID_ROWS - 1, Math.ceil(startRow + VIEW_ROWS));

    // Draw maze floor (tinted per room theme), crimson carpet, and walls
    for (let r = firstVisibleRow; r <= lastVisibleRow; r++) {
      const zoneIdx = getZoneIndexForZ((r + 0.5) * TILE_SIZE);
      const roomFloorHex = getZoneTheme(zoneIdx).minimapFloorHex;
      for (let c = 0; c < GRID_COLS; c++) {
        const ch = PALACE_GRID_ROWS[r][c];
        if (!telemetry.secretDoorOpen && (ch === 'S' || isSecretAlcoveCell(c, r))) {
          // Conceal the Secret Room as solid stone until the golden wall button is pressed!
          ctx.fillStyle = '#5a4332';
        } else if (telemetry.secretDoorOpen && isSecretAlcoveCell(c, r)) {
          ctx.fillStyle = '#f5d07a';
        } else if (ch === '#') {
          ctx.fillStyle = '#5a4332';
        } else if (ch === 'C') {
          ctx.fillStyle = '#8b1e32';
        } else {
          ctx.fillStyle = roomFloorHex;
        }
        ctx.fillRect(c * CELL_PX, r * CELL_PX, CELL_PX, CELL_PX);
      }
    }

    // Draw Golden Gates (Amber if locked, Emerald if unlocked)
    for (const gate of GATES) {
      if (gate.row < firstVisibleRow - 1 || gate.row > lastVisibleRow + 1) continue;
      const unlocked = Boolean(solved[gate.id]);
      ctx.fillStyle = unlocked ? '#22c55e' : '#f59e0b';
      ctx.fillRect(
        gate.cols[0] * CELL_PX,
        gate.row * CELL_PX + 1,
        CELL_PX * 2,
        CELL_PX - 2
      );
      if (!unlocked) {
        ctx.strokeStyle = '#3b1d07';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          gate.cols[0] * CELL_PX + 0.5,
          gate.row * CELL_PX + 1,
          CELL_PX * 2 - 1,
          CELL_PX - 2
        );
      }
    }

    // Draw Throne crown marker when North Throne Room is in view
    const tx = (THRONE_POS.x / TILE_SIZE) * CELL_PX;
    const ty = (THRONE_POS.z / TILE_SIZE) * CELL_PX;
    if (ty >= offsetY - 10 && ty <= offsetY + MAP_H + 10) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(tx, ty, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c1428';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Draw revealed Secret Room bonus treasure marker
    if (telemetry.secretDoorOpen && !telemetry.secretTreasureCollected) {
      const sx = (SECRET_ROOM.treasureWorldX / TILE_SIZE) * CELL_PX;
      const sy = (SECRET_ROOM.treasureWorldZ / TILE_SIZE) * CELL_PX;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#8f1d31';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Draw uncollected scrolls (highlight the next active zone's scroll brightly!)
    const nextScrollIdx = solved.findIndex((s) => !s);
    for (const s of SCROLLS) {
      if (solved[s.id]) continue;
      const sx = (s.worldX / TILE_SIZE) * CELL_PX;
      const sy = (s.worldZ / TILE_SIZE) * CELL_PX;
      if (sy < offsetY - 10 || sy > offsetY + MAP_H + 10) continue;
      const isNext = s.id === nextScrollIdx;

      if (isNext) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 5.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isNext ? '#facc15' : '#d97706';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 3.6);
      ctx.lineTo(sx + 3.6, sy);
      ctx.lineTo(sx, sy + 3.6);
      ctx.lineTo(sx - 3.6, sy);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle glint for uncollected hidden ornament in the player's current zone
    for (const orn of HIDDEN_ORNAMENTS) {
      if (ornaments[orn.id] || orn.id !== telemetry.zoneIndex) continue;
      const ox = (orn.worldX / TILE_SIZE) * CELL_PX;
      const oy = (orn.worldZ / TILE_SIZE) * CELL_PX;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Friendly emerald marker for each Purim character NPC in view
    for (const npc of PALACE_NPCS) {
      const nx = (npc.worldX / TILE_SIZE) * CELL_PX;
      const ny = (npc.worldZ / TILE_SIZE) * CELL_PX;
      if (ny < offsetY - 8 || ny > offsetY + MAP_H + 8) continue;
      ctx.fillStyle = '#34d399';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Draw Player FOV cone + directional arrow
    const px = (telemetry.x / TILE_SIZE) * CELL_PX;
    const py = (telemetry.z / TILE_SIZE) * CELL_PX;
    const dirX = -Math.sin(telemetry.yaw);
    const dirY = -Math.cos(telemetry.yaw);
    const angle = Math.atan2(dirY, dirX);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 16, angle - 0.5, angle + 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0c192c';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(-3.8, -3.6);
    ctx.lineTo(-2.0, 0);
    ctx.lineTo(-3.8, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  useImperativeHandle(ref, () => ({
    draw: (telemetry, solved, ornaments) => {
      lastTelemetryRef.current = telemetry;
      renderMap(telemetry, solved, ornaments);
    },
  }));

  useEffect(() => {
    renderMap(lastTelemetryRef.current, solvedScrolls, collectedOrnaments);
  }, [solvedScrolls, collectedOrnaments]);

  return (
    <div
      className="pointer-events-none rounded-lg border-2 border-[#c8963e] bg-[#1e120c]/92 p-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.65)]"
      aria-label="מפת הארמון"
      data-testid="palace-minimap"
    >
      <div className="mb-1 flex items-center justify-between gap-1 px-0.5 text-[10px] font-bold whitespace-nowrap text-[#f2cf7e]">
        <span>מפת שושן</span>
        <span className="tabular-nums text-[#fde047]" data-testid="minimap-room-counter">
          חדר {currentZoneIdx + 1}/{ZONE_NAMES.length}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={MAP_W}
        height={MAP_H}
        className="block w-[82px] h-[136px] sm:w-[102px] sm:h-[168px] rounded border border-[#6e4c1e]"
      />
      <div className="mt-1 flex items-center justify-between gap-1 px-0.5 text-[9px] whitespace-nowrap text-[#e8d6b3]">
        <span className="inline-flex items-center gap-0.5">
          <span className="inline-block w-2 h-2 rounded-full bg-[#facc15]" />
          מגילה
        </span>
        <span className="inline-flex items-center gap-0.5">
          <span className="inline-block w-2 h-2 rounded-xs bg-[#f59e0b]" />
          שער
        </span>
      </div>
    </div>
  );
});

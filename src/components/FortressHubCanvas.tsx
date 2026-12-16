import { useEffect, useRef } from 'react';
import { drawAllyDefenderBody, drawHeroBody } from '../canvas/bodyRenderer';
import {
  getAccessoryById,
  getBuildingDef,
  getCharacterById,
  getDlcItemById,
  getEnchantmentById,
  getWeaponById,
} from '../data/gameCatalog';
import type { BaseSlot, PlayerProgress, PublicBaseSnapshot } from '../types/game';

interface FortressHubCanvasProps {
  progress: PlayerProgress;
  visitingBase?: PublicBaseSnapshot | null;
  selectedSlotId: string | null;
  movingSlotId: string | null;
  onSelectSlot: (slot: BaseSlot) => void;
  onSelectGridCell: (gridX: number, gridY: number) => void;
  onTapHero: () => void;
}

const VW = 960;
const VH = 540;

// Maps courtyard grid (0..3, 0..2) onto crisp isometric sunlit meadow coordinates
export function gridToIso(gx: number, gy: number) {
  const originX = 335;
  const originY = 235;
  const tileW = 86;
  const tileH = 44;
  return {
    x: originX + (gx - gy) * tileW + 135,
    y: originY + (gx + gy) * tileH - 18,
  };
}

export function FortressHubCanvas({
  progress,
  visitingBase = null,
  selectedSlotId,
  movingSlotId,
  onSelectSlot,
  onSelectGridCell,
  onTapHero,
}: FortressHubCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ progress, visitingBase, selectedSlotId, movingSlotId });
  propsRef.current = { progress, visitingBase, selectedSlotId, movingSlotId };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const villagers = [
      { x: 380, y: 290, vx: 18, vy: 8, phase: 0 },
      { x: 520, y: 300, vx: -16, vy: 6, phase: 1.5 },
      { x: 450, y: 255, vx: 12, vy: -10, phase: 3.1 },
      { x: 590, y: 270, vx: -14, vy: -8, phase: 4.2 },
    ];

    const allyGuards = [
      { x: 350, y: 220, vx: 22, vy: 10, phase: 0.4 },
      { x: 540, y: 235, vx: -20, vy: 12, phase: 2.1 },
      { x: 470, y: 330, vx: 18, vy: -9, phase: 3.8 },
    ];

    let rafId = 0;
    let last = performance.now();

    const drawTree = (x: number, y: number, scale = 1, pine = false) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6B4226';
      ctx.strokeStyle = '#1B2817';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-5, -4, 10, 16);
      ctx.strokeRect(-5, -4, 10, 16);
      if (pine) {
        ctx.fillStyle = '#4B7F32';
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.lineTo(-22, -6);
        ctx.lineTo(22, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#6FA23A';
        ctx.beginPath();
        ctx.arc(0, -22, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#8BC34A';
        ctx.beginPath();
        ctx.arc(-5, -26, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawBuilding = (slot: BaseSlot, t: number, bannerColor: string, isSelected: boolean) => {
      const { x, y } = gridToIso(slot.gridX, slot.gridY);
      const def = getBuildingDef(slot.type);

      ctx.save();
      ctx.translate(x, y);

      // Isometric pad
      ctx.fillStyle = isSelected ? 'rgba(250, 204, 21, 0.35)' : 'rgba(180, 138, 90, 0.55)';
      ctx.strokeStyle = isSelected ? '#FACC15' : '#4E3622';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(54, 0);
      ctx.lineTo(0, 26);
      ctx.lineTo(-54, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#1E140E';
      ctx.lineWidth = 2.4;

      if (slot.type === 'keep') {
        ctx.fillStyle = '#925B32';
        ctx.beginPath();
        ctx.roundRect(-28, -38, 56, 40, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D9B45A';
        ctx.beginPath();
        ctx.moveTo(0, -64);
        ctx.lineTo(-34, -36);
        ctx.lineTo(34, -36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = bannerColor;
        ctx.fillRect(-18, -30, 10, 22);
        ctx.strokeRect(-18, -30, 10, 22);
        ctx.fillRect(8, -30, 10, 22);
        ctx.strokeRect(8, -30, 10, 22);
      } else if (slot.type === 'stone_mortar') {
        ctx.fillStyle = '#8C96A4';
        ctx.beginPath();
        ctx.roundRect(-22, -46, 44, 48, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#CBD5E1';
        for (let bx = -22; bx <= 12; bx += 17) {
          ctx.fillRect(bx, -54, 10, 10);
          ctx.strokeRect(bx, -54, 10, 10);
        }
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(0, -48, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (slot.type === 'windmill') {
        ctx.fillStyle = '#A67244';
        ctx.beginPath();
        ctx.moveTo(-16, 4);
        ctx.lineTo(-10, -40);
        ctx.lineTo(10, -40);
        ctx.lineTo(16, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.save();
        ctx.translate(0, -34);
        ctx.rotate(t * 1.4);
        ctx.fillStyle = '#F3DFB1';
        for (let k = 0; k < 4; k += 1) {
          ctx.rotate(Math.PI / 2);
          ctx.fillRect(-3, 0, 6, 26);
          ctx.strokeRect(-3, 0, 6, 26);
        }
        ctx.restore();
      } else if (slot.type === 'arcane_spire') {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(-14, 4);
        ctx.lineTo(-8, -42);
        ctx.lineTo(8, -42);
        ctx.lineTo(14, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const pulse = 9 + Math.sin(t * 5) * 2;
        ctx.fillStyle = '#A855F7';
        ctx.beginPath();
        ctx.arc(0, -50, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (slot.type === 'ruby_vault') {
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.roundRect(-22, -26, 44, 28, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.moveTo(0, -52);
        ctx.lineTo(16, -34);
        ctx.lineTo(0, -18);
        ctx.lineTo(-16, -34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#7C4A26';
        ctx.beginPath();
        ctx.roundRect(-20, -24, 40, 26, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.roundRect(-14, -36, 28, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(8, -32, 16, 6);
        ctx.strokeRect(8, -32, 16, 6);
      }

      ctx.fillStyle = 'rgba(20, 15, 11, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-34, 14, 68, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#FBF7EC';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Lv.${slot.level}`, 0, 26);

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const { progress: p, visitingBase: visit, selectedSlotId: selId, movingSlotId: movId } =
        propsRef.current;

      const activeBaseSlots = visit ? visit.baseSlots : p.baseSlots;
      const activeChar = visit ? visit.equippedCharacter : p.equippedCharacter;
      const activeWeapon = visit ? visit.equippedWeapon : p.equippedWeapon;
      const activeEnchant = visit ? visit.equippedEnchantment : p.equippedEnchantment;
      const activeAcc = visit ? visit.equippedAccessory : p.equippedAccessory;
      const activeDlc = visit ? visit.equippedDlcItem : p.equippedDlcItem;
      const allyAidActive = (visit ? visit.allyAidActiveUntil : p.allyAidActiveUntil) > Date.now();

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.max(1, Math.round(rect.width * dpr));
      const th = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }

      ctx.save();
      ctx.scale(tw / VW, th / VH);

      const grass = ctx.createLinearGradient(0, 0, VW, VH);
      grass.addColorStop(0, '#8BB554');
      grass.addColorStop(0.55, '#7BA348');
      grass.addColorStop(1, '#688F3C');
      ctx.fillStyle = grass;
      ctx.fillRect(0, 0, VW, VH);

      ctx.fillStyle = '#B89162';
      ctx.beginPath();
      ctx.moveTo(0, 410);
      ctx.lineTo(250, 340);
      ctx.lineTo(750, 220);
      ctx.lineTo(VW, 140);
      ctx.lineTo(VW, 200);
      ctx.lineTo(290, 410);
      ctx.lineTo(0, 480);
      ctx.closePath();
      ctx.fill();

      drawTree(75, 115, 1.0, true);
      drawTree(135, 96, 0.9, false);
      drawTree(845, 95, 1.05, true);
      drawTree(905, 130, 0.95, false);
      drawTree(855, 420, 1.1, false);
      drawTree(910, 455, 0.9, true);
      drawTree(80, 455, 1.0, false);

      const dlc = getDlcItemById(activeDlc);
      const pts = [
        { x: 470, y: 98 },
        { x: 775, y: 245 },
        { x: 470, y: 425 },
        { x: 175, y: 270 },
      ];

      for (let seg = 0; seg < 2; seg += 1) {
        const a = pts[seg];
        const b = pts[(seg + 1) % 4];
        ctx.strokeStyle = '#6D3F1E';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.strokeStyle = '#1E140E';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (movId && !visit) {
        for (let gx = 0; gx <= 3; gx += 1) {
          for (let gy = 0; gy <= 2; gy += 1) {
            const pos = gridToIso(gx, gy);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y - 24);
            ctx.lineTo(pos.x + 50, pos.y);
            ctx.lineTo(pos.x, pos.y + 24);
            ctx.lineTo(pos.x - 50, pos.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      const sortedSlots = [...activeBaseSlots].sort(
        (a, b) => a.gridX + a.gridY - (b.gridX + b.gridY),
      );
      for (const slot of sortedSlots) {
        drawBuilding(
          slot,
          t,
          dlc.bannerColor,
          !visit && (slot.id === selId || slot.id === movId),
        );
      }

      for (const v of villagers) {
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        if (v.x < 330 || v.x > 610) v.vx *= -1;
        if (v.y < 200 || v.y > 335) v.vy *= -1;
        const bob = Math.abs(Math.sin(t * 7 + v.phase)) * 3;
        ctx.fillStyle = '#2DD4BF';
        ctx.strokeStyle = '#1E140E';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(v.x, v.y - bob, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Ally Garrison Defenders patrolling the courtyard when Ally Defense Aid is active!
      if (allyAidActive) {
        for (const guard of allyGuards) {
          guard.x += guard.vx * dt;
          guard.y += guard.vy * dt;
          if (guard.x < 290 || guard.x > 640) guard.vx *= -1;
          if (guard.y < 185 || guard.y > 355) guard.vy *= -1;
          drawAllyDefenderBody(ctx, guard.x, guard.y, t, guard.phase);
        }
      }

      for (let seg = 2; seg < 4; seg += 1) {
        const a = pts[seg];
        const b = pts[(seg + 1) % 4];
        ctx.strokeStyle = '#8B542B';
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        ctx.fillStyle = dlc.bannerColor;
        ctx.strokeStyle = '#1E140E';
        ctx.lineWidth = 2;
        ctx.fillRect(mx - 8, my - 4, 16, 18);
        ctx.strokeRect(mx - 8, my - 4, 16, 18);
      }

      for (const corner of pts) {
        ctx.fillStyle = '#7C4A26';
        ctx.strokeStyle = '#1E140E';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(corner.x - 16, corner.y - 26, 32, 34, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D9B45A';
        ctx.beginPath();
        ctx.moveTo(corner.x, corner.y - 42);
        ctx.lineTo(corner.x - 20, corner.y - 24);
        ctx.lineTo(corner.x + 20, corner.y - 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Hero & Chopping Stump at Left Gate
      const charDef = getCharacterById(activeChar);
      const weaponDef = getWeaponById(activeWeapon);
      const enchantDef = getEnchantmentById(activeEnchant);
      const accessoryDef = getAccessoryById(activeAcc);
      const hx = 148;
      const hy = 352;
      const swing = Math.sin(t * 3.5) * 0.25;

      ctx.save();
      ctx.fillStyle = '#784A2A';
      ctx.strokeStyle = '#1E140E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(hx + 22, hy + 6, 34, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawHeroBody(ctx, hx, hy, {
        charDef,
        weaponDef,
        enchantDef,
        accessoryDef,
        dlcDef: dlc,
        swingAngle: swing,
        scale: 1,
        elapsed: t,
      });

      ctx.save();
      ctx.translate(hx, hy);
      ctx.fillStyle = 'rgba(20, 15, 11, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-48, 34, 106, 20, 7);
      ctx.fill();
      ctx.fillStyle = visit ? '#38BDF8' : '#FBBF24';
      ctx.font = '700 10.5px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(visit ? visit.displayName.slice(0, 14) : 'Tap Hero: Forge', 5, 48);
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (visitingBase) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * VW;
    const vy = ((e.clientY - rect.top) / rect.height) * VH;

    // Check Hero tap
    if (Math.hypot(vx - 155, vy - 355) < 55) {
      onTapHero();
      return;
    }

    // If moving a building, find nearest grid cell (0..3, 0..2)
    if (movingSlotId) {
      let bestGx = 0;
      let bestGy = 0;
      let bestD = 9999;
      for (let gx = 0; gx <= 3; gx += 1) {
        for (let gy = 0; gy <= 2; gy += 1) {
          const p = gridToIso(gx, gy);
          const d = Math.hypot(vx - p.x, vy - p.y);
          if (d < bestD) {
            bestD = d;
            bestGx = gx;
            bestGy = gy;
          }
        }
      }
      if (bestD < 70) {
        onSelectGridCell(bestGx, bestGy);
      }
      return;
    }

    // Check building slot tap
    let bestSlot: BaseSlot | null = null;
    let bestDist = 58;
    for (const slot of progress.baseSlots) {
      const pos = gridToIso(slot.gridX, slot.gridY);
      const d = Math.hypot(vx - pos.x, vy - (pos.y - 12));
      if (d < bestDist) {
        bestDist = d;
        bestSlot = slot;
      }
    }
    if (bestSlot) {
      onSelectSlot(bestSlot);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      className="w-full h-full block touch-game-control cursor-pointer"
    />
  );
}

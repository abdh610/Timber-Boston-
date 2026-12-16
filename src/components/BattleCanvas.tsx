import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { drawAllyDefenderBody, drawEnemyBody, drawHeroBody } from '../canvas/bodyRenderer';
import {
  BUILD_WOOD_COST,
  LAUNCH_WOOD_COST,
  computeBaseStats,
  getAccessoryById,
  getAxeStats,
  getBuildSpeedStats,
  getCharacterById,
  getCutSpeedStats,
  getDlcItemById,
  getEnchantmentById,
  getWeaponById,
} from '../data/gameCatalog';
import type {
  BattleHudSnapshot,
  EnemyType,
  LogType,
  PlayerProgress,
  StageConfig,
} from '../types/game';

const VW = 900;
const VH = 500;
const WALL_X = 275;
const HERO_X = 112;
const HERO_Y = 305;
const CHUTE_Y = 345;

interface SimLog {
  id: number;
  type: LogType;
  y: number;
  hp: number;
  maxHp: number;
  woodYield: number;
  radius: number;
  flash: number;
}

interface SimEnemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  attackRangeX: number;
  attackTimer: number;
  attackCooldown: number;
  windup: number;
  flash: number;
  burnTimer: number;
  chillTimer: number;
  armor: number;
  isBoss: boolean;
  isFlying: boolean;
  breathTimer: number;
}

interface SimEnemyProj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  kind: 'arrow' | 'bomb' | 'fang' | 'firebreath' | 'frostbreath';
  radius: number;
}

interface SimTurretBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  kind: 'bolt' | 'mortar' | 'lightning' | 'flak';
}

interface SimCatapultLog {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  damage: number;
  splashRadius: number;
  spin: number;
}

interface SimParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface SimFloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface BattleCanvasHandle {
  setHoldingChop: (holding: boolean) => void;
  triggerBuild: () => void;
  triggerLaunch: (targetX?: number, targetY?: number) => void;
}

interface BattleCanvasProps {
  stage: StageConfig;
  progress: PlayerProgress;
  paused: boolean;
  onHudUpdate: (hud: BattleHudSnapshot) => void;
  onStageVictory: (wallHpRatio: number, bonusCoins: number, clearTimeMs: number) => void;
  onStageDefeat: () => void;
}

export const BattleCanvas = forwardRef<BattleCanvasHandle, BattleCanvasProps>(
  function BattleCanvas(
    { stage, progress, paused, onHudUpdate, onStageVictory, onStageDefeat },
    ref,
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const holdingChopRef = useRef(false);
    const pausedRef = useRef(paused);
    pausedRef.current = paused;

    const callbacksRef = useRef({ onHudUpdate, onStageVictory, onStageDefeat });
    callbacksRef.current = { onHudUpdate, onStageVictory, onStageDefeat };
    const initialProgressRef = useRef(progress);
    initialProgressRef.current = progress;

    const actionQueueRef = useRef<{
      buildRequested: boolean;
      launchTarget: { x?: number; y?: number } | null;
    }>({ buildRequested: false, launchTarget: null });

    useImperativeHandle(ref, () => ({
      setHoldingChop: (holding: boolean) => {
        holdingChopRef.current = holding;
      },
      triggerBuild: () => {
        actionQueueRef.current.buildRequested = true;
      },
      triggerLaunch: (targetX?: number, targetY?: number) => {
        actionQueueRef.current.launchTarget = { x: targetX, y: targetY };
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const prog = initialProgressRef.current;
      const charDef = getCharacterById(prog.equippedCharacter);
      const weaponDef = getWeaponById(prog.equippedWeapon);
      const enchantDef = getEnchantmentById(prog.equippedEnchantment);
      const accessoryDef = getAccessoryById(prog.equippedAccessory);
      const dlcDef = getDlcItemById(prog.equippedDlcItem);
      const axeStats = getAxeStats(prog.axeLevel, prog.equippedWeapon);
      const cutStats = getCutSpeedStats(prog.cutSpeedLevel);
      const buildStats = getBuildSpeedStats(prog.buildSpeedLevel);
      const baseStats = computeBaseStats(prog.baseSlots, prog.wallUpgradeLevel);
      const allyAidActive = prog.allyAidActiveUntil > Date.now();

      const effectiveCutRate = cutStats.swingsPerSecond * (1 + charDef.bonusCutSpeedPct);
      const effectiveCatapultDmg = Math.round(
        axeStats.catapultDamage * (1 + charDef.bonusCatapultPct),
      );
      const baseMaxWallHp = Math.round(
        (280 + baseStats.bonusWallHp + stage.id * 16) *
          (1 + charDef.bonusWallHpPct + (allyAidActive ? 0.15 : 0)),
      );

      const spawnQueue: { time: number; type: EnemyType; waveIdx: number }[] = [];
      let cumulativeTime = 0.7;
      stage.waves.forEach((wave, waveIdx) => {
        cumulativeTime += wave.delayBefore;
        let offset = 0;
        wave.groups.forEach((grp) => {
          for (let i = 0; i < grp.count; i += 1) {
            spawnQueue.push({
              time: cumulativeTime + offset + i * grp.interval,
              type: grp.type,
              waveIdx,
            });
          }
          offset += grp.count * grp.interval * 0.45;
        });
        cumulativeTime += offset + 2.5;
      });
      spawnQueue.sort((a, b) => a.time - b.time);

      let nextId = 1;
      const sim = {
        elapsed: 0,
        ended: false,
        hitstop: 0,
        shake: 0,
        wood: 12,
        woodFrac: 0,
        coinsEarned: 0,
        wallHp: baseMaxWallHp,
        wallMaxHp: baseMaxWallHp,
        wallTier: 1,
        tierProgress: 0,
        tierTarget: 3,
        wallFlash: 0,
        wallFrostSlow: 0,
        chopCooldown: 0,
        swingAnim: 0,
        buildCooldown: 0,
        launchCooldown: 0,
        autoCatapultTimer: 3.5,
        mortarTimer: 1.8,
        teslaTimer: 1.4,
        flakTimer: 1.1,
        turretTimer: 0.4,
        logSpawnTimer: 0.2,
        spawnCursor: 0,
        currentWaveIdx: 0,
        bossBannerTimer: 0,
        logs: [] as SimLog[],
        enemies: [] as SimEnemy[],
        enemyProj: [] as SimEnemyProj[],
        turretBolts: [] as SimTurretBolt[],
        catapultLogs: [] as SimCatapultLog[],
        particles: [] as SimParticle[],
        floatTexts: [] as SimFloatText[],
        lightningArcs: [] as { x1: number; y1: number; x2: number; y2: number; life: number }[],
        hudSyncTimer: 0,
      };

      const spawnParticles = (x: number, y: number, count: number, color: string, speed = 130) => {
        for (let i = 0; i < count; i += 1) {
          if (sim.particles.length > 220) sim.particles.shift();
          const ang = Math.random() * Math.PI * 2;
          const spd = (0.3 + Math.random() * 0.8) * speed;
          sim.particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 3 + Math.random() * 3.5,
            color,
            life: 0.32 + Math.random() * 0.25,
            maxLife: 0.58,
          });
        }
      };

      const addFloatText = (x: number, y: number, text: string, color: string) => {
        if (sim.floatTexts.length > 26) sim.floatTexts.shift();
        sim.floatTexts.push({ x, y, text, color, life: 0.72, maxLife: 0.72 });
      };

      const spawnLog = () => {
        if (sim.logs.length >= 5) return;
        const types = stage.logTypes;
        const pick = types[Math.floor(Math.random() * types.length)];
        const stats =
          pick === 'ironwood'
            ? { hp: 82, yield: 13, radius: 22 }
            : pick === 'oak'
              ? { hp: 44, yield: 7, radius: 19 }
              : { hp: 20, yield: 4, radius: 16 };
        const highestY = sim.logs.reduce((minY, l) => Math.min(minY, l.y), 250);
        sim.logs.push({
          id: nextId++,
          type: pick,
          y: Math.min(115, highestY - 58),
          hp: stats.hp,
          maxHp: stats.hp,
          woodYield: stats.yield,
          radius: stats.radius,
          flash: 0,
        });
      };

      spawnLog();
      sim.logs[0].y = 310;
      spawnLog();
      sim.logs[1].y = 248;

      const spawnEnemy = (type: EnemyType) => {
        const lvlScale = 1 + (stage.id - 1) * 0.14;
        const y =
          type.startsWith('boss_') || type === 'dragon_elder_boss'
            ? 245
            : 120 + Math.random() * 270;

        const isDragon = type.startsWith('dragon_');
        const isGhost = type.startsWith('ghost_');
        const isVampire = type.startsWith('vampire_');
        const isBigZombie = type.startsWith('big_zombie_');
        const isSkeleton = type.startsWith('skeleton_');
        const isBoss = type.startsWith('boss_') || type === 'dragon_elder_boss';

        const baseHp = isBoss
          ? 780 * lvlScale
          : isDragon
            ? 240 * lvlScale
            : isBigZombie
              ? 145 * lvlScale
              : isVampire
                ? 88 * lvlScale
                : isGhost
                  ? 58 * lvlScale
                  : isSkeleton
                    ? 52 * lvlScale
                    : 44 * lvlScale;

        const speed = isDragon
          ? 42
          : isGhost
            ? 68
            : isVampire
              ? 78
              : isBigZombie
                ? 28
                : isSkeleton
                  ? 44
                  : 52;

        const rangeX = isBoss
          ? 520
          : isDragon
            ? 435 + Math.random() * 65
            : type === 'skeleton_archer' || type === 'skeleton_crossbow' || type === 'skeleton_bombardier'
              ? 470 + Math.random() * 110
              : WALL_X + 36;

        if (isBoss) {
          soundEngine.playBossAlert();
          sim.bossBannerTimer = 2.5;
        }

        sim.enemies.push({
          id: nextId++,
          type,
          x: VW + 34,
          y,
          vx: -speed,
          vy: (Math.random() - 0.5) * 16,
          hp: Math.round(baseHp),
          maxHp: Math.round(baseHp),
          radius: isBoss ? 36 : isDragon ? 24 : isBigZombie ? 20 : 14,
          attackRangeX: rangeX,
          attackTimer: 1.1 + Math.random() * 0.6,
          attackCooldown: isBoss ? 1.9 : isDragon ? 2.1 : isVampire ? 1.3 : 1.9,
          windup: 0,
          flash: 0,
          burnTimer: 0,
          chillTimer: 0,
          armor: isBigZombie || isDragon ? 0.25 : 0,
          isBoss,
          isFlying: isGhost || isDragon,
          breathTimer: 0,
        });
      };

      const damageEnemy = (enemy: SimEnemy, rawDamage: number, isHeavy: boolean) => {
        let dmg = rawDamage;
        if (
          prog.equippedEnchantment === 'siege_breaker' &&
          (enemy.isBoss || enemy.type.startsWith('dragon_'))
        ) {
          dmg *= 1.4;
        }
        const armorFactor =
          isHeavy || prog.equippedEnchantment === 'siege_breaker' ? 1 : 1 - enemy.armor;
        const finalDmg = Math.max(2, Math.round(dmg * armorFactor));
        enemy.hp -= finalDmg;
        enemy.flash = 0.13;
        if (isHeavy) {
          addFloatText(enemy.x, enemy.y - enemy.radius - 6, `-${finalDmg}`, '#FDE047');
        }
        if (enemy.hp <= 0) {
          const fortuneMult = prog.equippedEnchantment === 'fortune_cleave' ? 1.35 : 1;
          const drop = Math.round((enemy.isBoss ? 55 : enemy.type.startsWith('dragon_') ? 12 : 3) * fortuneMult);
          sim.coinsEarned += drop;
          spawnParticles(enemy.x, enemy.y, enemy.isBoss ? 36 : 12, '#F59E0B', 160);
          if (enemy.isBoss) {
            sim.hitstop = 0.06;
            sim.shake = 12;
            soundEngine.playImpact();
            addFloatText(enemy.x, enemy.y, 'BOSS SLAIN!', '#FACC15');
          }
        }
      };

      const syncHud = () => {
        const activeBoss = sim.enemies.find((e) => e.isBoss);
        const remaining = spawnQueue.length - sim.spawnCursor + sim.enemies.length;
        callbacksRef.current.onHudUpdate({
          wood: sim.wood,
          wallHp: Math.max(0, Math.round(sim.wallHp)),
          wallMaxHp: sim.wallMaxHp,
          wallTier: sim.wallTier,
          tierProgress: sim.tierProgress,
          tierTarget: sim.tierTarget,
          waveIndex: Math.min(stage.waves.length, sim.currentWaveIdx + 1),
          totalWaves: stage.waves.length,
          enemiesRemaining: remaining,
          bossName: activeBoss ? stage.bossTitle ?? 'Boss' : null,
          bossHp: activeBoss ? Math.max(0, Math.round(activeBoss.hp)) : 0,
          bossMaxHp: activeBoss ? activeBoss.maxHp : 0,
          buildCooldownPct:
            buildStats.cooldownSeconds > 0
              ? Math.max(0, Math.min(1, sim.buildCooldown / buildStats.cooldownSeconds))
              : 0,
          launchCooldownPct: Math.max(0, Math.min(1, sim.launchCooldown / 0.52)),
          coinsEarnedSoFar: sim.coinsEarned,
          elapsedMs: Math.round(sim.elapsed * 1000),
          allyAidActive,
        });
      };

      const fireCatapultAt = (tx: number, ty: number) => {
        soundEngine.playCatapult();
        sim.catapultLogs.push({
          startX: WALL_X - 35,
          startY: 255,
          targetX: Math.max(WALL_X + 35, Math.min(VW - 24, tx)),
          targetY: Math.max(95, Math.min(VH - 55, ty)),
          progress: 0,
          duration: 0.44,
          damage: effectiveCatapultDmg,
          splashRadius: 68,
          spin: 0,
        });
      };

      const updateSim = (dt: number) => {
        if (sim.ended || pausedRef.current) return;
        if (sim.hitstop > 0) {
          sim.hitstop -= dt;
          return;
        }

        sim.elapsed += dt;
        sim.shake = Math.max(0, sim.shake - dt * 26);
        sim.wallFlash = Math.max(0, sim.wallFlash - dt);
        sim.wallFrostSlow = Math.max(0, sim.wallFrostSlow - dt);
        sim.swingAnim = Math.max(0, sim.swingAnim - dt * 5.2);
        sim.chopCooldown = Math.max(0, sim.chopCooldown - dt);
        sim.buildCooldown = Math.max(0, sim.buildCooldown - dt);
        sim.launchCooldown = Math.max(0, sim.launchCooldown - dt);
        sim.bossBannerTimer = Math.max(0, sim.bossBannerTimer - dt);

        // Passive Windmill Wood generation
        if (baseStats.passiveWoodPerSec > 0) {
          sim.woodFrac += baseStats.passiveWoodPerSec * dt;
          if (sim.woodFrac >= 1) {
            const whole = Math.floor(sim.woodFrac);
            sim.wood += whole;
            sim.woodFrac -= whole;
          }
        }

        while (sim.spawnCursor < spawnQueue.length && sim.elapsed >= spawnQueue[sim.spawnCursor].time) {
          const item = spawnQueue[sim.spawnCursor];
          sim.currentWaveIdx = Math.max(sim.currentWaveIdx, item.waveIdx);
          spawnEnemy(item.type);
          sim.spawnCursor += 1;
        }

        // Log chute
        sim.logSpawnTimer -= dt;
        if (sim.logSpawnTimer <= 0) {
          spawnLog();
          sim.logSpawnTimer = Math.max(0.7, 1.45 / stage.logSpeedMultiplier);
        }
        const logSpd = 95 * stage.logSpeedMultiplier;
        for (let i = 0; i < sim.logs.length; i += 1) {
          const log = sim.logs[i];
          log.flash = Math.max(0, log.flash - dt);
          const stopY = i === 0 ? CHUTE_Y - 12 : sim.logs[i - 1].y - 54;
          if (log.y < stopY) {
            log.y = Math.min(stopY, log.y + logSpd * dt);
          }
        }

        // Hold Chop
        if (holdingChopRef.current && sim.chopCooldown <= 0) {
          sim.chopCooldown = 1 / effectiveCutRate;
          sim.swingAnim = 1;
          const targetLog = sim.logs.find((l) => l.y >= CHUTE_Y - 90);
          if (targetLog) {
            targetLog.hp -= axeStats.chopDamage;
            targetLog.flash = 0.1;
            soundEngine.playChop(true);
            spawnParticles(HERO_X + 42, targetLog.y, 7, '#F3C784', 120);
            if (targetLog.hp <= 0) {
              const yieldAmt =
                prog.equippedEnchantment === 'fortune_cleave'
                  ? Math.ceil(targetLog.woodYield * 1.35)
                  : targetLog.woodYield;
              sim.wood += yieldAmt;
              soundEngine.playLogBreak();
              spawnParticles(HERO_X + 42, targetLog.y, 12, '#D97706', 145);
              addFloatText(HERO_X + 42, targetLog.y - 24, `+${yieldAmt} Wood`, '#FBBF24');
              sim.logs = sim.logs.filter((l) => l.id !== targetLog.id);
            }
          } else {
            soundEngine.playChop(false);
          }
        }

        // Tap Build
        if (actionQueueRef.current.buildRequested) {
          actionQueueRef.current.buildRequested = false;
          if (sim.buildCooldown <= 0 && sim.wood >= BUILD_WOOD_COST) {
            sim.wood -= BUILD_WOOD_COST;
            sim.buildCooldown = buildStats.cooldownSeconds;
            sim.wallHp = Math.min(sim.wallMaxHp, sim.wallHp + buildStats.repairAmount);
            let leveledUp = false;
            if (sim.wallTier < 4) {
              sim.tierProgress += 1;
              if (sim.tierProgress >= sim.tierTarget) {
                sim.wallTier += 1;
                sim.tierProgress = 0;
                sim.tierTarget = sim.wallTier === 2 ? 4 : 5;
                sim.wallMaxHp = Math.round(sim.wallMaxHp * 1.18);
                sim.wallHp = Math.min(sim.wallMaxHp, sim.wallHp + 80);
                leveledUp = true;
                addFloatText(WALL_X, 145, `WALL TIER ${sim.wallTier}!`, '#34D399');
              }
            }
            soundEngine.playBuild(leveledUp);
            spawnParticles(WALL_X, 260, leveledUp ? 20 : 9, '#34D399', 130);
          }
        }

        // Tap Launch
        if (actionQueueRef.current.launchTarget) {
          const req = actionQueueRef.current.launchTarget;
          actionQueueRef.current.launchTarget = null;
          if (sim.launchCooldown <= 0 && sim.wood >= LAUNCH_WOOD_COST) {
            let tx = req.x;
            let ty = req.y;
            if (tx === undefined || ty === undefined) {
              if (sim.enemies.length > 0) {
                const sorted = [...sim.enemies].sort((a, b) => a.x - b.x);
                tx = sorted[0].x;
                ty = sorted[0].y;
              } else {
                tx = 620;
                ty = 250;
              }
            }
            sim.wood -= LAUNCH_WOOD_COST;
            sim.launchCooldown = 0.5;
            fireCatapultAt(tx, ty);
          }
        }

        // Base Machineries & Turrets (affected by Frost Wyrm chill)
        const chillMult = sim.wallFrostSlow > 0 ? 0.65 : 1;

        // 1. Ballista / Repeater Turrets + Ally Garrison Support
        sim.turretTimer -= dt * chillMult;
        const totalTurrets = sim.wallTier + baseStats.extraTurretCount + (allyAidActive ? 1 : 0);
        const turretCd = Math.max(0.2, 0.85 - totalTurrets * 0.08);
        if (sim.turretTimer <= 0 && sim.enemies.length > 0) {
          sim.turretTimer = turretCd;
          const sorted = [...sim.enemies].sort((a, b) => a.x - b.x);
          const target = sorted[0];
          const originY = 145 + ((nextId % 3) * 85);
          const ang = Math.atan2(target.y - originY, target.x - WALL_X);
          soundEngine.playTurretShot();
          sim.turretBolts.push({
            x: WALL_X + 12,
            y: originY,
            vx: Math.cos(ang) * 440,
            vy: Math.sin(ang) * 440,
            damage: axeStats.turretDamage,
            kind: 'bolt',
          });
        }

        // 2. Stone Mortar Tower
        if (baseStats.mortarPower > 0) {
          sim.mortarTimer -= dt * chillMult;
          if (sim.mortarTimer <= 0 && sim.enemies.length > 0) {
            sim.mortarTimer = 2.4;
            const target = sim.enemies[0];
            const ang = Math.atan2(target.y - 210, target.x - (WALL_X - 25));
            sim.turretBolts.push({
              x: WALL_X - 10,
              y: 210,
              vx: Math.cos(ang) * 320,
              vy: Math.sin(ang) * 320,
              damage: baseStats.mortarPower,
              kind: 'mortar',
            });
          }
        }

        // 3. Arcane Tesla Spire
        if (baseStats.teslaPower > 0) {
          sim.teslaTimer -= dt * chillMult;
          if (sim.teslaTimer <= 0 && sim.enemies.length > 0) {
            sim.teslaTimer = 1.65;
            const targets = [...sim.enemies].sort((a, b) => a.x - b.x).slice(0, 3);
            let prevX = WALL_X - 18;
            let prevY = 300;
            for (const tgt of targets) {
              damageEnemy(tgt, baseStats.teslaPower, false);
              sim.lightningArcs.push({ x1: prevX, y1: prevY, x2: tgt.x, y2: tgt.y, life: 0.22 });
              prevX = tgt.x;
              prevY = tgt.y;
            }
          }
        }

        // 4. Dragon-Bane Flak Machinery
        if (baseStats.dragonFlakPower > 0) {
          sim.flakTimer -= dt * chillMult;
          const flying = sim.enemies.filter((e) => e.isFlying || e.isBoss);
          const pool = flying.length > 0 ? flying : sim.enemies;
          if (sim.flakTimer <= 0 && pool.length > 0) {
            sim.flakTimer = 1.45;
            const tgt = pool[0];
            const ang = Math.atan2(tgt.y - 165, tgt.x - WALL_X);
            sim.turretBolts.push({
              x: WALL_X + 10,
              y: 165,
              vx: Math.cos(ang) * 510,
              vy: Math.sin(ang) * 510,
              damage: baseStats.dragonFlakPower,
              kind: 'flak',
            });
          }
        }

        // 5. Auto-Catapult Engine
        if (baseStats.autoCatapultRate > 0) {
          sim.autoCatapultTimer -= dt * chillMult;
          if (sim.autoCatapultTimer <= 0 && sim.enemies.length > 0) {
            sim.autoCatapultTimer = Math.max(2.0, 4.5 - baseStats.autoCatapultRate);
            const tgt = sim.enemies[0];
            fireCatapultAt(tgt.x, tgt.y);
          }
        }

        // Update catapult flying logs + Enchantment triggers!
        for (let i = sim.catapultLogs.length - 1; i >= 0; i -= 1) {
          const shot = sim.catapultLogs[i];
          shot.progress += dt / shot.duration;
          shot.spin += dt * 15;
          if (shot.progress >= 1) {
            soundEngine.playImpact();
            sim.hitstop = 0.032;
            sim.shake = Math.max(sim.shake, 7);
            spawnParticles(shot.targetX, shot.targetY, 18, enchantDef.color, 165);

            if (prog.equippedEnchantment === 'vampiric_timber') {
              sim.wallHp = Math.min(sim.wallMaxHp, sim.wallHp + 16);
            }

            for (const enemy of sim.enemies) {
              const dist = Math.hypot(enemy.x - shot.targetX, enemy.y - shot.targetY);
              if (dist <= shot.splashRadius + enemy.radius) {
                damageEnemy(enemy, shot.damage, true);
                if (prog.equippedEnchantment === 'ember_edge') enemy.burnTimer = 3.2;
                if (prog.equippedEnchantment === 'frost_bite') enemy.chillTimer = 3.5;
                if (prog.equippedEnchantment === 'storm_caller') {
                  sim.lightningArcs.push({
                    x1: shot.targetX,
                    y1: shot.targetY,
                    x2: enemy.x,
                    y2: enemy.y,
                    life: 0.25,
                  });
                  damageEnemy(enemy, Math.round(shot.damage * 0.3), false);
                }
                if (!enemy.isBoss) enemy.x = Math.min(VW - 20, enemy.x + 28);
              }
            }
            sim.catapultLogs.splice(i, 1);
          }
        }

        // Update turret bolts
        for (let i = sim.turretBolts.length - 1; i >= 0; i -= 1) {
          const b = sim.turretBolts[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x > VW + 30 || b.y < -20 || b.y > VH + 20) {
            sim.turretBolts.splice(i, 1);
            continue;
          }
          let hit = false;
          for (const enemy of sim.enemies) {
            if (Math.hypot(enemy.x - b.x, enemy.y - b.y) <= enemy.radius + 8) {
              if (b.kind === 'mortar') {
                spawnParticles(b.x, b.y, 12, '#94A3B8', 110);
                for (const splashTarget of sim.enemies) {
                  if (Math.hypot(splashTarget.x - b.x, splashTarget.y - b.y) <= 55) {
                    damageEnemy(splashTarget, b.damage, false);
                  }
                }
              } else {
                const mult = b.kind === 'flak' && enemy.isFlying ? 1.65 : 1;
                damageEnemy(enemy, Math.round(b.damage * mult), false);
              }
              hit = true;
              break;
            }
          }
          if (hit) sim.turretBolts.splice(i, 1);
        }

        // Update Enemies & Dragons
        for (const enemy of sim.enemies) {
          enemy.flash = Math.max(0, enemy.flash - dt);
          enemy.breathTimer = Math.max(0, enemy.breathTimer - dt);

          if (enemy.burnTimer > 0) {
            enemy.burnTimer -= dt;
            enemy.hp -= 12 * dt;
          }
          const slowMult = enemy.chillTimer > 0 ? 0.65 : 1;
          if (enemy.chillTimer > 0) enemy.chillTimer -= dt;

          if (enemy.x > enemy.attackRangeX) {
            enemy.x += enemy.vx * slowMult * dt;
            enemy.y = Math.max(95, Math.min(VH - 65, enemy.y + enemy.vy * dt));
          } else {
            enemy.attackTimer -= dt * slowMult;
            if (enemy.attackTimer <= 0.42 && enemy.attackTimer > 0) {
              enemy.windup = 1 - enemy.attackTimer / 0.42;
            } else if (enemy.attackTimer <= 0) {
              enemy.windup = 0;
              enemy.attackTimer = enemy.attackCooldown;
              const stageScale = 1 + (stage.id - 1) * 0.08;

              if (enemy.type.startsWith('dragon_')) {
                enemy.breathTimer = 0.55;
                const isFrost = enemy.type === 'dragon_frost';
                sim.enemyProj.push({
                  x: enemy.x - 18,
                  y: enemy.y,
                  vx: -260,
                  vy: 0,
                  damage: Math.round((enemy.isBoss ? 24 : 16) * stageScale),
                  kind: isFrost ? 'frostbreath' : 'firebreath',
                  radius: 14,
                });
                if (enemy.isBoss) {
                  sim.enemyProj.push({
                    x: enemy.x - 18,
                    y: enemy.y - 24,
                    vx: -245,
                    vy: -26,
                    damage: Math.round(18 * stageScale),
                    kind: 'firebreath',
                    radius: 12,
                  });
                  sim.enemyProj.push({
                    x: enemy.x - 18,
                    y: enemy.y + 24,
                    vx: -245,
                    vy: 26,
                    damage: Math.round(18 * stageScale),
                    kind: 'firebreath',
                    radius: 12,
                  });
                }
              } else if (enemy.type.startsWith('skeleton_')) {
                sim.enemyProj.push({
                  x: enemy.x - 10,
                  y: enemy.y,
                  vx: -240,
                  vy: (Math.random() - 0.5) * 18,
                  damage: Math.round((enemy.type === 'skeleton_bombardier' ? 16 : 9) * stageScale),
                  kind: enemy.type === 'skeleton_bombardier' ? 'bomb' : 'arrow',
                  radius: enemy.type === 'skeleton_bombardier' ? 7 : 4,
                });
              } else {
                // Zombies, Ghosts, Vampires strike wall
                const baseHit = enemy.isBoss
                  ? 26
                  : enemy.type.startsWith('big_zombie_')
                    ? 18
                    : enemy.type.startsWith('vampire_')
                      ? 14
                      : 10;
                const dmg = Math.round(baseHit * stageScale * (sim.wallTier >= 4 ? 0.78 : 1));
                sim.wallHp -= dmg;
                sim.wallFlash = 0.14;
                sim.shake = Math.max(sim.shake, 4);
                soundEngine.playWallHit();
                if (enemy.type.startsWith('vampire_')) {
                  enemy.hp = Math.min(enemy.maxHp, enemy.hp + Math.round(dmg * 0.6));
                }
                spawnParticles(WALL_X, enemy.y, 6, '#F87171', 80);
              }
            }
          }
        }

        sim.enemies = sim.enemies.filter((e) => e.hp > 0);

        for (let i = sim.enemyProj.length - 1; i >= 0; i -= 1) {
          const p = sim.enemyProj[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x <= WALL_X + 10) {
            const armorMit = sim.wallTier >= 4 ? 0.78 : 1;
            sim.wallHp -= p.damage * armorMit;
            sim.wallFlash = 0.12;
            if (p.kind === 'frostbreath') sim.wallFrostSlow = 2.2;
            soundEngine.playWallHit();
            spawnParticles(
              WALL_X + 4,
              p.y,
              p.kind.includes('breath') ? 14 : 5,
              p.kind === 'frostbreath' ? '#38BDF8' : '#FB923C',
              110,
            );
            sim.enemyProj.splice(i, 1);
          }
        }

        for (let i = sim.lightningArcs.length - 1; i >= 0; i -= 1) {
          sim.lightningArcs[i].life -= dt;
          if (sim.lightningArcs[i].life <= 0) sim.lightningArcs.splice(i, 1);
        }

        for (let i = sim.particles.length - 1; i >= 0; i -= 1) {
          const pt = sim.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) sim.particles.splice(i, 1);
        }

        for (let i = sim.floatTexts.length - 1; i >= 0; i -= 1) {
          const ft = sim.floatTexts[i];
          ft.y -= 28 * dt;
          ft.life -= dt;
          if (ft.life <= 0) sim.floatTexts.splice(i, 1);
        }

        if (sim.wallHp <= 0) {
          sim.wallHp = 0;
          sim.ended = true;
          soundEngine.playDefeat();
          syncHud();
          callbacksRef.current.onStageDefeat();
          return;
        }

        if (sim.spawnCursor >= spawnQueue.length && sim.enemies.length === 0) {
          sim.ended = true;
          soundEngine.playVictory();
          syncHud();
          callbacksRef.current.onStageVictory(
            Math.max(0, Math.min(1, sim.wallHp / sim.wallMaxHp)),
            sim.coinsEarned,
            Math.max(1000, Math.round(sim.elapsed * 1000)),
          );
          return;
        }

        sim.hudSyncTimer += dt;
        if (sim.hudSyncTimer >= 0.066) {
          sim.hudSyncTimer = 0;
          syncHud();
        }
      };

      const render = () => {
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

        if (sim.shake > 0.2) {
          ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
        }

        // Sunlit Isometric Meadow Ground
        ctx.fillStyle = stage.turfColor;
        ctx.fillRect(0, 0, VW, VH);

        // Dirt siege trail from right meadow to palisade
        ctx.fillStyle = '#B89162';
        ctx.beginPath();
        ctx.moveTo(WALL_X, 175);
        ctx.lineTo(VW, 125);
        ctx.lineTo(VW, 365);
        ctx.lineTo(WALL_X, 345);
        ctx.closePath();
        ctx.fill();

        // Left Woodcutter Yard
        ctx.fillStyle = '#5B7C38';
        ctx.fillRect(0, 0, WALL_X - 10, VH);

        // Timber Log Chute on Left
        ctx.fillStyle = '#5C3A21';
        ctx.strokeStyle = '#1E140E';
        ctx.lineWidth = 2.4;
        ctx.fillRect(HERO_X + 26, 65, 34, CHUTE_Y - 45);
        ctx.strokeRect(HERO_X + 26, 65, 34, CHUTE_Y - 45);

        // Rolling Logs
        for (const log of sim.logs) {
          ctx.save();
          ctx.translate(HERO_X + 43, log.y);
          ctx.fillStyle =
            log.flash > 0
              ? '#FFFFFF'
              : log.type === 'ironwood'
                ? '#475569'
                : log.type === 'oak'
                  ? '#7C4A26'
                  : '#A16207';
          ctx.strokeStyle = '#1E140E';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, log.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = log.type === 'ironwood' ? '#94A3B8' : '#F3C784';
          ctx.beginPath();
          ctx.arc(0, 0, log.radius * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Hero at Left Chop Station (Full Articulated Body)
        const swingAng = sim.swingAnim > 0 ? Math.sin(sim.swingAnim * Math.PI) * 1.45 - 0.3 : -0.3;
        drawHeroBody(ctx, HERO_X, HERO_Y, {
          charDef,
          weaponDef,
          enchantDef,
          accessoryDef,
          dlcDef,
          swingAngle: swingAng,
          scale: 1,
          elapsed: sim.elapsed,
        });

        // Center Fortified Palisade Wall + Corner Towers + Base Buildings
        const wallColor =
          sim.wallFlash > 0
            ? '#FCA5A5'
            : sim.wallFrostSlow > 0
              ? '#7DD3FC'
              : sim.wallTier >= 4
                ? '#64748B'
                : '#8B542B';
        ctx.fillStyle = wallColor;
        ctx.strokeStyle = '#1E140E';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(WALL_X - 18, 86, 36, VH - 140, 8);
        ctx.fill();
        ctx.stroke();

        // Teal/DLC banners along wall
        ctx.fillStyle = dlcDef.bannerColor;
        for (let by = 135; by < VH - 90; by += 88) {
          ctx.fillRect(WALL_X - 6, by, 14, 22);
          ctx.strokeRect(WALL_X - 6, by, 14, 22);
        }

        // Ally Garrison Defenders stationed along the wall when Ally Defense Aid is active
        if (allyAidActive) {
          drawAllyDefenderBody(ctx, WALL_X - 28, 165, sim.elapsed, 0.5);
          drawAllyDefenderBody(ctx, WALL_X - 28, 325, sim.elapsed, 2.2);
        }

        // Enemies (Zombies, Big Zombies, Skeletons, Ghosts, Vampires, Dragons & Bosses)
        for (const e of sim.enemies) {
          drawEnemyBody(ctx, e, sim.elapsed);
        }

        // Bolts, Projectiles & Catapult Logs
        for (const b of sim.turretBolts) {
          ctx.fillStyle = b.kind === 'mortar' ? '#94A3B8' : b.kind === 'flak' ? '#FB7185' : '#FDE047';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.kind === 'mortar' ? 6 : 4, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const p of sim.enemyProj) {
          ctx.fillStyle =
            p.kind === 'frostbreath'
              ? '#38BDF8'
              : p.kind === 'firebreath'
                ? '#FB923C'
                : p.kind === 'bomb'
                  ? '#1E293B'
                  : '#F87171';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const arc of sim.lightningArcs) {
          ctx.strokeStyle = '#C084FC';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(arc.x1, arc.y1);
          ctx.lineTo((arc.x1 + arc.x2) / 2, (arc.y1 + arc.y2) / 2 - 14);
          ctx.lineTo(arc.x2, arc.y2);
          ctx.stroke();
        }

        for (const shot of sim.catapultLogs) {
          const t = Math.min(1, shot.progress);
          const cx = shot.startX + (shot.targetX - shot.startX) * t;
          const cy = shot.startY + (shot.targetY - shot.startY) * t - Math.sin(t * Math.PI) * 95;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(shot.spin);
          ctx.fillStyle = '#92400E';
          ctx.strokeStyle = '#1E140E';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(-15, -7, 30, 14, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        for (const pt of sim.particles) {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        }
        ctx.globalAlpha = 1;

        ctx.font = '700 13px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        for (const ft of sim.floatTexts) {
          ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
          ctx.strokeStyle = '#1E140E';
          ctx.lineWidth = 3;
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.globalAlpha = 1;

        if (sim.bossBannerTimer > 0) {
          ctx.fillStyle = 'rgba(127, 29, 29, 0.9)';
          ctx.fillRect(210, 72, 480, 42);
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(210, 72, 480, 42);
          ctx.fillStyle = '#FEF08A';
          ctx.font = '800 16px "Outfit", sans-serif';
          ctx.fillText(`BOSS LEVEL ${stage.id}: ${(stage.bossTitle ?? 'BOSS').toUpperCase()}`, VW / 2, 99);
        }

        ctx.restore();
      };

      let last = performance.now();
      let rafId = 0;
      const loop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        updateSim(dt);
        render();
        rafId = requestAnimationFrame(loop);
      };
      syncHud();
      rafId = requestAnimationFrame(loop);

      const onBlur = () => {
        holdingChopRef.current = false;
      };
      window.addEventListener('blur', onBlur);
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('blur', onBlur);
      };
    }, [stage]);

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas || pausedRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const vx = ((e.clientX - rect.left) / rect.width) * VW;
      const vy = ((e.clientY - rect.top) / rect.height) * VH;
      if (vx > WALL_X + 20) {
        actionQueueRef.current.launchTarget = { x: vx, y: vy };
      }
    };

    return (
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        className="w-full h-full block touch-game-control cursor-crosshair"
      />
    );
  },
);

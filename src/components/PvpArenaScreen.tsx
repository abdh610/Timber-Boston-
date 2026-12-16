import { useEffect, useRef, useState } from 'react';
import {
  Axe,
  Flame,
  Hammer,
  Loader2,
  Shield,
  Skull,
  Swords,
  TreePine,
  Users,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { computeBaseStats, getWeaponById } from '../data/gameCatalog';
import type { PlayerProgress } from '../types/game';

interface PvpSideHud {
  uid: string;
  name: string;
  rankTier: number;
  wood: number;
  wallHp: number;
  wallMaxHp: number;
  wallTier: number;
}

interface PvpUnit {
  id: number;
  ownerSide: 'left' | 'right';
  kind: 'zombie' | 'skeleton' | 'vampire' | 'dragon';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

interface PvpProjectile {
  ownerSide: 'left' | 'right';
  kind: 'catapult' | 'bolt' | 'breath';
  x: number;
  y: number;
}

interface PvpArenaScreenProps {
  progress: PlayerProgress;
  onPvpResult: (won: boolean, coinsDelta: number, rubiesDelta: number, rankXpDelta: number) => void;
  onExit: () => void;
}

export function PvpArenaScreen({ progress, onPvpResult, onExit }: PvpArenaScreenProps) {
  const wsRef = useRef<WebSocket | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<'LOBBY' | 'QUEUED' | 'ROOM_WAIT' | 'FIGHTING' | 'ENDED'>('LOBBY');
  const [roomCode, setRoomCode] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [onlineCount, setOnlineCount] = useState(1);
  const [mySide, setMySide] = useState<'left' | 'right'>('left');
  const [holdingChop, setHoldingChop] = useState(false);

  const stateRef = useRef<{
    left: PvpSideHud | null;
    right: PvpSideHud | null;
    units: PvpUnit[];
    projectiles: PvpProjectile[];
  }>({ left: null, right: null, units: [], projectiles: [] });

  const [hudSides, setHudSides] = useState<{ left: PvpSideHud | null; right: PvpSideHud | null }>({
    left: null,
    right: null,
  });
  const [resultInfo, setResultInfo] = useState<{ won: boolean; reason: string } | null>(null);
  const progressRef = useRef(progress);
  const onPvpResultRef = useRef(onPvpResult);
  progressRef.current = progress;
  onPvpResultRef.current = onPvpResult;

  useEffect(() => {
    const snapshot = progressRef.current;
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const wsUrl =
      (import.meta.env.VITE_PVP_WS_URL as string | undefined)?.trim() ||
      `${proto}://${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    const baseStats = computeBaseStats(snapshot.baseSlots, snapshot.wallUpgradeLevel);
    const weapon = getWeaponById(snapshot.equippedWeapon);

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'lobby:join',
          player: {
            uid: snapshot.uid,
            name: snapshot.displayName,
            rankTier: snapshot.rankTier,
            basePower: baseStats.basePower,
            wallUpgradeLevel: snapshot.wallUpgradeLevel,
            axeLevel: snapshot.axeLevel,
            cutSpeedLevel: snapshot.cutSpeedLevel,
            buildSpeedLevel: snapshot.buildSpeedLevel,
            weaponMult: weapon.damageMultiplier,
            enchantment: snapshot.equippedEnchantment,
            character: snapshot.equippedCharacter,
            turretCount: 1 + baseStats.extraTurretCount,
            passiveWoodPerSec: baseStats.passiveWoodPerSec,
            bonusWallHp: baseStats.bonusWallHp,
          },
        }),
      );
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data as string) as Record<string, unknown>;
        if (msg.type === 'lobby:ack') {
          setOnlineCount(Number(msg.onlinePlayers ?? 1));
        } else if (msg.type === 'match:queued') {
          setPhase('QUEUED');
        } else if (msg.type === 'match:room_created') {
          setRoomCode(String(msg.code ?? ''));
          setPhase('ROOM_WAIT');
        } else if (msg.type === 'match:error') {
          setErrorMsg(String(msg.message ?? 'Matchmaking failed.'));
        } else if (msg.type === 'match:found') {
          setMySide((msg.yourSide as 'left' | 'right') ?? 'left');
          setErrorMsg(null);
          setPhase('FIGHTING');
        } else if (msg.type === 'room:state') {
          stateRef.current = {
            left: msg.left as PvpSideHud,
            right: msg.right as PvpSideHud,
            units: (msg.units as PvpUnit[]) ?? [],
            projectiles: (msg.projectiles as PvpProjectile[]) ?? [],
          };
          setHudSides({ left: stateRef.current.left, right: stateRef.current.right });
        } else if (msg.type === 'room:end') {
          const won = String(msg.winnerUid) === progressRef.current.uid;
          setResultInfo({ won, reason: String(msg.reason ?? 'wall_destroyed') });
          setPhase('ENDED');
          setHoldingChop(false);
          if (won) {
            soundEngine.playVictory();
            onPvpResultRef.current(true, 160, 18, 45);
          } else {
            soundEngine.playDefeat();
            onPvpResultRef.current(false, 25, 0, -24);
          }
        }
      } catch {
        // ignore parse errors
      }
    };

    ws.onerror = () => {
      setErrorMsg('Live PvP server connection error.');
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'battle:leave' }));
      }
      ws.close();
    };
  }, []);

  // Render live shared-lane Base-vs-Base battlefield
  useEffect(() => {
    if (phase !== 'FIGHTING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const VW = 1000;
    const VH = 460;
    let rafId = 0;

    const drawLoop = () => {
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

      // Sunlit meadow clearing
      ctx.fillStyle = '#7DA84A';
      ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = '#B89162';
      ctx.fillRect(220, 165, 560, 155);

      const { left, right, units, projectiles } = stateRef.current;

      // Left Fortress Palisade
      ctx.fillStyle = mySide === 'left' ? '#2DD4BF' : '#F43F5E';
      ctx.fillRect(150, 95, 75, 290);
      ctx.fillStyle = '#8B542B';
      ctx.strokeStyle = '#1E140E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(220, 90, 34, 300, 8);
      ctx.fill();
      ctx.stroke();

      // Right Fortress Palisade
      ctx.fillStyle = mySide === 'right' ? '#2DD4BF' : '#F43F5E';
      ctx.fillRect(775, 95, 75, 290);
      ctx.fillStyle = '#8B542B';
      ctx.beginPath();
      ctx.roundRect(746, 90, 34, 300, 8);
      ctx.fill();
      ctx.stroke();

      // Units marching across shared lane
      for (const u of units) {
        ctx.save();
        ctx.translate(u.x, u.y);
        ctx.fillStyle =
          u.kind === 'dragon'
            ? '#EF4444'
            : u.kind === 'vampire'
              ? '#9F1239'
              : u.kind === 'skeleton'
                ? '#E2E8F0'
                : '#65A30D';
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, u.kind === 'dragon' ? 20 : 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Allegiance ring
        ctx.strokeStyle = u.ownerSide === mySide ? '#2DD4BF' : '#FB7185';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, u.kind === 'dragon' ? 24 : 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Projectiles
      for (const p of projectiles) {
        ctx.fillStyle =
          p.kind === 'breath' ? '#FB923C' : p.kind === 'catapult' ? '#92400E' : '#FDE047';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.kind === 'catapult' ? 9 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wall labels
      ctx.font = '800 13px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      if (left) ctx.fillText(`${left.name} (T${left.wallTier})`, 160, 78);
      if (right) ctx.fillText(`${right.name} (T${right.wallTier})`, 840, 78);

      ctx.restore();
      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => cancelAnimationFrame(rafId);
  }, [phase, mySide]);

  const sendAction = (payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const myHud = mySide === 'left' ? hudSides.left : hudSides.right;
  const oppHud = mySide === 'left' ? hudSides.right : hudSides.left;

  return (
    <div className="h-dvh w-full relative overflow-hidden bg-[#132217] flex flex-col">
      {phase !== 'FIGHTING' && phase !== 'ENDED' && (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#231A14] border border-amber-400/35 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Swords className="h-6 w-6 text-rose-400" />
                <div>
                  <h2 className="text-xl font-extrabold text-[#FBF7EC]">Live Base-vs-Base Siege</h2>
                  <p className="text-xs text-[#CBBAA4] inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-emerald-400" />
                    {onlineCount} Players Connected · Zero Ads in PvP
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 text-[#FBF7EC] flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-3 rounded-xl bg-red-950/90 border border-red-400/40 px-3 py-2 text-xs text-red-200">
                {errorMsg}
              </div>
            )}

            {phase === 'LOBBY' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => sendAction({ type: 'match:quick' })}
                  className="min-h-[56px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-[#1E130B] font-extrabold text-sm inline-flex items-center justify-center gap-2"
                >
                  <Swords className="h-5 w-5" />
                  Quick Live Match
                </button>

                <button
                  type="button"
                  onClick={() => sendAction({ type: 'match:create_room' })}
                  className="min-h-[56px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
                >
                  Create Friend Room
                </button>

                <div className="sm:col-span-2 flex gap-2 pt-1">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase().slice(0, 6))}
                    placeholder="Enter Room Code (e.g. A7K2)"
                    className="flex-1 min-h-[46px] rounded-xl bg-[#16100C] border border-white/15 px-3 text-sm text-[#FBF7EC] font-mono uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => sendAction({ type: 'match:join_room', code: joinCodeInput })}
                    className="min-h-[46px] px-4 rounded-xl bg-[#382920] hover:bg-[#49362A] text-amber-300 font-bold text-xs"
                  >
                    Join Room
                  </button>
                </div>
              </div>
            )}

            {phase === 'QUEUED' && (
              <div className="text-center py-6 space-y-4">
                <Loader2 className="h-9 w-9 text-amber-400 animate-spin mx-auto" />
                <p className="text-sm font-bold text-[#FBF7EC]">
                  Searching for another live fortress commander...
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sendAction({ type: 'match:cancel' });
                    setPhase('LOBBY');
                  }}
                  className="min-h-[44px] px-5 rounded-xl bg-white/10 text-xs font-bold text-[#FBF7EC]"
                >
                  Cancel Search
                </button>
              </div>
            )}

            {phase === 'ROOM_WAIT' && (
              <div className="text-center py-5 space-y-3">
                <div className="text-xs text-[#CBBAA4]">Share this code with another player:</div>
                <div className="text-3xl font-mono font-extrabold tracking-widest text-amber-300">
                  {roomCode}
                </div>
                <button
                  type="button"
                  onClick={() => setPhase('LOBBY')}
                  className="min-h-[44px] px-5 rounded-xl bg-white/10 text-xs font-bold text-[#FBF7EC]"
                >
                  Cancel Room
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {(phase === 'FIGHTING' || phase === 'ENDED') && (
        <div className="relative flex-1">
          <canvas ref={canvasRef} className="w-full h-full block touch-game-control" />

          {/* PvP Top HUD */}
          <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-center justify-between gap-3">
            <div className="bg-[#1B1410]/90 border border-teal-400/40 rounded-xl px-3 py-1.5 min-w-[190px]">
              <div className="flex justify-between text-xs font-bold text-teal-300 mb-1">
                <span>YOU: {myHud?.name ?? progress.displayName}</span>
                <span className="font-mono tabular-nums">
                  {myHud?.wallHp ?? 0}/{myHud?.wallMaxHp ?? 1}
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/60 overflow-hidden">
                <div
                  className="h-full bg-teal-400"
                  style={{
                    width: `${myHud && myHud.wallMaxHp > 0 ? (myHud.wallHp / myHud.wallMaxHp) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="bg-[#291C13]/95 border border-amber-500/40 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
              <TreePine className="h-4 w-4 text-amber-400" />
              <span className="text-xs font-mono tabular-nums font-extrabold text-amber-300">
                {myHud?.wood ?? 0} Wood
              </span>
            </div>

            <div className="bg-[#1B1410]/90 border border-rose-400/40 rounded-xl px-3 py-1.5 min-w-[190px]">
              <div className="flex justify-between text-xs font-bold text-rose-300 mb-1">
                <span>RIVAL: {oppHud?.name ?? 'Opponent'}</span>
                <span className="font-mono tabular-nums">
                  {oppHud?.wallHp ?? 0}/{oppHud?.wallMaxHp ?? 1}
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/60 overflow-hidden">
                <div
                  className="h-full bg-rose-500"
                  style={{
                    width: `${oppHud && oppHud.wallMaxHp > 0 ? (oppHud.wallHp / oppHud.wallMaxHp) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Left Thumb: Hold Chop */}
          <div className="absolute bottom-3 left-3 z-20">
            <button
              type="button"
              onPointerDown={() => {
                setHoldingChop(true);
                sendAction({ type: 'battle:chop', holding: true });
              }}
              onPointerUp={() => {
                setHoldingChop(false);
                sendAction({ type: 'battle:chop', holding: false });
              }}
              onPointerLeave={() => {
                setHoldingChop(false);
                sendAction({ type: 'battle:chop', holding: false });
              }}
              className={`touch-game-control min-h-[60px] px-4 rounded-2xl border-2 font-extrabold text-xs inline-flex items-center gap-2 ${
                holdingChop
                  ? 'bg-amber-400 border-white text-[#1E130B] scale-95'
                  : 'bg-amber-500 border-amber-200 text-[#1E130B]'
              }`}
            >
              <Axe className="h-5 w-5" />
              HOLD CHOP
            </button>
          </div>

          {/* Center-Bottom: Send Raid Squads at Opponent Base */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-[#1B1410]/90 border border-white/15 rounded-2xl p-1.5">
            {(
              [
                { id: 'zombie', label: 'Zombie', cost: 6 },
                { id: 'skeleton', label: 'Skeleton', cost: 9 },
                { id: 'vampire', label: 'Vampire', cost: 14 },
                { id: 'dragon', label: 'Dragon', cost: 22 },
              ] as const
            ).map((sq) => (
              <button
                key={sq.id}
                type="button"
                disabled={(myHud?.wood ?? 0) < sq.cost}
                onClick={() => sendAction({ type: 'battle:send_squad', squad: sq.id })}
                className="min-h-[48px] px-2.5 rounded-xl bg-[#2E221A] disabled:opacity-45 text-[#FBF7EC] text-[11px] font-bold flex flex-col items-center justify-center"
              >
                <span>{sq.label}</span>
                <span className="font-mono text-amber-300">{sq.cost}w</span>
              </button>
            ))}
          </div>

          {/* Right Thumb: Build + Launch */}
          <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={() => sendAction({ type: 'battle:build' })}
              className="min-h-[60px] px-3.5 rounded-2xl bg-emerald-600 border-2 border-emerald-300/70 text-white font-extrabold text-xs inline-flex items-center gap-1.5"
            >
              <Hammer className="h-4 w-4" />
              BUILD (4w)
            </button>
            <button
              type="button"
              onClick={() => sendAction({ type: 'battle:launch' })}
              className="min-h-[60px] px-3.5 rounded-2xl bg-orange-600 border-2 border-orange-300/70 text-white font-extrabold text-xs inline-flex items-center gap-1.5"
            >
              <Flame className="h-4 w-4" />
              LAUNCH (5w)
            </button>
          </div>

          {phase === 'ENDED' && resultInfo && (
            <div className="absolute inset-0 z-30 bg-black/80 flex items-center justify-center p-4">
              <div className="w-full max-w-xs rounded-3xl bg-[#241B15] border border-amber-400/45 p-6 text-center shadow-2xl">
                {resultInfo.won ? (
                  <Shield className="h-10 w-10 text-emerald-400 mx-auto mb-2" />
                ) : (
                  <Skull className="h-10 w-10 text-red-400 mx-auto mb-2" />
                )}
                <h2 className="text-xl font-extrabold text-[#FBF7EC] mb-1">
                  {resultInfo.won ? 'Rival Base Crushed!' : 'Your Base Fell'}
                </h2>
                <p className="text-xs text-[#CBBAA4] mb-4">
                  {resultInfo.won
                    ? '+160 Coins · +18 Rubies · +45 Rank XP'
                    : '+25 Coins · -24 Rank XP'}
                </p>
                <button
                  type="button"
                  onClick={onExit}
                  className="w-full min-h-[46px] rounded-xl bg-amber-500 text-[#1E130B] font-extrabold text-sm"
                >
                  Return to Fortress
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

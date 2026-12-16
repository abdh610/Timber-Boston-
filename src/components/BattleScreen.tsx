import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Axe,
  Coins,
  Flame,
  Gem,
  Hammer,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Star,
  Timer,
  TreePine,
  TrendingDown,
  TrendingUp,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  BUILD_WOOD_COST,
  LAUNCH_WOOD_COST,
  computeBaseStats,
  formatClearTime,
} from '../data/gameCatalog';
import type { BattleHudSnapshot, BattleStatus, PlayerProgress, StageConfig } from '../types/game';
import { BattleCanvas, type BattleCanvasHandle } from './BattleCanvas';

interface BattleScreenProps {
  stage: StageConfig;
  progress: PlayerProgress;
  hasNextStage: boolean;
  onCompleteVictory: (
    stageId: number,
    stars: number,
    coinsEarned: number,
    rubiesEarned: number,
    rankXpGain: number,
    clearTimeMs: number,
  ) => void;
  onCompleteDefeat: (rankXpLoss: number) => void;
  onWatchDoubleCoinsAd: (bonusCoins: number) => void;
  onExitToFortress: () => void;
  onNextStage: () => void;
}

export function BattleScreen({
  stage,
  progress,
  hasNextStage,
  onCompleteVictory,
  onCompleteDefeat,
  onWatchDoubleCoinsAd,
  onExitToFortress,
  onNextStage,
}: BattleScreenProps) {
  const canvasHandleRef = useRef<BattleCanvasHandle | null>(null);
  const [status, setStatus] = useState<BattleStatus>('PLAYING');
  const [holdingChop, setHoldingChop] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [runKey, setRunKey] = useState(0);
  const [doubleClaimed, setDoubleClaimed] = useState(false);

  const [victoryResult, setVictoryResult] = useState<{
    stars: number;
    coinsEarned: number;
    rubiesEarned: number;
    rankXpGain: number;
    clearTimeMs: number;
    isNewPersonalBest: boolean;
    unlocked100: boolean;
  } | null>(null);

  const [hud, setHud] = useState<BattleHudSnapshot>({
    wood: 12,
    wallHp: 300,
    wallMaxHp: 300,
    wallTier: 1,
    tierProgress: 0,
    tierTarget: 3,
    waveIndex: 1,
    totalWaves: stage.waves.length,
    enemiesRemaining: 1,
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
    buildCooldownPct: 0,
    launchCooldownPct: 0,
    coinsEarnedSoFar: 0,
    elapsedMs: 0,
    allyAidActive: progress.allyAidActiveUntil > Date.now(),
  });

  const handleStageVictory = useCallback(
    (wallHpRatio: number, combatCoins: number, clearTimeMs: number) => {
      const stars = wallHpRatio >= 0.7 ? 3 : wallHpRatio >= 0.35 ? 2 : 1;
      const baseStats = computeBaseStats(progress.baseSlots, progress.wallUpgradeLevel);
      const coinsEarned =
        stage.rewardCoins + combatCoins + Math.round(stage.rewardCoins * 0.25 * wallHpRatio);
      const rubiesEarned = Math.max(
        1,
        Math.round(stage.rewardRubies * (1 + baseStats.bonusRubyPct)),
      );
      const prevBest = progress.levelBestTimesMs[String(stage.id)] ?? 0;
      const isNewPersonalBest = prevBest === 0 || clearTimeMs < prevBest;
      setVictoryResult({
        stars,
        coinsEarned,
        rubiesEarned,
        rankXpGain: stage.rankXpWin,
        clearTimeMs,
        isNewPersonalBest,
        unlocked100: stage.id === 100 && !progress.unlockedAllAt100,
      });
      setStatus('VICTORY');
      setHoldingChop(false);
      canvasHandleRef.current?.setHoldingChop(false);
      onCompleteVictory(
        stage.id,
        stars,
        coinsEarned,
        rubiesEarned,
        stage.rankXpWin,
        clearTimeMs,
      );
    },
    [
      onCompleteVictory,
      progress.baseSlots,
      progress.levelBestTimesMs,
      progress.unlockedAllAt100,
      progress.wallUpgradeLevel,
      stage,
    ],
  );

  const handleStageDefeat = useCallback(() => {
    setStatus('DEFEAT');
    setHoldingChop(false);
    canvasHandleRef.current?.setHoldingChop(false);
    onCompleteDefeat(stage.rankXpLoss);
  }, [onCompleteDefeat, stage.rankXpLoss]);

  const handleRetry = () => {
    setVictoryResult(null);
    setDoubleClaimed(false);
    setStatus('PLAYING');
    setRunKey((k) => k + 1);
  };

  const togglePause = useCallback(() => {
    setStatus((prev) => {
      if (prev === 'PLAYING') {
        setHoldingChop(false);
        canvasHandleRef.current?.setHoldingChop(false);
        return 'PAUSED';
      }
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        togglePause();
        return;
      }
      if (status !== 'PLAYING') return;
      if (e.code === 'Space' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        setHoldingChop(true);
        canvasHandleRef.current?.setHoldingChop(true);
      } else if (e.key === 'k' || e.key === 'K' || e.key === 'b' || e.key === 'B') {
        canvasHandleRef.current?.triggerBuild();
      } else if (e.key === 'l' || e.key === 'L' || e.key === 'f' || e.key === 'F') {
        canvasHandleRef.current?.triggerLaunch();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'j' || e.key === 'J') {
        setHoldingChop(false);
        canvasHandleRef.current?.setHoldingChop(false);
      }
    };
    const onBlur = () => {
      setHoldingChop(false);
      canvasHandleRef.current?.setHoldingChop(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [status, togglePause]);

  const wallPct = hud.wallMaxHp > 0 ? Math.max(0, Math.min(100, (hud.wallHp / hud.wallMaxHp) * 100)) : 0;
  const canBuild = hud.wood >= BUILD_WOOD_COST && hud.buildCooldownPct <= 0.02;
  const canLaunch = hud.wood >= LAUNCH_WOOD_COST && hud.launchCooldownPct <= 0.02;

  return (
    <div className="h-dvh w-full relative overflow-hidden bg-[#132217]">
      <BattleCanvas
        key={`${stage.id}-${runKey}`}
        ref={canvasHandleRef}
        stage={stage}
        progress={progress}
        paused={status !== 'PLAYING'}
        onHudUpdate={setHud}
        onStageVictory={handleStageVictory}
        onStageDefeat={handleStageDefeat}
      />

      {/* Top Low-Occlusion HUD (strictly pointer-events-none wrapper) */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 p-2.5 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-[#1B1410]/90 border border-amber-400/25 rounded-xl px-3 py-1.5 flex items-center gap-3 text-xs">
            <span className="font-extrabold text-[#FBF7EC] whitespace-nowrap">
              Lv.{stage.id}/110 · Wave {hud.waveIndex}/{hud.totalWaves}
            </span>
            <span className="text-amber-300 font-mono tabular-nums font-bold inline-flex items-center gap-1">
              <Coins className="h-3.5 w-3.5" />+{hud.coinsEarnedSoFar}
            </span>
          </div>

          <div className="bg-[#1B1410]/90 border border-emerald-400/25 rounded-xl px-3 py-1.5 flex items-center gap-2.5 min-w-[190px]">
            <Shield className="h-4 w-4 text-emerald-400 shrink-0" />
            <div className="flex-1">
              <div className="flex justify-between text-[10px] font-bold mb-0.5">
                <span className="text-emerald-300">Wall T{hud.wallTier}</span>
                <span className="font-mono tabular-nums text-[#FBF7EC]">
                  {hud.wallHp}/{hud.wallMaxHp}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black/60 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    wallPct > 50 ? 'bg-emerald-500' : wallPct > 25 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${wallPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-[#291C13]/95 border border-amber-500/40 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
            <TreePine className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-mono tabular-nums font-extrabold text-amber-300">
              {hud.wood} Wood
            </span>
          </div>

          <div className="bg-[#1B1410]/90 border border-sky-400/30 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5 text-sky-400" />
            <span className="text-xs font-mono tabular-nums font-bold text-sky-200">
              {formatClearTime(hud.elapsedMs)}
            </span>
          </div>

          {hud.allyAidActive && (
            <div className="bg-teal-950/90 border border-teal-400/40 rounded-xl px-2.5 py-1.5 flex items-center gap-1 text-[11px] font-bold text-teal-200">
              <Shield className="h-3.5 w-3.5 text-teal-300" />
              Ally Aid
            </div>
          )}
        </div>

        {hud.bossName && (
          <div className="hidden md:block flex-1 max-w-xs bg-[#311214]/90 border border-red-400/45 rounded-xl px-3 py-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
              <span className="inline-flex items-center gap-1 text-red-200 truncate">
                <Skull className="h-3.5 w-3.5 text-red-400 shrink-0" />
                {hud.bossName}
              </span>
              <span className="font-mono tabular-nums text-red-100 ml-2">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/60 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-amber-500"
                style={{
                  width: `${hud.bossMaxHp > 0 ? Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={() => setMuted(soundEngine.toggleMute())}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1B1410]/90 border border-amber-400/25 text-[#FBF7EC] flex items-center justify-center active:scale-95 transition-transform"
          >
            {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
          </button>
          <button
            type="button"
            aria-label="Pause battle"
            onClick={togglePause}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1B1410]/90 border border-amber-400/25 text-[#FBF7EC] flex items-center justify-center active:scale-95 transition-transform"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Landscape Ergonomic Left-Thumb Chop Control */}
      <div className="absolute bottom-3 left-3 z-20">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            setHoldingChop(true);
            canvasHandleRef.current?.setHoldingChop(true);
          }}
          onPointerUp={() => {
            setHoldingChop(false);
            canvasHandleRef.current?.setHoldingChop(false);
          }}
          onPointerLeave={() => {
            setHoldingChop(false);
            canvasHandleRef.current?.setHoldingChop(false);
          }}
          onPointerCancel={() => {
            setHoldingChop(false);
            canvasHandleRef.current?.setHoldingChop(false);
          }}
          className={`touch-game-control min-h-[64px] min-w-[132px] px-4 rounded-2xl border-2 flex items-center justify-center gap-2.5 font-extrabold shadow-xl transition-transform ${
            holdingChop
              ? 'bg-amber-400 border-amber-100 text-[#1E130B] scale-95'
              : 'bg-amber-500 border-amber-300/70 text-[#1E130B] active:scale-95'
          }`}
        >
          <Axe className="h-6 w-6" />
          <div className="text-left leading-tight">
            <div className="text-xs font-extrabold">HOLD CHOP</div>
            <div className="text-[10px] opacity-80">Cut Timber</div>
          </div>
        </button>
      </div>

      {/* Landscape Ergonomic Right-Thumb Build & Launch Controls */}
      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            canvasHandleRef.current?.triggerBuild();
          }}
          disabled={!canBuild}
          className={`touch-game-control relative overflow-hidden min-h-[64px] min-w-[122px] px-3.5 rounded-2xl border-2 flex items-center justify-center gap-2 font-extrabold shadow-xl transition-transform ${
            canBuild
              ? 'bg-emerald-600 border-emerald-300/70 text-white active:scale-95'
              : 'bg-[#251D17]/90 border-white/15 text-[#9B8B7A]'
          }`}
        >
          {hud.buildCooldownPct > 0.02 && (
            <div
              className="absolute inset-0 bg-black/45 pointer-events-none"
              style={{ transform: `scaleY(${hud.buildCooldownPct})`, transformOrigin: 'bottom' }}
            />
          )}
          <Hammer className="h-5 w-5 relative z-10" />
          <div className="text-left leading-tight relative z-10">
            <div className="text-xs font-extrabold">TAP BUILD</div>
            <div className="text-[10px] font-mono tabular-nums">
              {BUILD_WOOD_COST}w · T{hud.wallTier}
            </div>
          </div>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            canvasHandleRef.current?.triggerLaunch();
          }}
          disabled={!canLaunch}
          className={`touch-game-control relative overflow-hidden min-h-[64px] min-w-[122px] px-3.5 rounded-2xl border-2 flex items-center justify-center gap-2 font-extrabold shadow-xl transition-transform ${
            canLaunch
              ? 'bg-orange-600 border-orange-300/70 text-white active:scale-95'
              : 'bg-[#251D17]/90 border-white/15 text-[#9B8B7A]'
          }`}
        >
          {hud.launchCooldownPct > 0.02 && (
            <div
              className="absolute inset-0 bg-black/45 pointer-events-none"
              style={{ transform: `scaleY(${hud.launchCooldownPct})`, transformOrigin: 'bottom' }}
            />
          )}
          <Flame className="h-5 w-5 relative z-10" />
          <div className="text-left leading-tight relative z-10">
            <div className="text-xs font-extrabold">TAP LAUNCH</div>
            <div className="text-[10px] font-mono tabular-nums">{LAUNCH_WOOD_COST}w · Fire</div>
          </div>
        </button>
      </div>

      {/* PAUSE MODAL */}
      {status === 'PAUSED' && (
        <div className="absolute inset-0 z-30 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl bg-[#241B15] border border-amber-500/35 p-5 text-center shadow-2xl">
            <h2 className="text-xl font-extrabold text-[#FBF7EC] mb-1">Battle Paused</h2>
            <p className="text-xs text-[#CBBAA4] mb-4">
              Stage {stage.id}: {stage.name}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#1E130B] font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <Play className="h-4 w-4" />
                Resume
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="w-full min-h-[44px] rounded-xl bg-[#36281F] text-[#FBF7EC] font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Level
              </button>
              <button
                type="button"
                onClick={onExitToFortress}
                className="w-full min-h-[44px] rounded-xl border border-white/15 text-[#D6C7B2] font-semibold text-sm"
              >
                Return to Fortress
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY MODAL (Optional Rewarded Ad ONLY after Victory, never mid-level) */}
      {status === 'VICTORY' && victoryResult && (
        <div className="absolute inset-0 z-30 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#241B15] border border-amber-400/45 p-5 text-center shadow-2xl">
            <div className="flex items-center justify-center gap-2 mb-2">
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`h-7 w-7 ${
                    idx <= victoryResult.stars ? 'text-amber-400 fill-amber-400' : 'text-white/15'
                  }`}
                />
              ))}
            </div>
            <h2 className="text-xl font-extrabold text-[#FBF7EC]">Level {stage.id} Cleared!</h2>

            {victoryResult.unlocked100 && (
              <div className="mt-2 rounded-xl bg-amber-500/20 border border-amber-400/50 px-3 py-1.5 text-xs font-bold text-amber-200 inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-300" />
                Level 100 Mastered! All Weapons, Characters &amp; Enchantments Unlocked!
              </div>
            )}

            <div className="mt-3 rounded-2xl bg-[#1A130F] border border-white/10 p-3 text-xs space-y-1.5 mb-4">
              <div className="flex justify-between">
                <span className="text-[#CBBAA4]">Clear Time</span>
                <span className="font-mono tabular-nums font-bold text-sky-300 inline-flex items-center gap-1">
                  <Timer className="h-3.5 w-3.5" />
                  {formatClearTime(victoryResult.clearTimeMs)}
                  {victoryResult.isNewPersonalBest ? ' (New PB!)' : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#CBBAA4]">Coins Earned</span>
                <span className="font-mono tabular-nums font-bold text-amber-300 inline-flex items-center gap-1">
                  <Coins className="h-3.5 w-3.5" />+{victoryResult.coinsEarned}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#CBBAA4]">Rubies Earned</span>
                <span className="font-mono tabular-nums font-bold text-rose-400 inline-flex items-center gap-1">
                  <Gem className="h-3.5 w-3.5" />+{victoryResult.rubiesEarned}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#CBBAA4]">Rank XP</span>
                <span className="font-mono tabular-nums font-bold text-emerald-300 inline-flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5" />+{victoryResult.rankXpGain} XP
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {!doubleClaimed && (
                <button
                  type="button"
                  onClick={() => {
                    setDoubleClaimed(true);
                    onWatchDoubleCoinsAd(victoryResult.coinsEarned);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs inline-flex items-center justify-center gap-2"
                >
                  <Tv className="h-4 w-4" />
                  Watch Rewarded Ad for +{victoryResult.coinsEarned} Bonus Coins
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExitToFortress}
                  className="min-h-[44px] rounded-xl bg-[#36281F] text-[#FBF7EC] font-semibold text-xs"
                >
                  Fortress Hub
                </button>
                {hasNextStage ? (
                  <button
                    type="button"
                    onClick={onNextStage}
                    className="min-h-[44px] rounded-xl bg-amber-500 text-[#1E130B] font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Next Level
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="min-h-[44px] rounded-xl bg-amber-500 text-[#1E130B] font-extrabold text-xs"
                  >
                    Replay Level
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEFEAT MODAL */}
      {status === 'DEFEAT' && (
        <div className="absolute inset-0 z-30 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl bg-[#241B15] border border-red-500/40 p-5 text-center shadow-2xl">
            <h2 className="text-xl font-extrabold text-[#FBF7EC] mb-1">Wall Breached!</h2>
            <p className="text-xs text-red-300 font-semibold inline-flex items-center justify-center gap-1 mb-4">
              <TrendingDown className="h-4 w-4" />-{stage.rankXpLoss} Rank XP Lost
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleRetry}
                className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#1E130B] font-extrabold text-sm inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Retry Level
              </button>
              <button
                type="button"
                onClick={onExitToFortress}
                className="w-full min-h-[44px] rounded-xl bg-[#36281F] text-[#FBF7EC] font-semibold text-sm"
              >
                Upgrade Base &amp; Forge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Award, Cloud, Crown, Globe, Loader2, Shield, Timer, Trophy, X } from 'lucide-react';
import {
  RANKS,
  STAGES,
  computeBaseStats,
  formatClearTime,
  getRankFromXp,
} from '../data/gameCatalog';
import { fetchGlobalLeaderboard, fetchWorldRecords } from '../firebase/firebase';
import type { LeaderboardEntry, PlayerProgress, WorldRecordEntry } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface LeaderboardModalProps {
  progress: PlayerProgress;
  isSignedIn: boolean;
  onSignIn: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  progress,
  isSignedIn,
  onSignIn,
  onClose,
}: LeaderboardModalProps) {
  const [tab, setTab] = useState<'GLOBAL' | 'RECORDS' | 'TIERS'>('GLOBAL');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [worldRecords, setWorldRecords] = useState<WorldRecordEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const myRank = getRankFromXp(progress.rankXp);
  const myStats = computeBaseStats(progress.baseSlots, progress.wallUpgradeLevel);

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;
    setLoading(true);
    void Promise.all([fetchGlobalLeaderboard(), fetchWorldRecords()])
      .then(([rows, wrMap]) => {
        if (cancelled) return;
        setEntries(rows);
        const list = Object.values(wrMap).sort((a, b) => a.stageId - b.stageId);
        setWorldRecords(list);
      })
      .catch(() => {
        if (!cancelled) {
          setEntries([]);
          setWorldRecords([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isSignedIn]);

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[#211812] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#19120D] border-b border-amber-500/20 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-extrabold text-[#FBF7EC]">
                Global Rankings, World Records &amp; 20 Tiers
              </h2>
              <p className="text-[11px] text-[#CBBAA4]">
                Earned Titles display beside every commander · Compete worldwide for fastest level clear times
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Leaderboard"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#FBF7EC] flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Own Rank Card + Tabs */}
        <div className="px-4 py-3 bg-[#1B140F] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <PlayerAvatar
              avatarDataUrl={progress.avatarDataUrl}
              characterId={progress.equippedCharacter}
              accessoryId={progress.equippedAccessory}
              weaponId={progress.equippedWeapon}
              enchantmentId={progress.equippedEnchantment}
              dlcItemId={progress.equippedDlcItem}
              size={44}
              displayName={progress.displayName}
            />
            <div>
              <div className="text-sm font-extrabold text-[#FBF7EC] flex flex-wrap items-center gap-1.5">
                <span>{progress.displayName}</span>
                <span className="text-xs text-amber-300">«{progress.equippedTitle}»</span>
              </div>
              <div className="text-[11px] text-[#CBBAA4] font-mono tabular-nums">
                R{myRank.tier} {myRank.name} · {myRank.xp} XP · Power {myStats.basePower} · Lv.{progress.highestUnlockedLevel}/110
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('GLOBAL')}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                tab === 'GLOBAL' ? 'bg-amber-500 text-[#1E130B]' : 'bg-[#2C2017] text-[#E6DAC8]'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              Global Ranking
            </button>
            <button
              type="button"
              onClick={() => setTab('RECORDS')}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                tab === 'RECORDS' ? 'bg-amber-500 text-[#1E130B]' : 'bg-[#2C2017] text-[#E6DAC8]'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              World Records
            </button>
            <button
              type="button"
              onClick={() => setTab('TIERS')}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                tab === 'TIERS' ? 'bg-amber-500 text-[#1E130B]' : 'bg-[#2C2017] text-[#E6DAC8]'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              20 Rank Ladder
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'GLOBAL' && (
            <>
              {!isSignedIn ? (
                <div className="rounded-2xl bg-[#291E16] border border-amber-400/35 p-6 text-center space-y-3">
                  <Cloud className="h-9 w-9 text-amber-400 mx-auto" />
                  <h3 className="text-base font-extrabold text-[#FBF7EC]">
                    Sign In for Live Global Rankings
                  </h3>
                  <p className="text-xs text-[#CBBAA4] max-w-md mx-auto">
                    Connect Google Cloud Save to publish your Fortress Power, Avatar, Title, and compete on the live global leaderboard across all 20 Rank Tiers.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[44px] px-5 rounded-xl bg-amber-500 text-[#1E130B] font-extrabold text-xs"
                  >
                    Sign In with Google
                  </button>
                </div>
              ) : loading ? (
                <div className="py-12 text-center text-xs text-[#CBBAA4] flex flex-col items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
                  Loading Global Commanders...
                </div>
              ) : entries.length === 0 ? (
                <div className="rounded-2xl bg-[#291E16] border border-white/10 p-6 text-center text-xs text-[#CBBAA4]">
                  You are the first commander in this season! Win a level or customize your base to post your score.
                </div>
              ) : (
                <div className="space-y-2">
                  {entries.map((entry, idx) => {
                    const r = getRankFromXp(entry.rankXp);
                    const isSelf = entry.uid === progress.uid;
                    return (
                      <div
                        key={entry.uid}
                        className={`rounded-2xl px-3.5 py-2.5 border flex items-center justify-between gap-3 ${
                          isSelf
                            ? 'bg-[#36271C] border-amber-400'
                            : 'bg-[#291E16] border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 text-center font-mono font-extrabold text-sm text-amber-300 shrink-0">
                            #{idx + 1}
                          </span>
                          <PlayerAvatar
                            avatarDataUrl={entry.avatarDataUrl}
                            characterId={entry.equippedCharacter}
                            size={38}
                            displayName={entry.displayName}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#FBF7EC] truncate">
                              {entry.displayName} {isSelf ? '(You)' : ''}
                            </div>
                            <div className="text-[11px] font-bold text-amber-300 truncate">
                              «{entry.equippedTitle}» · {r.name}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                          <span
                            className="px-2 py-0.5 rounded-md text-[11px] font-extrabold text-[#140E09]"
                            style={{ backgroundColor: r.color }}
                          >
                            R{entry.rankTier}
                          </span>
                          <span className="text-emerald-300 inline-flex items-center gap-1">
                            <Shield className="h-3.5 w-3.5" />
                            {entry.basePower}
                          </span>
                          <span className="hidden sm:inline text-[#CBBAA4]">
                            Lv.{entry.highestUnlockedLevel}
                          </span>
                          <span className="font-bold text-amber-300">{entry.rankXp} XP</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'RECORDS' && (
            <>
              {!isSignedIn ? (
                <div className="rounded-2xl bg-[#291E16] border border-amber-400/35 p-6 text-center space-y-3">
                  <Globe className="h-9 w-9 text-sky-400 mx-auto" />
                  <h3 className="text-base font-extrabold text-[#FBF7EC]">
                    Sign In for Worldwide Speed Records
                  </h3>
                  <p className="text-xs text-[#CBBAA4] max-w-md mx-auto">
                    Set the fastest clear time on any of the 110 stages to claim the Worldwide World Record with your Name &amp; Title!
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[44px] px-5 rounded-xl bg-amber-500 text-[#1E130B] font-extrabold text-xs"
                  >
                    Sign In with Google
                  </button>
                </div>
              ) : loading ? (
                <div className="py-12 text-center text-xs text-[#CBBAA4] flex flex-col items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
                  Loading Worldwide Records...
                </div>
              ) : worldRecords.length === 0 ? (
                <div className="rounded-2xl bg-[#291E16] border border-white/10 p-6 text-center text-xs text-[#CBBAA4]">
                  No World Records claimed yet! Clear any Campaign level to claim the very first Worldwide Speed Record.
                </div>
              ) : (
                <div className="space-y-2">
                  {worldRecords.map((rec) => {
                    const stage = STAGES.find((s) => s.id === rec.stageId);
                    const isSelf = rec.holderUid === progress.uid;
                    return (
                      <div
                        key={rec.stageId}
                        className={`rounded-2xl px-3.5 py-2.5 border flex items-center justify-between gap-3 ${
                          isSelf
                            ? 'bg-[#2C2819] border-sky-400/70'
                            : 'bg-[#291E16] border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="px-2.5 py-1 rounded-lg bg-[#19120D] border border-amber-400/30 font-mono font-extrabold text-xs text-amber-300 shrink-0">
                            LV.{rec.stageId}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#FBF7EC] truncate">
                              {stage?.name ?? `Stage ${rec.stageId}`}
                            </div>
                            <div className="text-[11px] text-[#CBBAA4] truncate">
                              Holder:{' '}
                              <span className="font-bold text-[#FBF7EC]">
                                {rec.displayName} {isSelf ? '(You)' : ''}
                              </span>{' '}
                              <span className="text-amber-300 font-semibold">«{rec.equippedTitle}»</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 font-mono tabular-nums font-extrabold text-sm text-sky-300 shrink-0">
                          <Timer className="h-4 w-4 text-sky-400" />
                          {formatClearTime(rec.bestTimeMs)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'TIERS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {RANKS.map((rank) => {
                const isCurrent = rank.tier === myRank.tier;
                const achieved = progress.rankXp >= rank.minXp;
                return (
                  <div
                    key={rank.tier}
                    className={`rounded-xl px-3 py-2.5 border flex items-center justify-between gap-2 ${
                      isCurrent
                        ? 'bg-[#36271C] border-amber-400'
                        : achieved
                          ? 'bg-[#291E16] border-white/10'
                          : 'bg-[#19130E] border-white/5 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-7 w-9 rounded-lg flex items-center justify-center font-mono font-extrabold text-xs text-[#140E09]"
                        style={{ backgroundColor: rank.color }}
                      >
                        R{rank.tier}
                      </span>
                      <span className="text-xs font-bold text-[#FBF7EC]">{rank.name}</span>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-amber-300">
                      {rank.minXp} XP
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

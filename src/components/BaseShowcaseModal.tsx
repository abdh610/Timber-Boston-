import { useEffect, useState } from 'react';
import { Cloud, Eye, Loader2, Shield, UserCheck, UserPlus, Users, X } from 'lucide-react';
import { getRankFromXp } from '../data/gameCatalog';
import { fetchShowcaseBases } from '../firebase/firebase';
import type { AllyLink, PlayerProgress, PublicBaseSnapshot } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface BaseShowcaseModalProps {
  progress: PlayerProgress;
  isSignedIn: boolean;
  allyLinks: AllyLink[];
  onVisitBase: (base: PublicBaseSnapshot) => void;
  onSendAllyRequest: (target: {
    uid: string;
    displayName: string;
    equippedTitle: string;
  }) => Promise<void>;
  onSignIn: () => void;
  onClose: () => void;
}

export function BaseShowcaseModal({
  progress,
  isSignedIn,
  allyLinks,
  onVisitBase,
  onSendAllyRequest,
  onSignIn,
  onClose,
}: BaseShowcaseModalProps) {
  const [bases, setBases] = useState<PublicBaseSnapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;
    setLoading(true);
    void fetchShowcaseBases()
      .then((rows) => {
        if (!cancelled) setBases(rows);
      })
      .catch(() => {
        if (!cancelled) setBases([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isSignedIn]);

  const getAllyStatus = (targetUid: string): 'none' | 'pending' | 'accepted' => {
    const link = allyLinks.find((a) => a.members.includes(targetUid));
    if (!link) return 'none';
    return link.status;
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[#211812] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#19120D] border-b border-amber-500/20 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-lg font-extrabold text-[#FBF7EC]">
                Fortress Showcase · Visit Commanders
              </h2>
              <p className="text-[11px] text-[#CBBAA4]">
                Inspect custom player fortresses live on your map and invite commanders to become Allies
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Base Showcase"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#FBF7EC] flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!isSignedIn ? (
            <div className="rounded-2xl bg-[#291E16] border border-amber-400/35 p-6 text-center space-y-3">
              <Cloud className="h-9 w-9 text-amber-400 mx-auto" />
              <h3 className="text-base font-extrabold text-[#FBF7EC]">
                Sign In to Showcase &amp; Visit Player Bases
              </h3>
              <p className="text-xs text-[#CBBAA4] max-w-md mx-auto">
                Sign in with Google to publish your customized Timber Bastion, inspect other commanders&apos; layouts, and add Allies for mutual base defense.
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
              Loading Fortress Showcase...
            </div>
          ) : bases.length === 0 ? (
            <div className="rounded-2xl bg-[#291E16] border border-white/10 p-6 text-center text-xs text-[#CBBAA4]">
              No public fortresses published yet. Upgrade or save a structure in Base Builder to showcase yours first!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bases.map((base) => {
                const isSelf = base.uid === progress.uid;
                const rank = getRankFromXp(base.rankXp);
                const allyStatus = isSelf ? 'accepted' : getAllyStatus(base.uid);
                const allyBoosted = base.allyAidActiveUntil > Date.now();
                return (
                  <div
                    key={base.uid}
                    className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-3 ${
                      isSelf
                        ? 'bg-[#34251B] border-amber-400/70'
                        : 'bg-[#291E16] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <PlayerAvatar
                          avatarDataUrl={base.avatarDataUrl}
                          characterId={base.equippedCharacter}
                          accessoryId={base.equippedAccessory}
                          weaponId={base.equippedWeapon}
                          enchantmentId={base.equippedEnchantment}
                          dlcItemId={base.equippedDlcItem}
                          size={48}
                          displayName={base.displayName}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-[#FBF7EC] truncate">
                              {base.displayName} {isSelf ? '(You)' : ''}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-amber-300 truncate">
                            «{base.equippedTitle}» · {rank.name}
                          </div>
                          <div className="text-[11px] text-[#CBBAA4] font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="text-emerald-300 inline-flex items-center gap-1">
                              <Shield className="h-3 w-3" />
                              {base.basePower}
                            </span>
                            <span>Wall Lv.{base.wallUpgradeLevel}</span>
                            <span>Stage {base.highestUnlockedLevel}/110</span>
                            {allyBoosted && (
                              <span className="text-teal-300 font-bold">Ally Garrison Active</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-mono font-extrabold text-[#140E09] shrink-0"
                        style={{ backgroundColor: rank.color }}
                      >
                        R{base.rankTier}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onVisitBase(base)}
                        className="flex-1 min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1E130B] font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Visit Base
                      </button>

                      {!isSelf && (
                        <button
                          type="button"
                          disabled={allyStatus !== 'none' || busyUid === base.uid}
                          onClick={() => {
                            setBusyUid(base.uid);
                            void onSendAllyRequest({
                              uid: base.uid,
                              displayName: base.displayName,
                              equippedTitle: base.equippedTitle,
                            }).finally(() => setBusyUid(null));
                          }}
                          className={`min-h-[42px] px-3.5 rounded-xl font-extrabold text-xs inline-flex items-center justify-center gap-1.5 ${
                            allyStatus === 'accepted'
                              ? 'bg-teal-900/80 text-teal-200 border border-teal-400/40'
                              : allyStatus === 'pending'
                                ? 'bg-[#36281F] text-[#CBBAA4]'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                        >
                          {allyStatus === 'accepted' ? (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              Allied
                            </>
                          ) : allyStatus === 'pending' ? (
                            'Requested'
                          ) : (
                            <>
                              <UserPlus className="h-3.5 w-3.5" />
                              {busyUid === base.uid ? 'Sending...' : 'Add Ally'}
                            </>
                          )}
                        </button>
                      )}
                    </div>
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

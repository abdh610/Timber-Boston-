import { useState } from 'react';
import {
  Check,
  Cloud,
  Coins,
  Eye,
  Gem,
  Gift,
  HeartHandshake,
  PackageOpen,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { AllyGift, AllyLink, CrateRewardResult, PlayerProgress } from '../types/game';

interface AlliesModalProps {
  progress: PlayerProgress;
  isSignedIn: boolean;
  allyLinks: AllyLink[];
  allyGifts: AllyGift[];
  lastClaimedCrate: CrateRewardResult | null;
  onDismissCrateBanner: () => void;
  onAcceptAlly: (allyId: string) => Promise<void>;
  onRemoveAlly: (allyId: string) => Promise<void>;
  onSendGift: (
    recipientUid: string,
    recipientName: string,
    kind: AllyGift['kind'],
  ) => Promise<void>;
  onClaimGift: (gift: AllyGift) => Promise<void>;
  onOpenShowcase: () => void;
  onVisitAllyUid: (uid: string) => void;
  onSignIn: () => void;
  onClose: () => void;
}

export function AlliesModal({
  progress,
  isSignedIn,
  allyLinks,
  allyGifts,
  lastClaimedCrate,
  onDismissCrateBanner,
  onAcceptAlly,
  onRemoveAlly,
  onSendGift,
  onClaimGift,
  onOpenShowcase,
  onVisitAllyUid,
  onSignIn,
  onClose,
}: AlliesModalProps) {
  const [tab, setTab] = useState<'ALLIES' | 'INBOX'>('ALLIES');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const incomingRequests = allyLinks.filter(
    (l) => l.status === 'pending' && l.recipientUid === progress.uid,
  );
  const outgoingRequests = allyLinks.filter(
    (l) => l.status === 'pending' && l.requesterUid === progress.uid,
  );
  const acceptedAllies = allyLinks.filter((l) => l.status === 'accepted');
  const unclaimedGifts = allyGifts.filter((g) => !g.claimed);
  const aidActive = progress.allyAidActiveUntil > Date.now();

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[#211812] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#19120D] border-b border-amber-500/20 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <HeartHandshake className="h-5 w-5 text-teal-400" />
            <div>
              <h2 className="text-lg font-extrabold text-[#FBF7EC]">
                Allies, Defense Reinforcements &amp; Special Crates
              </h2>
              <p className="text-[11px] text-[#CBBAA4]">
                Team up with Commanders to garrison each other&apos;s walls (+15% HP &amp; Turret Boost) and trade gifts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Allies"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#FBF7EC] flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Status Bar + Tabs */}
        <div className="px-4 py-2.5 bg-[#1B140F] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('ALLIES')}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
                tab === 'ALLIES' ? 'bg-amber-500 text-[#1E130B]' : 'bg-[#2C2017] text-[#E6DAC8]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Allies ({acceptedAllies.length})
              {incomingRequests.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px]">
                  +{incomingRequests.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('INBOX')}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
                tab === 'INBOX' ? 'bg-amber-500 text-[#1E130B]' : 'bg-[#2C2017] text-[#E6DAC8]'
              }`}
            >
              <Gift className="h-3.5 w-3.5" />
              Gifts &amp; Crates
              {unclaimedGifts.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px]">
                  {unclaimedGifts.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {aidActive && (
              <span className="text-[11px] font-bold text-teal-300 inline-flex items-center gap-1">
                <Shield className="h-3.5 w-3.5" />
                Garrisoned by {progress.allyAidFromName || 'Ally'}
              </span>
            )}
            <button
              type="button"
              onClick={onOpenShowcase}
              className="min-h-[38px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs inline-flex items-center gap-1.5"
            >
              <Users className="h-3.5 w-3.5" />
              Find Allies in Showcase
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {lastClaimedCrate && (
            <div className="rounded-2xl bg-gradient-to-r from-[#2D1A3B] to-[#23152A] border border-amber-300/60 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                  <Sparkles className="h-5 w-5 text-amber-300" />
                </div>
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-amber-300">
                    Ally Special Crate Opened · {lastClaimedCrate.rarity}
                  </div>
                  <div className="text-sm font-extrabold text-[#FBF7EC]">{lastClaimedCrate.title}</div>
                  <div className="text-xs text-[#D6C7B2]">{lastClaimedCrate.subtitle}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissCrateBanner}
                className="min-h-[36px] px-3 rounded-xl bg-white/10 text-xs font-bold text-[#FBF7EC]"
              >
                Nice!
              </button>
            </div>
          )}

          {!isSignedIn ? (
            <div className="rounded-2xl bg-[#291E16] border border-amber-400/35 p-6 text-center space-y-3">
              <Cloud className="h-9 w-9 text-amber-400 mx-auto" />
              <h3 className="text-base font-extrabold text-[#FBF7EC]">
                Sign In to Add Allies &amp; Trade Special Crates
              </h3>
              <p className="text-xs text-[#CBBAA4] max-w-md mx-auto">
                Connect Google Cloud Save to team up with players worldwide, deploy defense reinforcements to their walls, and send Gifts &amp; Special Crates.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="min-h-[44px] px-5 rounded-xl bg-amber-500 text-[#1E130B] font-extrabold text-xs"
              >
                Sign In with Google
              </button>
            </div>
          ) : tab === 'ALLIES' ? (
            <>
              {/* Incoming Ally Invites */}
              {incomingRequests.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                    Incoming Ally Requests
                  </h3>
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-2xl bg-[#272D20] border border-emerald-400/40 p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-extrabold text-[#FBF7EC]">
                          {req.requesterName}
                        </div>
                        <div className="text-[11px] font-bold text-amber-300">
                          «{req.requesterTitle}» wants to form an Alliance
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyKey === req.id}
                          onClick={() => {
                            setBusyKey(req.id);
                            void onAcceptAlly(req.id).finally(() => setBusyKey(null));
                          }}
                          className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs inline-flex items-center gap-1"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === req.id}
                          onClick={() => {
                            setBusyKey(req.id);
                            void onRemoveAlly(req.id).finally(() => setBusyKey(null));
                          }}
                          className="min-h-[40px] px-3 rounded-xl bg-[#3A2820] text-rose-300 font-bold text-xs"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Accepted Allies */}
              {acceptedAllies.length === 0 ? (
                <div className="rounded-2xl bg-[#291E16] border border-white/10 p-6 text-center space-y-2">
                  <p className="text-sm font-bold text-[#FBF7EC]">No Allies Yet</p>
                  <p className="text-xs text-[#CBBAA4]">
                    Open Base Showcase to visit other commanders and send them an Ally invite!
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    Your Alliance Roster
                  </h3>
                  {acceptedAllies.map((ally) => {
                    const isReqSelf = ally.requesterUid === progress.uid;
                    const allyUid = isReqSelf ? ally.recipientUid : ally.requesterUid;
                    const allyName = isReqSelf ? ally.recipientName : ally.requesterName;
                    const allyTitle = isReqSelf ? ally.recipientTitle : ally.requesterTitle;

                    return (
                      <div
                        key={ally.id}
                        className="rounded-2xl bg-[#291E16] border border-white/10 p-3.5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-extrabold text-[#FBF7EC]">{allyName}</div>
                            <div className="text-[11px] font-bold text-amber-300">«{allyTitle}»</div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onVisitAllyUid(allyUid)}
                              className="min-h-[38px] px-3 rounded-xl bg-[#38291E] hover:bg-[#463325] text-[#FBF7EC] font-bold text-xs inline-flex items-center gap-1"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Visit Base
                            </button>
                            <button
                              type="button"
                              title="Remove Ally"
                              disabled={busyKey === ally.id}
                              onClick={() => {
                                setBusyKey(ally.id);
                                void onRemoveAlly(ally.id).finally(() => setBusyKey(null));
                              }}
                              className="min-h-[38px] min-w-[38px] rounded-xl bg-rose-950/70 text-rose-300 flex items-center justify-center"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Ally Support Actions */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <button
                            type="button"
                            disabled={busyKey === `${ally.id}-aid`}
                            onClick={() => {
                              setBusyKey(`${ally.id}-aid`);
                              void onSendGift(allyUid, allyName, 'defense_aid').finally(() =>
                                setBusyKey(null),
                              );
                            }}
                            className="min-h-[42px] px-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5"
                          >
                            <Shield className="h-3.5 w-3.5 shrink-0" />
                            Send Defense Aid (Free)
                          </button>

                          <button
                            type="button"
                            disabled={progress.coins < 40 || busyKey === `${ally.id}-coins`}
                            onClick={() => {
                              setBusyKey(`${ally.id}-coins`);
                              void onSendGift(allyUid, allyName, 'coins').finally(() =>
                                setBusyKey(null),
                              );
                            }}
                            className="min-h-[42px] px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:bg-[#3A2D23] disabled:text-[#8D7D6D] text-[#1E130B] font-extrabold text-[11px] inline-flex items-center justify-center gap-1.5"
                          >
                            <Coins className="h-3.5 w-3.5 shrink-0" />
                            Gift +60c (40c)
                          </button>

                          <button
                            type="button"
                            disabled={progress.rubies < 5 || busyKey === `${ally.id}-rubies`}
                            onClick={() => {
                              setBusyKey(`${ally.id}-rubies`);
                              void onSendGift(allyUid, allyName, 'rubies').finally(() =>
                                setBusyKey(null),
                              );
                            }}
                            className="min-h-[42px] px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-[#3A2229] disabled:text-[#8D7D6D] text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5"
                          >
                            <Gem className="h-3.5 w-3.5 shrink-0" />
                            Gift +6r (5r)
                          </button>

                          <button
                            type="button"
                            disabled={progress.coins < 120 || busyKey === `${ally.id}-crate`}
                            onClick={() => {
                              setBusyKey(`${ally.id}-crate`);
                              void onSendGift(allyUid, allyName, 'special_crate').finally(() =>
                                setBusyKey(null),
                              );
                            }}
                            className="min-h-[42px] px-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-[#2E2136] disabled:text-[#8D7D6D] text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5"
                          >
                            <PackageOpen className="h-3.5 w-3.5 shrink-0" />
                            Special Crate (120c)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {outgoingRequests.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#9E8E7D]">
                    Pending Sent Requests ({outgoingRequests.length})
                  </h4>
                  {outgoingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-xl bg-[#1A130E] border border-white/5 px-3 py-2 flex items-center justify-between text-xs text-[#CBBAA4]"
                    >
                      <span>Waiting for {req.recipientName} to accept</span>
                      <button
                        type="button"
                        onClick={() => void onRemoveAlly(req.id)}
                        className="text-[11px] text-rose-300 font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2.5">
              {allyGifts.length === 0 ? (
                <div className="rounded-2xl bg-[#291E16] border border-white/10 p-6 text-center text-xs text-[#CBBAA4]">
                  No gifts or special crates yet. Allies can send you Garrison Defense Aid, Coins, Rubies, and Special Crates!
                </div>
              ) : (
                allyGifts.map((gift) => {
                  const label =
                    gift.kind === 'defense_aid'
                      ? '24h Garrison Defense Aid (+15% Wall HP & Ally Guards)'
                      : gift.kind === 'special_crate'
                        ? 'Special Ally Relic Crate (Rare / Epic / Mythic Gear)'
                        : gift.kind === 'rubies'
                          ? `+${gift.amount} Rubies`
                          : `+${gift.amount} Coins`;
                  return (
                    <div
                      key={gift.id}
                      className={`rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-3 ${
                        gift.claimed
                          ? 'bg-[#19130E] border-white/5 opacity-60'
                          : 'bg-[#2C2017] border-amber-400/40'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
                          {gift.kind === 'defense_aid' ? (
                            <Shield className="h-5 w-5 text-teal-400" />
                          ) : gift.kind === 'special_crate' ? (
                            <PackageOpen className="h-5 w-5 text-purple-400" />
                          ) : gift.kind === 'rubies' ? (
                            <Gem className="h-5 w-5 text-rose-400" />
                          ) : (
                            <Coins className="h-5 w-5 text-amber-400" />
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-[#FBF7EC]">{label}</div>
                          <div className="text-[11px] text-[#CBBAA4]">
                            Sent by <span className="text-amber-300 font-bold">{gift.senderName}</span>
                          </div>
                        </div>
                      </div>

                      {gift.claimed ? (
                        <span className="text-xs font-bold text-[#8D7D6D]">Claimed</span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyKey === gift.id}
                          onClick={() => {
                            setBusyKey(gift.id);
                            void onClaimGift(gift).finally(() => setBusyKey(null));
                          }}
                          className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1E130B] font-extrabold text-xs"
                        >
                          {busyKey === gift.id ? 'Claiming...' : 'Claim'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

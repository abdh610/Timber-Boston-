import { useState } from 'react';
import { Coins, Gem, PackageOpen, Sparkles, Tv, X } from 'lucide-react';
import type { CrateRewardResult, PlayerProgress } from '../types/game';

interface StoreModalProps {
  progress: PlayerProgress;
  onOpenCrate: (tier: 'coin' | 'ruby' | 'dlc') => CrateRewardResult | null;
  onWatchStoreAd: (rewardKind: 'coins' | 'rubies' | 'crate') => void;
  onClose: () => void;
}

export function StoreModal({
  progress,
  onOpenCrate,
  onWatchStoreAd,
  onClose,
}: StoreModalProps) {
  const [lastReward, setLastReward] = useState<CrateRewardResult | null>(null);
  const [openingAnim, setOpeningAnim] = useState(false);

  const triggerCrate = (tier: 'coin' | 'ruby' | 'dlc') => {
    const result = onOpenCrate(tier);
    if (!result) return;
    setOpeningAnim(true);
    setLastReward(result);
    window.setTimeout(() => setOpeningAnim(false), 380);
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[#211812] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#19120D] border-b border-amber-500/20 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <PackageOpen className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-extrabold text-[#FBF7EC]">
                Bastion Mystery Store
              </h2>
              <p className="text-[11px] text-[#CBBAA4]">
                Open Crates for Weapons, Axe Enchantments, Heroes &amp; DLC · Watch Optional Ads here only
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-[#2B1F16] border border-amber-400/30 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-mono tabular-nums font-bold text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              {progress.coins}
            </div>
            <div className="bg-[#2B151D] border border-rose-400/35 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-mono tabular-nums font-bold text-rose-300">
              <Gem className="h-3.5 w-3.5" />
              {progress.rubies}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Store"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#FBF7EC] flex items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Crate Drop Reveal Banner */}
          {lastReward && (
            <div
              className={`rounded-2xl border p-4 flex items-center justify-between gap-4 transition-transform ${
                openingAnim ? 'scale-[0.98]' : 'scale-100'
              } ${
                lastReward.rarity === 'Mythic'
                  ? 'bg-gradient-to-r from-[#381B36] to-[#281629] border-amber-300/70'
                  : lastReward.rarity === 'Epic'
                    ? 'bg-gradient-to-r from-[#261A3A] to-[#1D152C] border-purple-400/55'
                    : 'bg-[#2C2017] border-amber-400/45'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-12 w-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                  <Sparkles className="h-6 w-6 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                    {lastReward.rarity} Drop · {lastReward.category}
                  </div>
                  <div className="text-base font-extrabold text-[#FBF7EC] truncate">
                    {lastReward.title}
                  </div>
                  <div className="text-xs text-[#D6C7B2]">{lastReward.subtitle}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastReward(null)}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 text-xs font-bold text-[#FBF7EC] shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* 3 Mystery Crates */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#CBBAA4] mb-2.5">
              Mystery Crates
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Coin Crate */}
              <div className="rounded-2xl bg-[#2A1E16] border border-amber-400/30 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-amber-300 uppercase">Timber Supply Crate</div>
                  <h4 className="text-base font-extrabold text-[#FBF7EC] mt-0.5">Coin Mystery Crate</h4>
                  <p className="text-xs text-[#CBBAA4] mt-1">
                    Drops Random Weapons, Axe Enchantments, Accessories, or +12 Rubies.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.coins < 140}
                  onClick={() => triggerCrate('coin')}
                  className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-[#3A2D23] disabled:text-[#8D7D6D] text-[#1E130B] font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Coins className="h-4 w-4" />
                  Open · 140 Coins
                </button>
              </div>

              {/* Ruby Crate */}
              <div className="rounded-2xl bg-[#2B1721] border border-rose-400/40 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-rose-300 uppercase">Crystal Arsenal</div>
                  <h4 className="text-base font-extrabold text-[#FBF7EC] mt-0.5">Ruby Relic Crate</h4>
                  <p className="text-xs text-[#CBBAA4] mt-1">
                    High odds for Epic/Mythic Weapons, Elemental Enchantments &amp; Heroes.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.rubies < 18}
                  onClick={() => triggerCrate('ruby')}
                  className="w-full min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-[#3A2229] disabled:text-[#8D7D6D] text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Gem className="h-4 w-4" />
                  Open · 18 Rubies
                </button>
              </div>

              {/* Mythic DLC Crate */}
              <div className="rounded-2xl bg-gradient-to-b from-[#311A3B] to-[#23142B] border border-purple-400/50 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-purple-300 uppercase">Collector Vault</div>
                  <h4 className="text-base font-extrabold text-[#FBF7EC] mt-0.5">Mythic DLC Crate</h4>
                  <p className="text-xs text-[#D6C7B2] mt-1">
                    Guaranteed DLC Fortress Packs &amp; Sovereign Mythic Timberbane drops.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.rubies < 45}
                  onClick={() => triggerCrate('dlc')}
                  className="w-full min-h-[46px] rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-[#2F2138] disabled:text-[#8D7D6D] text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="h-4 w-4" />
                  Open · 45 Rubies
                </button>
              </div>
            </div>
          </div>

          {/* Opt-In Rewarded Ad Center (Strictly never mid-level or mid-PvP) */}
          <div className="rounded-2xl bg-[#19131C] border border-indigo-400/35 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#FBF7EC] inline-flex items-center gap-2">
                  <Tv className="h-4 w-4 text-indigo-400" />
                  Optional Rewarded Sponsor Chests
                </h3>
                <p className="text-[11px] text-[#CBBAA4]">
                  No ads ever appear inside levels or live PvP base battles. Watch here only if you want bonus loot.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => onWatchStoreAd('coins')}
                className="min-h-[46px] rounded-xl bg-indigo-600/90 hover:bg-indigo-500 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 px-3"
              >
                <Tv className="h-4 w-4" />
                Watch Ad → +80 Coins
              </button>
              <button
                type="button"
                onClick={() => onWatchStoreAd('rubies')}
                className="min-h-[46px] rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 px-3"
              >
                <Tv className="h-4 w-4" />
                Watch Ad → +20 Rubies
              </button>
              <button
                type="button"
                onClick={() => onWatchStoreAd('crate')}
                className="min-h-[46px] rounded-xl bg-amber-600/90 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 px-3"
              >
                <Tv className="h-4 w-4" />
                Watch Ad → Free Coin Crate
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

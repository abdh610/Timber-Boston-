import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Tv, X } from 'lucide-react';
import { AD_UNIT_PLACEMENTS, hasNativeAdMob, triggerNativeRewardedAd } from '../services/adService';

interface RewardedAdOverlayProps {
  rewardLabel: string;
  onClaimReward: () => void;
  onCancel: () => void;
}

export function RewardedAdOverlay({
  rewardLabel,
  onClaimReward,
  onCancel,
}: RewardedAdOverlayProps) {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [nativeStatus, setNativeStatus] = useState<'checking' | 'web_sim' | 'claimed'>('checking');
  const onClaimRef = useRef(onClaimReward);
  onClaimRef.current = onClaimReward;

  useEffect(() => {
    let mounted = true;
    const runNativeIfAvailable = async () => {
      if (hasNativeAdMob()) {
        const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
        const unitId = isIos
          ? AD_UNIT_PLACEMENTS.iosRewarded
          : AD_UNIT_PLACEMENTS.androidRewarded;
        const ok = await triggerNativeRewardedAd(unitId);
        if (!mounted) return;
        if (ok) {
          setNativeStatus('claimed');
          onClaimRef.current();
          return;
        }
      }
      if (mounted) setNativeStatus('web_sim');
    };
    void runNativeIfAvailable();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (nativeStatus !== 'web_sim') return;
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [nativeStatus, secondsLeft]);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#1D1622] border border-indigo-400/45 p-5 text-center shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-300 inline-flex items-center gap-1.5">
            <Tv className="h-4 w-4" />
            Optional Rewarded Ad
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel Ad"
            className="min-h-[36px] min-w-[36px] rounded-xl bg-white/10 text-[#FBF7EC] flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-indigo-950 to-[#140F1A] border border-white/10 p-5 space-y-2">
          <div className="text-xs text-indigo-200">Reward Waiting:</div>
          <div className="text-lg font-extrabold text-amber-300">{rewardLabel}</div>
          {secondsLeft > 0 ? (
            <div className="text-xs font-mono text-[#CBBAA4] pt-2">
              Sponsor preview completing in {secondsLeft}s...
            </div>
          ) : (
            <div className="text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5 pt-2">
              <CheckCircle2 className="h-4 w-4" />
              Reward Ready!
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={secondsLeft > 0}
          onClick={onClaimReward}
          className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#2F2736] disabled:text-[#8D7D6D] text-[#0E1E14] font-extrabold text-sm"
        >
          {secondsLeft > 0 ? `Please wait (${secondsLeft}s)` : `Claim ${rewardLabel}`}
        </button>
      </div>
    </div>
  );
}

export type AdRewardKind = 'coins' | 'rubies' | 'crate' | 'double_victory';

interface CapacitorAdMobBridge {
  prepareRewardVideoAd?: (opts: { adId: string }) => Promise<void>;
  showRewardVideoAd?: () => Promise<{ type: string; amount: number }>;
}

export function hasNativeAdMob(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { Plugins?: { AdMob?: CapacitorAdMobBridge } } })
    .Capacitor;
  return Boolean(cap?.Plugins?.AdMob?.showRewardVideoAd);
}

export async function triggerNativeRewardedAd(adUnitId: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { Plugins?: { AdMob?: CapacitorAdMobBridge } } })
    .Capacitor;
  const admob = cap?.Plugins?.AdMob;
  if (!admob?.prepareRewardVideoAd || !admob?.showRewardVideoAd) return false;
  try {
    await admob.prepareRewardVideoAd({ adId: adUnitId });
    await admob.showRewardVideoAd();
    return true;
  } catch {
    return false;
  }
}

export const AD_UNIT_PLACEMENTS = {
  androidRewarded:
    (import.meta.env.VITE_ADMOB_ANDROID_REWARDED_ID as string | undefined)?.trim() ||
    'ca-app-pub-3940256099942544/5224354917',
  iosRewarded:
    (import.meta.env.VITE_ADMOB_IOS_REWARDED_ID as string | undefined)?.trim() ||
    'ca-app-pub-3940256099942544/1712485313',
};

import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-transform active:scale-95"
      >
        <Download className="h-3.5 w-3.5" />
        Install App
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="min-h-[40px] px-2.5 rounded-xl bg-[#2A2018] border border-amber-400/25 text-[#FBF7EC] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-transform"
      >
        <Smartphone className="h-3.5 w-3.5 text-amber-300" />
        <span className="hidden sm:inline">{isIOS ? 'iOS Install' : 'Mobile App'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#231A14] border border-amber-400/35 p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold text-[#FBF7EC]">
                Install on iPhone &amp; Android
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 text-[#FBF7EC] flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-[#D6C7B2] leading-relaxed">
              <p>
                <strong className="text-[#FBF7EC]">iPhone / iPad (Safari):</strong> Tap the{' '}
                <strong className="text-amber-300">Share</strong> button, then tap{' '}
                <strong className="text-amber-300">Add to Home Screen</strong> to launch fullscreen in landscape.
              </p>
              <p>
                <strong className="text-[#FBF7EC]">Android (Chrome):</strong> Tap the browser menu
                and choose <strong className="text-amber-300">Install App</strong>, or compile the included Capacitor project for Google Play &amp; App Store.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 rounded-xl bg-amber-600 text-white px-3 py-1.5 text-xs font-bold inline-flex items-center gap-2 shadow-lg">
      <WifiOff className="h-3.5 w-3.5" />
      Offline Mode — Campaign Ready
    </div>
  );
}

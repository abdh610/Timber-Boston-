import { useEffect, useState } from 'react';
import { Cloud, LogIn, LogOut, Play, ShieldCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import { PWAInstallButton } from './PWABadges';

interface TitleScreenProps {
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onEnterGame: () => void;
}

export function TitleScreen({
  user,
  authBusy,
  authError,
  onGoogleSignIn,
  onSignOut,
  onEnterGame,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onEnterGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEnterGame]);

  return (
    <div className="h-dvh w-full relative overflow-hidden bg-[#132217] flex flex-col justify-between p-5 sm:p-8">
      {!imgFailed ? (
        <img
          src="/src/assets/images/landscape_fortress_hero_1797429737516.jpg"
          alt="Timber Bastion isometric woodland fortress"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#689B3C] via-[#3A642E] to-[#1A2E1B]" />
      )}

      {/* Measured contrast scrims leaving center fortress art crisp */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/25 to-black/45 pointer-events-none" />

      {/* Top Row: Title Lockup (Left) + PWA Install (Right) */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <svg
          viewBox="0 0 360 110"
          className="w-full max-w-[320px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.7)]"
          aria-label="Timber Bastion"
        >
          <path
            d="M 18 18 L 56 18 L 56 44 C 56 58, 37 68, 37 68 C 37 68, 18 58, 18 44 Z"
            fill="#92400E"
            stroke="#2DD4BF"
            strokeWidth="3.5"
          />
          <polygon points="37,24 46,35 37,48 28,35" fill="#E11D48" stroke="#FFE4E6" strokeWidth="1.8" />
          <text
            x="72"
            y="48"
            fill="#FBF7EC"
            stroke="#1A120B"
            strokeWidth="6"
            paintOrder="stroke"
            style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '38px' }}
          >
            TIMBER
          </text>
          <text
            x="72"
            y="86"
            fill="#FBBF24"
            stroke="#1A120B"
            strokeWidth="6"
            paintOrder="stroke"
            style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '34px', letterSpacing: '0.04em' }}
          >
            BASTION
          </text>
        </svg>

        <PWAInstallButton />
      </div>

      {/* Bottom Left Control Cluster */}
      <div className="relative z-10 max-w-sm flex flex-col gap-2.5">
        {user ? (
          <div className="rounded-2xl bg-[#1D1510]/90 border border-emerald-400/40 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#FBF7EC] truncate">
                  {user.displayName || 'Woodcutter'}
                </div>
                <div className="text-[11px] text-emerald-300">Cloud Save &amp; Global Rank Active</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#FBF7EC] inline-flex items-center gap-1.5 shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={authBusy}
            onClick={onGoogleSignIn}
            className="w-full min-h-[46px] rounded-2xl bg-[#241B15]/95 hover:bg-[#31241C] border border-amber-400/40 text-[#FBF7EC] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
          >
            <LogIn className="h-4 w-4 text-amber-400" />
            {authBusy ? 'Connecting Cloud Save...' : 'Sign In with Google (Cloud Save & Global Rank)'}
          </button>
        )}

        {authError && (
          <div className="rounded-xl bg-red-950/90 border border-red-400/40 px-3 py-1.5 text-xs text-red-200">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={onEnterGame}
          className="w-full min-h-[52px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-[#1E130B] font-extrabold text-base inline-flex items-center justify-center gap-2 shadow-xl active:scale-[0.98] transition-transform"
        >
          <Play className="h-5 w-5 fill-[#1E130B]" />
          {user ? 'Enter Fortress' : 'Play Now'}
        </button>

        {!user && (
          <p className="text-[11px] text-[#E6DAC8] inline-flex items-center gap-1.5">
            <Cloud className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            Sign in with Google to save your base, rubies, and global rank across devices.
          </p>
        )}

        <p className="text-[11px] text-[#E6DAC8]/90 font-medium">
          Hold Chop · Tap Build Wall &amp; Turrets · Tap Launch Logs · Space / B / F
        </p>
      </div>
    </div>
  );
}

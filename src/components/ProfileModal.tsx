import { useRef, useState, type ChangeEvent } from 'react';
import { Award, Check, Crown, ImagePlus, Lock, RotateCcw, Shield, Skull, Sparkles, Upload, X } from 'lucide-react';
import {
  ALL_TITLES,
  BODY_ASSET_GALLERY,
  computeBaseStats,
  getRankFromXp,
} from '../data/gameCatalog';
import type { PlayerProgress } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface ProfileModalProps {
  progress: PlayerProgress;
  onSaveProfile: (displayName: string, avatarDataUrl: string, equippedTitle: string) => void;
  onClose: () => void;
}

async function compressImageFileToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode selected image.'));
      el.src = objectUrl;
    });

    for (const dim of [96, 64]) {
      const canvas = document.createElement('canvas');
      canvas.width = dim;
      canvas.height = dim;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');

      const minDim = Math.min(img.width, img.height);
      const sx = Math.max(0, (img.width - minDim) / 2);
      const sy = Math.max(0, (img.height - minDim) / 2);
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, dim, dim);

      for (const q of [0.8, 0.65, 0.48, 0.35]) {
        const dataUrl = canvas.toDataURL('image/jpeg', q);
        if (dataUrl.length <= 44000) return dataUrl;
      }
    }
    throw new Error('Image is still too large after compression.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ProfileModal({ progress, onSaveProfile, onClose }: ProfileModalProps) {
  const [tab, setTab] = useState<'PROFILE' | 'BESTIARY'>('PROFILE');
  const [draftName, setDraftName] = useState(progress.displayName);
  const [draftAvatar, setDraftAvatar] = useState(progress.avatarDataUrl);
  const [draftTitle, setDraftTitle] = useState(progress.equippedTitle);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const rankInfo = getRankFromXp(progress.rankXp);
  const baseStats = computeBaseStats(progress.baseSlots, progress.wallUpgradeLevel);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please pick a PNG, JPG, or WEBP image.');
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setDraftAvatar(compressed);
    } catch {
      setUploadError('Could not process that image file.');
    }
  };

  const handleCommit = () => {
    const cleanName = draftName.trim().slice(0, 64) || 'Woodcutter';
    onSaveProfile(cleanName, draftAvatar, draftTitle);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const milestoneTitles = ALL_TITLES.filter((t) => t.category === 'Milestone');
  const rankTitles = ALL_TITLES.filter((t) => t.category === 'Rank');

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[#211812] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#19120D] border-b border-amber-500/20 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <Award className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-extrabold text-[#FBF7EC]">
                Commander Profile, Titles &amp; Bestiary
              </h2>
              <p className="text-[11px] text-[#CBBAA4]">
                Upload your own portrait, equip Level &amp; Rank titles, and inspect character &amp; enemy body assets
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Profile"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#FBF7EC] flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="px-4 py-2 bg-[#1B140F] border-b border-white/10 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('PROFILE')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
              tab === 'PROFILE' ? 'bg-amber-500 text-[#1E130B]' : 'bg-[#2C2017] text-[#E6DAC8]'
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            Profile &amp; Titles
          </button>
          <button
            type="button"
            onClick={() => setTab('BESTIARY')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
              tab === 'BESTIARY' ? 'bg-amber-500 text-[#1E130B]' : 'bg-[#2C2017] text-[#E6DAC8]'
            }`}
          >
            <Skull className="h-3.5 w-3.5" />
            Hero, Boss &amp; Enemy Body Assets
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {tab === 'PROFILE' && (
            <>
              {/* Identity Card & Custom Avatar Upload */}
              <div className="rounded-2xl bg-[#2A1F17] border border-amber-400/25 p-4 flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <PlayerAvatar
                    avatarDataUrl={draftAvatar}
                    characterId={progress.equippedCharacter}
                    accessoryId={progress.equippedAccessory}
                    weaponId={progress.equippedWeapon}
                    enchantmentId={progress.equippedEnchantment}
                    dlcItemId={progress.equippedDlcItem}
                    size={88}
                    displayName={draftName}
                    className="border-2 border-amber-400/60"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[36px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1E130B] font-extrabold text-xs inline-flex items-center gap-1.5"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Upload Photo
                    </button>
                    {draftAvatar && (
                      <button
                        type="button"
                        onClick={() => setDraftAvatar('')}
                        title="Use Hero Portrait"
                        className="min-h-[36px] px-2.5 rounded-xl bg-[#3A2A1E] text-[#E6DAC8] text-xs font-bold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {uploadError && <p className="text-[11px] text-rose-400">{uploadError}</p>}
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Live Profile Badge Preview
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-[#FBF7EC]">
                          {draftName.trim() || 'Woodcutter'}
                        </span>
                        <span className="text-xs font-extrabold text-amber-300">
                          · «{draftTitle}»
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                      <span
                        className="px-2 py-0.5 rounded-lg font-extrabold text-[#140E09]"
                        style={{ backgroundColor: rankInfo.color }}
                      >
                        R{rankInfo.tier}/20
                      </span>
                      <span className="text-emerald-300 inline-flex items-center gap-1 font-bold">
                        <Shield className="h-3.5 w-3.5" />
                        {baseStats.basePower}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="commander-name-input"
                      className="block text-[11px] font-bold text-[#CBBAA4] mb-1"
                    >
                      Commander Name
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="commander-name-input"
                        type="text"
                        maxLength={40}
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        placeholder="Enter commander name"
                        className="flex-1 min-h-[44px] rounded-xl bg-[#19120D] border border-amber-400/30 px-3 text-sm font-bold text-[#FBF7EC] focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={handleCommit}
                        className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
                      >
                        {savedNotice ? (
                          <>
                            <Check className="h-4 w-4" />
                            Saved!
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4" />
                            Save Profile &amp; Title
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Milestone Level Titles (10 Level .. 110 Level) */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-300 mb-2">
                  Milestone Level Titles (Every 10 Levels Cleared)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {milestoneTitles.map((t) => {
                    const unlocked = progress.unlockedTitles.includes(t.id);
                    const selected = draftTitle === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          setDraftTitle(t.id);
                          onSaveProfile(
                            draftName.trim().slice(0, 64) || 'Woodcutter',
                            draftAvatar,
                            t.id,
                          );
                        }}
                        className={`min-h-[58px] rounded-xl p-2.5 border text-left transition-all flex flex-col justify-between ${
                          selected
                            ? 'bg-[#38281B] border-amber-400 ring-2 ring-amber-400/35'
                            : unlocked
                              ? 'bg-[#291E16] border-white/10 hover:border-amber-400/40'
                              : 'bg-[#18120E] border-white/5 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold" style={{ color: unlocked ? t.color : '#8D7D6D' }}>
                            {t.label}
                          </span>
                          {selected ? (
                            <Check className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                          ) : !unlocked ? (
                            <Lock className="h-3.5 w-3.5 text-[#8D7D6D] shrink-0" />
                          ) : null}
                        </div>
                        <span className="text-[10px] text-[#CBBAA4]">{t.requirementText}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rank Ladder Titles */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
                  Rank Ladder Titles (All 20 Ranks)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {rankTitles.map((t) => {
                    const unlocked = progress.unlockedTitles.includes(t.id);
                    const selected = draftTitle === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          setDraftTitle(t.id);
                          onSaveProfile(
                            draftName.trim().slice(0, 64) || 'Woodcutter',
                            draftAvatar,
                            t.id,
                          );
                        }}
                        className={`min-h-[58px] rounded-xl p-2.5 border text-left transition-all flex flex-col justify-between ${
                          selected
                            ? 'bg-[#38281B] border-amber-400 ring-2 ring-amber-400/35'
                            : unlocked
                              ? 'bg-[#291E16] border-white/10 hover:border-amber-400/40'
                              : 'bg-[#18120E] border-white/5 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold truncate" style={{ color: unlocked ? t.color : '#8D7D6D' }}>
                            {t.label}
                          </span>
                          {selected ? (
                            <Check className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                          ) : !unlocked ? (
                            <Lock className="h-3.5 w-3.5 text-[#8D7D6D] shrink-0" />
                          ) : null}
                        </div>
                        <span className="text-[10px] text-[#CBBAA4]">{t.requirementText}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'BESTIARY' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BODY_ASSET_GALLERY.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#291E16] border border-amber-400/25 overflow-hidden flex flex-col"
                  >
                    <div className="aspect-square bg-[#18120E] overflow-hidden">
                      <img
                        src={item.src}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3">
                      <div className="text-sm font-extrabold text-[#FBF7EC] flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                        {item.title}
                      </div>
                      <p className="text-xs text-[#CBBAA4] mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#19120D] border border-white/10 p-3.5 text-xs text-[#D6C7B2] space-y-1.5">
                <div className="font-extrabold text-amber-300">
                  Full Articulated Battle Bodies Active In-Game
                </div>
                <p>
                  Every Hero (Rowan, Bram, Mira, Thorn, Freya), Small &amp; Big Zombie, Bone-Armored Skeleton, Phantom Ghost, Crimson Bat-Winged Vampire, Boss Overlord (every 10 levels), and Dragon Breath Wyrm (Levels 91–110) renders with articulated limbs, armor, weapons, capes, and animations on the live battlefield.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

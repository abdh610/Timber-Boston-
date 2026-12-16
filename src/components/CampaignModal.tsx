import { useMemo, useState } from 'react';
import {
  Coins,
  Flame,
  Gem,
  Globe,
  Lock,
  Play,
  Shield,
  Skull,
  Sparkles,
  Star,
  Timer,
  TrendingUp,
  X,
} from 'lucide-react';
import { STAGES, formatClearTime } from '../data/gameCatalog';
import type { PlayerProgress, StageConfig, WorldRecordEntry } from '../types/game';

interface CampaignModalProps {
  progress: PlayerProgress;
  worldRecords: Record<number, WorldRecordEntry>;
  onStartStage: (stage: StageConfig) => void;
  onClose: () => void;
}

const CHAPTER_COUNT = 11;

export function CampaignModal({
  progress,
  worldRecords,
  onStartStage,
  onClose,
}: CampaignModalProps) {
  const defaultChapter = Math.min(
    CHAPTER_COUNT - 1,
    Math.floor((progress.highestUnlockedLevel - 1) / 10),
  );
  const [chapterIdx, setChapterIdx] = useState(defaultChapter);
  const [selectedStageId, setSelectedStageId] = useState(progress.highestUnlockedLevel);

  const chapterStages = useMemo(
    () => STAGES.slice(chapterIdx * 10, chapterIdx * 10 + 10),
    [chapterIdx],
  );

  const selectedStage = STAGES.find((s) => s.id === selectedStageId) ?? chapterStages[0];
  const isSelectedUnlocked = selectedStage.id <= progress.highestUnlockedLevel;
  const selectedPbMs = progress.levelBestTimesMs[String(selectedStage.id)] ?? 0;
  const selectedWr = worldRecords[selectedStage.id];

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[#211812] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#19120D] border-b border-amber-500/20 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-lg font-extrabold text-[#FBF7EC] flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-400" />
              Campaign Siege · 110 Levels
            </h2>
            <p className="text-[11px] text-[#CBBAA4]">
              Boss every 10 levels · Clear Level 100 to unlock all gear · Worldwide Speed Records tracked per stage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Campaign"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#FBF7EC] flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Chapter Tabs (11 Chapters of 10 levels) */}
        <div className="px-3 py-2 bg-[#1B140F] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {Array.from({ length: CHAPTER_COUNT }, (_, idx) => {
            const startLv = idx * 10 + 1;
            const endLv = idx * 10 + 10;
            const active = chapterIdx === idx;
            const locked = startLv > progress.highestUnlockedLevel;
            const isDragonChapter = idx >= 9;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setChapterIdx(idx);
                  const first = STAGES[idx * 10];
                  if (first) setSelectedStageId(first.id);
                }}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                  active
                    ? isDragonChapter
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-500 text-[#1E130B]'
                    : locked
                      ? 'bg-[#2A2019]/70 text-[#8D7D6D]'
                      : 'bg-[#2E231B] text-[#E6DAC8] hover:bg-[#3A2C22]'
                }`}
              >
                {isDragonChapter && <Flame className="h-3.5 w-3.5" />}
                <span>
                  Lv.{startLv}–{endLv}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Split Landscape Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left: 10 Stage Tiles */}
          <div className="md:col-span-7 p-3 sm:p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-2 gap-2.5 content-start">
            {chapterStages.map((stage) => {
              const unlocked = stage.id <= progress.highestUnlockedLevel;
              const stars = progress.levelStars[String(stage.id)] ?? 0;
              const pbMs = progress.levelBestTimesMs[String(stage.id)] ?? 0;
              const isSelected = stage.id === selectedStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setSelectedStageId(stage.id)}
                  className={`text-left rounded-2xl p-3 border transition-all flex flex-col justify-between gap-2 min-h-[84px] ${
                    isSelected
                      ? 'bg-[#36271C] border-amber-400 ring-2 ring-amber-400/35'
                      : unlocked
                        ? stage.isBoss
                          ? 'bg-[#33191A] border-rose-500/45 hover:border-rose-400'
                          : 'bg-[#2A1F17] border-white/10 hover:border-amber-400/40'
                        : 'bg-[#19130E] border-white/5 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-xs font-mono font-extrabold ${
                            stage.isBoss ? 'text-rose-400' : 'text-amber-300'
                          }`}
                        >
                          LV.{stage.id}
                        </span>
                        {stage.isBoss && <Skull className="h-3.5 w-3.5 text-rose-400 shrink-0" />}
                        {stage.id === 100 && (
                          <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs font-bold text-[#FBF7EC] truncate mt-0.5">
                        {stage.name}
                      </div>
                    </div>

                    {!unlocked ? (
                      <Lock className="h-4 w-4 text-[#8D7D6D] shrink-0" />
                    ) : (
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3].map((idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx <= stars
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-white/15'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#CBBAA4]">
                    <span>{pbMs > 0 ? `PB ${formatClearTime(pbMs)}` : `${stage.waves.length} Waves`}</span>
                    <span className="font-mono tabular-nums text-amber-300">
                      +{stage.rewardCoins}c · +{stage.rewardRubies}r
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Selected Level Briefing */}
          <div className="md:col-span-5 bg-[#19120D] border-t md:border-t-0 md:border-l border-white/10 p-4 flex flex-col justify-between gap-3 overflow-y-auto">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  {selectedStage.chapterName}
                </span>
                {selectedStage.isBoss && (
                  <span className="text-[11px] font-extrabold text-rose-300 inline-flex items-center gap-1">
                    <Skull className="h-3.5 w-3.5" />
                    Boss Encounter
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-[#FBF7EC]">
                  Level {selectedStage.id}: {selectedStage.name}
                </h3>
                <p className="text-xs text-[#CBBAA4] mt-1 leading-relaxed">
                  {selectedStage.description}
                </p>
              </div>

              {selectedStage.id === 100 && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 p-2.5 text-xs text-amber-200 font-semibold flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    Grand Milestone: Defeating the Elder Sovereign Dragon on Level 100 unlocks ALL Weapons, Characters, Accessories &amp; Axe Enchantments!
                  </span>
                </div>
              )}

              {selectedStage.id >= 91 && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-2.5 text-xs text-rose-200 font-semibold flex items-start gap-2">
                  <Flame className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    Dragon Territory: Ember, Frost &amp; Obsidian Dragons unleash Dragon Breath from the skies! Upgrade Dragon-Bane Flak &amp; Palisades.
                  </span>
                </div>
              )}

              <div className="rounded-2xl bg-[#241A13] border border-white/10 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#CBBAA4]">Victory Coins</span>
                  <span className="font-mono tabular-nums font-bold text-amber-300 inline-flex items-center gap-1">
                    <Coins className="h-3.5 w-3.5" />+{selectedStage.rewardCoins}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#CBBAA4]">Victory Rubies</span>
                  <span className="font-mono tabular-nums font-bold text-rose-400 inline-flex items-center gap-1">
                    <Gem className="h-3.5 w-3.5" />+{selectedStage.rewardRubies}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#CBBAA4]">Rank XP (Win / Loss)</span>
                  <span className="font-mono tabular-nums font-bold inline-flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">+{selectedStage.rankXpWin}</span>
                    <span className="text-[#8D7D6D]">/</span>
                    <span className="text-red-300">-{selectedStage.rankXpLoss}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-[#CBBAA4] inline-flex items-center gap-1">
                    <Timer className="h-3.5 w-3.5 text-sky-400" />
                    Your Fastest Time
                  </span>
                  <span className="font-mono tabular-nums font-bold text-sky-300">
                    {selectedPbMs > 0 ? formatClearTime(selectedPbMs) : 'Not cleared yet'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#CBBAA4] inline-flex items-center gap-1 shrink-0">
                    <Globe className="h-3.5 w-3.5 text-amber-400" />
                    World Record
                  </span>
                  <span className="font-mono tabular-nums font-bold text-amber-300 text-right truncate">
                    {selectedWr
                      ? `${formatClearTime(selectedWr.bestTimeMs)} · ${selectedWr.displayName}`
                      : 'Unclaimed'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!isSelectedUnlocked}
              onClick={() => onStartStage(selectedStage)}
              className={`w-full min-h-[50px] rounded-2xl font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-xl transition-transform ${
                isSelectedUnlocked
                  ? 'bg-amber-500 hover:bg-amber-400 text-[#1E130B] active:scale-[0.98]'
                  : 'bg-[#2E231B] text-[#8D7D6D] cursor-not-allowed'
              }`}
            >
              {isSelectedUnlocked ? (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  Launch Level {selectedStage.id}
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Clear Level {selectedStage.id - 1} First
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  Axe,
  ChevronLeft,
  ChevronRight,
  Flame,
  Hammer,
  HeartHandshake,
  HelpCircle,
  PackageOpen,
  Shield,
  Timer,
  Wrench,
  X,
} from 'lucide-react';

interface TutorialOverlayProps {
  onComplete: () => void;
}

const STEPS = [
  {
    title: '1. Chop Timber in Battle (HOLD CHOP)',
    badge: 'Core Economy',
    icon: Axe,
    color: 'text-amber-400',
    description:
      'During battle, press and hold the left-thumb HOLD CHOP button (or hold Spacebar / J on keyboard) to swing your battle axe. Pine, Oak, and Ironwood logs roll toward your Hero — higher Axe levels & Cutting Speed slice timber much faster.',
    tip: 'Tip: Enchanting your axe with Fortune Cleave grants +35% bonus Coins from every log and enemy!',
  },
  {
    title: '2. Build & Repair Palisade Walls (TAP BUILD)',
    badge: 'Fortress Defense',
    icon: Hammer,
    color: 'text-emerald-400',
    description:
      'Tap TAP BUILD (or press K / B) whenever you have 4 Wood to reinforce your Palisade Wall and repair battle damage. Every few builds advances your Wall Tier up to Citadel Stone, unlocking mounted archers and cannon towers!',
    tip: 'Tip: Hire Bram (+20% Wall HP) or upgrade Wall Fortifications in Hero & Forge for boss waves.',
  },
  {
    title: '3. Fire & Aim the Siege Catapult (TAP LAUNCH)',
    badge: 'Siege Combat',
    icon: Flame,
    color: 'text-orange-400',
    description:
      'Spend 5 Wood with TAP LAUNCH (or tap anywhere directly on the battlefield!) to lob explosive timber logs right onto Zombies, Skeletons, Ghosts, Vampires, Boss Overlords, or airborne Dragons in Levels 91–110.',
    tip: 'Tip: Tapping the canvas aims your catapult shot precisely where enemies cluster!',
  },
  {
    title: '4. Customize Your Base Like Clash of Clans',
    badge: 'Base Builder',
    icon: Wrench,
    color: 'text-rose-400',
    description:
      'In the Fortress Hub, tap any structure plot or click Base Builder to upgrade buildings with Rubies, swap slots into Ballista Towers, Stone Mortars, Repeater Crossbows, Arcane Tesla Spires, Auto-Catapults, or Dragon-Bane Flak, and move buildings across the courtyard!',
    tip: 'Tip: Dragon-Bane Flak & Arcane Tesla Spires melt flying Dragons & Vampires automatically during sieges.',
  },
  {
    title: '5. Store Crates, Enchantments & Ad Promise',
    badge: 'Gear & Store',
    icon: PackageOpen,
    color: 'text-purple-400',
    description:
      'Open the top STORE for Coin, Ruby, and Mythic DLC Mystery Crates. Upgrade Axe Power, Cut Speed & Build Speed in Hero & Forge. Optional rewarded ads are strictly limited to the Store or after Victory — never mid-level or in PvP Base Raids.',
    tip: 'Tip: Clearing Level 100 defeats the Elder Sovereign Dragon and unlocks ALL Weapons, Heroes, Accessories & Enchantments!',
  },
  {
    title: '6. Worldwide World Records & 20 Rank Tiers',
    badge: 'Global Speedrun',
    icon: Timer,
    color: 'text-sky-400',
    description:
      'Every level records your exact clear time against the Worldwide World Record! Winning levels and Live PvP Base Raids earns Rank XP across 20 Rank Tiers — while losing deducts Rank XP and can degrade your tier.',
    tip: 'Tip: Check Global Rankings or Campaign Level Info to see who currently holds each stage World Record!',
  },
  {
    title: '7. Profile Photos, Titles, Showcase & Allies',
    badge: 'Social & Alliance',
    icon: HeartHandshake,
    color: 'text-teal-400',
    description:
      'Tap your top-left Profile card to upload your own portrait image and equip Milestone titles ("10 Level" to "110 Level") or Rank titles. Visit other commanders in Base Showcase, add Allies, send Special Crates, and deploy 24h Garrison Defense Aid to reinforce each other’s bases!',
    tip: 'Active Ally Aid deploys patrolling Allied Defenders into your Hub and adds +15% Wall HP & turret fire boost in battle!',
  },
] as const;

export function TutorialOverlay({ onComplete }: TutorialOverlayProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const step = STEPS[stepIdx];
  const Icon = step.icon;
  const isLast = stepIdx === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-3xl bg-[#211812] border-2 border-amber-400/50 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 bg-[#19120D] border-b border-amber-500/20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-amber-400" />
            <span className="text-sm font-extrabold text-[#FBF7EC]">
              Commander Field Guide · Step {stepIdx + 1}/{STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onComplete}
            aria-label="Skip Tutorial"
            className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-[#E6DAC8] inline-flex items-center gap-1"
          >
            Skip
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Progress Dots */}
        <div className="px-4 pt-3 flex items-center gap-1.5">
          {STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Go to step ${idx + 1}`}
              className={`h-2 flex-1 rounded-full transition-colors ${
                idx === stepIdx
                  ? 'bg-amber-400'
                  : idx < stepIdx
                    ? 'bg-emerald-500/80'
                    : 'bg-white/15'
              }`}
            />
          ))}
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="h-14 w-14 rounded-2xl bg-[#2F2218] border border-amber-400/35 flex items-center justify-center shrink-0">
              <Icon className={`h-7 w-7 ${step.color}`} />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                {step.badge}
              </div>
              <h3 className="text-lg font-extrabold text-[#FBF7EC] mt-0.5">{step.title}</h3>
            </div>
          </div>

          <p className="text-sm text-[#E6DAC8] leading-relaxed">{step.description}</p>

          <div className="rounded-2xl bg-[#19120D] border border-emerald-400/25 p-3 text-xs text-emerald-200 flex items-start gap-2">
            <Shield className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{step.tip}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-1 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="min-h-[44px] px-4 rounded-xl bg-[#2E231B] disabled:opacity-40 text-[#E6DAC8] font-bold text-xs inline-flex items-center gap-1.5"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onComplete();
              } else {
                setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
              }
            }}
            className="min-h-[44px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1E130B] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-lg"
          >
            {isLast ? 'Start Defending!' : 'Next Step'}
            {!isLast && <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

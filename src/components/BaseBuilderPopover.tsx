import { useState } from 'react';
import { ArrowUpCircle, Gem, Move, Repeat, X } from 'lucide-react';
import { BUILDINGS, getBuildingDef, getBuildingUpgradeCost } from '../data/gameCatalog';
import type { BaseSlot, BuildingType, PlayerProgress } from '../types/game';

interface BaseBuilderPopoverProps {
  slot: BaseSlot;
  progress: PlayerProgress;
  onUpgradeBuilding: (slotId: string) => void;
  onStartMove: (slotId: string) => void;
  onSwapBuildingType: (slotId: string, nextType: BuildingType) => void;
  onClose: () => void;
}

export function BaseBuilderPopover({
  slot,
  progress,
  onUpgradeBuilding,
  onStartMove,
  onSwapBuildingType,
  onClose,
}: BaseBuilderPopoverProps) {
  const [showCatalog, setShowCatalog] = useState(false);
  const def = getBuildingDef(slot.type);
  const { rubies: upgRubies } = getBuildingUpgradeCost(slot.type, slot.level);
  const isMax = slot.level >= def.maxLevel;
  const swapCostRubies = 12;

  return (
    <div className="fixed bottom-16 right-3 z-30 w-[340px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#211812]/95 border border-amber-400/45 p-3.5 shadow-2xl backdrop-blur-sm">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
            {def.role} · Plot ({slot.gridX + 1}, {slot.gridY + 1})
          </div>
          <h3 className="text-sm font-extrabold text-[#FBF7EC]">
            {def.name} · Lv.{slot.level}/{def.maxLevel}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close building inspector"
          className="min-h-[36px] min-w-[36px] rounded-xl bg-white/10 text-[#FBF7EC] flex items-center justify-center"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-xs text-[#CBBAA4] mb-3 leading-snug">{def.description}</p>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          disabled={isMax || progress.rubies < upgRubies}
          onClick={() => onUpgradeBuilding(slot.id)}
          className="min-h-[44px] px-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-[#3A2229] disabled:text-[#8D7D6D] text-white font-extrabold text-[11px] flex flex-col items-center justify-center"
        >
          <span className="inline-flex items-center gap-1">
            <ArrowUpCircle className="h-3.5 w-3.5" />
            {isMax ? 'MAX' : 'Upgrade'}
          </span>
          {!isMax && (
            <span className="font-mono inline-flex items-center gap-0.5 text-[10px]">
              <Gem className="h-2.5 w-2.5" />
              {upgRubies}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onStartMove(slot.id);
            onClose();
          }}
          className="min-h-[44px] px-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] inline-flex items-center justify-center gap-1"
        >
          <Move className="h-3.5 w-3.5" />
          Move
        </button>

        {slot.type !== 'keep' ? (
          <button
            type="button"
            onClick={() => setShowCatalog((s) => !s)}
            className="min-h-[44px] px-2 rounded-xl bg-[#34261D] hover:bg-[#443227] text-amber-300 font-bold text-[11px] inline-flex items-center justify-center gap-1"
          >
            <Repeat className="h-3.5 w-3.5" />
            Swap
          </button>
        ) : (
          <div className="min-h-[44px] px-2 rounded-xl bg-[#19120D] text-[#8D7D6D] text-[10px] font-bold flex items-center justify-center text-center">
            Core Keep
          </div>
        )}
      </div>

      {showCatalog && slot.type !== 'keep' && (
        <div className="mt-3 pt-2.5 border-t border-white/10 max-h-44 overflow-y-auto space-y-1.5">
          <div className="text-[10px] font-bold text-[#CBBAA4] uppercase">
            Rebuild Plot into Turret / Machinery ({swapCostRubies} Rubies)
          </div>
          {BUILDINGS.filter((b) => b.type !== 'keep' && b.type !== slot.type).map((b) => (
            <button
              key={b.type}
              type="button"
              disabled={progress.rubies < swapCostRubies}
              onClick={() => {
                onSwapBuildingType(slot.id, b.type);
                setShowCatalog(false);
              }}
              className="w-full text-left rounded-xl bg-[#2A1E16] hover:bg-[#38291E] disabled:opacity-50 px-2.5 py-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#FBF7EC] truncate">{b.name}</div>
                <div className="text-[10px] text-[#CBBAA4] truncate">{b.role}</div>
              </div>
              <span className="text-[11px] font-mono font-bold text-rose-300 inline-flex items-center gap-0.5 shrink-0">
                <Gem className="h-3 w-3" />
                {swapCostRubies}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

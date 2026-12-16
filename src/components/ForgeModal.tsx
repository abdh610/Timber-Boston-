import { useState } from 'react';
import {
  Axe,
  Check,
  Coins,
  Gem,
  Hammer,
  Lock,
  Shield,
  Sparkles,
  User,
  Wand2,
  X,
} from 'lucide-react';
import {
  ACCESSORIES,
  CHARACTERS,
  DLC_ITEMS,
  ENCHANTMENTS,
  MAX_UPGRADE_LEVEL,
  WEAPONS,
  getAxeStats,
  getBuildSpeedStats,
  getCharacterById,
  getCutSpeedStats,
  getEnchantmentById,
  getWeaponById,
} from '../data/gameCatalog';
import type {
  AccessoryId,
  CharacterId,
  DlcItemId,
  EnchantmentId,
  PlayerProgress,
  WeaponId,
} from '../types/game';
import { HeroAvatarSvg } from './HeroAvatarSvg';

interface ForgeModalProps {
  progress: PlayerProgress;
  onUpgradeStat: (kind: 'axe' | 'cutSpeed' | 'buildSpeed' | 'wall') => void;
  onEquipWeapon: (id: WeaponId) => void;
  onEquipEnchantment: (id: EnchantmentId) => void;
  onRollEnchantment: () => void;
  onBuyOrEquipCharacter: (id: CharacterId) => void;
  onBuyOrEquipAccessory: (id: AccessoryId) => void;
  onEquipDlcItem: (id: DlcItemId) => void;
  onClose: () => void;
}

type ForgeTab = 'UPGRADES' | 'ARSENAL' | 'HEROES';

export function ForgeModal({
  progress,
  onUpgradeStat,
  onEquipWeapon,
  onEquipEnchantment,
  onRollEnchantment,
  onBuyOrEquipCharacter,
  onBuyOrEquipAccessory,
  onEquipDlcItem,
  onClose,
}: ForgeModalProps) {
  const [tab, setTab] = useState<ForgeTab>('UPGRADES');

  const activeChar = getCharacterById(progress.equippedCharacter);
  const activeWeapon = getWeaponById(progress.equippedWeapon);
  const activeEnchant = getEnchantmentById(progress.equippedEnchantment);

  const axeStats = getAxeStats(progress.axeLevel, progress.equippedWeapon);
  const cutStats = getCutSpeedStats(progress.cutSpeedLevel);
  const buildStats = getBuildSpeedStats(progress.buildSpeedLevel);
  const wallRubyCost = Math.round(8 * Math.pow(1.22, progress.wallUpgradeLevel - 1));

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92dvh] rounded-3xl bg-[#211812] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#19120D] border-b border-amber-500/20 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Hammer className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-extrabold text-[#FBF7EC]">Hero Forge &amp; Armory</h2>
              <p className="text-[11px] text-[#CBBAA4]">
                Upgrade Timber Axes, Enchant Blades, Equip Weapons, Heroes &amp; DLC Sets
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
              aria-label="Close Forge"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#FBF7EC] flex items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Landscape Split */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Hero Live Preview */}
          <div className="md:col-span-4 bg-[#19120D] border-b md:border-b-0 md:border-r border-white/10 p-4 flex flex-col items-center justify-between gap-3">
            <div className="text-center">
              <HeroAvatarSvg
                characterId={progress.equippedCharacter}
                accessoryId={progress.equippedAccessory}
                weaponId={progress.equippedWeapon}
                enchantmentId={progress.equippedEnchantment}
                dlcItemId={progress.equippedDlcItem}
                size={126}
                className="mx-auto"
              />
              <h3 className="text-base font-extrabold text-[#FBF7EC] mt-1">{activeChar.name}</h3>
              <p className="text-xs text-amber-300 font-semibold">{activeChar.perkLabel}</p>
            </div>

            <div className="w-full rounded-2xl bg-[#241A13] border border-white/10 p-3 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#CBBAA4]">Weapon</span>
                <span className="font-bold text-[#FBF7EC]">{activeWeapon.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#CBBAA4]">Enchantment</span>
                <span className="font-bold" style={{ color: activeEnchant.color }}>
                  {activeEnchant.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#CBBAA4]">Chop / Catapult</span>
                <span className="font-mono tabular-nums font-bold text-amber-300">
                  {axeStats.chopDamage} / {axeStats.catapultDamage}
                </span>
              </div>
            </div>

            {progress.unlockedAllAt100 && (
              <div className="w-full rounded-xl bg-amber-500/20 border border-amber-400/50 px-3 py-2 text-[11px] font-bold text-amber-200 text-center">
                Lv.100 Master Bonus Active: All Gear Unlocked
              </div>
            )}
          </div>

          {/* Right Tabbed Area */}
          <div className="md:col-span-8 flex flex-col min-h-0 overflow-hidden">
            <div className="px-4 pt-3 flex items-center gap-2 border-b border-white/10 pb-2.5 shrink-0">
              {(
                [
                  { id: 'UPGRADES', label: 'Tools & Wall', icon: Axe },
                  { id: 'ARSENAL', label: 'Weapons & Enchantments', icon: Wand2 },
                  { id: 'HEROES', label: 'Heroes, Gear & DLC', icon: User },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-amber-500 text-[#1E130B]'
                        : 'bg-[#2C2017] text-[#E6DAC8] hover:bg-[#38291E]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {tab === 'UPGRADES' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Axe Power */}
                  <div className="rounded-2xl bg-[#2A1F17] border border-white/10 p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-extrabold text-[#FBF7EC]">Axe Power</span>
                        <span className="text-xs font-mono font-bold text-amber-300">
                          Lv.{progress.axeLevel}/{MAX_UPGRADE_LEVEL}
                        </span>
                      </div>
                      <p className="text-xs text-[#CBBAA4] mt-1">
                        Chop {axeStats.chopDamage} · Catapult {axeStats.catapultDamage} · Turret{' '}
                        {axeStats.turretDamage}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        progress.axeLevel >= MAX_UPGRADE_LEVEL ||
                        progress.coins < axeStats.upgradeCost
                      }
                      onClick={() => onUpgradeStat('axe')}
                      className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-[#3A2D23] disabled:text-[#8D7D6D] text-[#1E130B] font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <Coins className="h-3.5 w-3.5" />
                      {progress.axeLevel >= MAX_UPGRADE_LEVEL
                        ? 'Max Level'
                        : `Upgrade · ${axeStats.upgradeCost} Coins`}
                    </button>
                  </div>

                  {/* Cutting Speed */}
                  <div className="rounded-2xl bg-[#2A1F17] border border-white/10 p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-extrabold text-[#FBF7EC]">Cutting Speed</span>
                        <span className="text-xs font-mono font-bold text-amber-300">
                          Lv.{progress.cutSpeedLevel}/{MAX_UPGRADE_LEVEL}
                        </span>
                      </div>
                      <p className="text-xs text-[#CBBAA4] mt-1">
                        {cutStats.swingsPerSecond} swings/sec when holding Chop
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        progress.cutSpeedLevel >= MAX_UPGRADE_LEVEL ||
                        progress.coins < cutStats.upgradeCost
                      }
                      onClick={() => onUpgradeStat('cutSpeed')}
                      className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-[#3A2D23] disabled:text-[#8D7D6D] text-[#1E130B] font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <Coins className="h-3.5 w-3.5" />
                      {progress.cutSpeedLevel >= MAX_UPGRADE_LEVEL
                        ? 'Max Level'
                        : `Upgrade · ${cutStats.upgradeCost} Coins`}
                    </button>
                  </div>

                  {/* Building Speed */}
                  <div className="rounded-2xl bg-[#2A1F17] border border-white/10 p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-extrabold text-[#FBF7EC]">Building Speed</span>
                        <span className="text-xs font-mono font-bold text-amber-300">
                          Lv.{progress.buildSpeedLevel}/{MAX_UPGRADE_LEVEL}
                        </span>
                      </div>
                      <p className="text-xs text-[#CBBAA4] mt-1">
                        {buildStats.cooldownSeconds}s build cooldown · +{buildStats.repairAmount} repair
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        progress.buildSpeedLevel >= MAX_UPGRADE_LEVEL ||
                        progress.coins < buildStats.upgradeCost
                      }
                      onClick={() => onUpgradeStat('buildSpeed')}
                      className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-[#3A2D23] disabled:text-[#8D7D6D] text-[#1E130B] font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <Coins className="h-3.5 w-3.5" />
                      {progress.buildSpeedLevel >= MAX_UPGRADE_LEVEL
                        ? 'Max Level'
                        : `Upgrade · ${buildStats.upgradeCost} Coins`}
                    </button>
                  </div>

                  {/* Palisade Wall (Ruby Upgrade) */}
                  <div className="rounded-2xl bg-[#2B1721] border border-rose-400/30 p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-extrabold text-[#FBF7EC] inline-flex items-center gap-1.5">
                          <Shield className="h-4 w-4 text-rose-400" />
                          Fortress Palisade
                        </span>
                        <span className="text-xs font-mono font-bold text-rose-300">
                          Lv.{progress.wallUpgradeLevel}/{MAX_UPGRADE_LEVEL}
                        </span>
                      </div>
                      <p className="text-xs text-[#CBBAA4] mt-1">
                        +{(progress.wallUpgradeLevel - 1) * 65} Max Wall HP across Campaign &amp; PvP
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        progress.wallUpgradeLevel >= MAX_UPGRADE_LEVEL ||
                        progress.rubies < wallRubyCost
                      }
                      onClick={() => onUpgradeStat('wall')}
                      className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-[#3A2229] disabled:text-[#8D7D6D] text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <Gem className="h-3.5 w-3.5" />
                      {progress.wallUpgradeLevel >= MAX_UPGRADE_LEVEL
                        ? 'Max Level'
                        : `Reinforce · ${wallRubyCost} Rubies`}
                    </button>
                  </div>
                </div>
              )}

              {tab === 'ARSENAL' && (
                <div className="space-y-4">
                  {/* Enchantments Section */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                        Axe Enchantments
                      </h4>
                      <button
                        type="button"
                        disabled={progress.rubies < 14}
                        onClick={onRollEnchantment}
                        className="min-h-[38px] px-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-[#2F2138] disabled:text-[#8D7D6D] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Enchant Axe · 14 Rubies
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ENCHANTMENTS.map((ench) => {
                        const unlocked =
                          progress.unlockedAllAt100 ||
                          progress.unlockedEnchantments.includes(ench.id);
                        const equipped = progress.equippedEnchantment === ench.id;
                        return (
                          <button
                            key={ench.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onEquipEnchantment(ench.id)}
                            className={`text-left rounded-xl p-3 border transition-all ${
                              equipped
                                ? 'bg-[#36271C] border-amber-400'
                                : unlocked
                                  ? 'bg-[#291E16] border-white/10 hover:border-white/30'
                                  : 'bg-[#19130E] border-white/5 opacity-60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold" style={{ color: ench.color }}>
                                {ench.name} ({ench.element})
                              </span>
                              {equipped ? (
                                <Check className="h-4 w-4 text-emerald-400" />
                              ) : !unlocked ? (
                                <Lock className="h-3.5 w-3.5 text-[#8D7D6D]" />
                              ) : null}
                            </div>
                            <p className="text-[11px] text-[#CBBAA4] mt-1">{ench.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Weapons Section */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
                      Forged Weapons (Unlocked via Mystery Crates or Level 100)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {WEAPONS.map((w) => {
                        const unlocked =
                          progress.unlockedAllAt100 || progress.unlockedWeapons.includes(w.id);
                        const equipped = progress.equippedWeapon === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onEquipWeapon(w.id)}
                            className={`text-left rounded-xl p-3 border transition-all ${
                              equipped
                                ? 'bg-[#36271C] border-amber-400'
                                : unlocked
                                  ? 'bg-[#291E16] border-white/10 hover:border-white/30'
                                  : 'bg-[#19130E] border-white/5 opacity-60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#FBF7EC]">
                                {w.name} · {w.rarity}
                              </span>
                              {equipped ? (
                                <Check className="h-4 w-4 text-emerald-400" />
                              ) : !unlocked ? (
                                <Lock className="h-3.5 w-3.5 text-[#8D7D6D]" />
                              ) : null}
                            </div>
                            <p className="text-[11px] text-[#CBBAA4] mt-1">{w.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'HEROES' && (
                <div className="space-y-4">
                  {/* Characters */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
                      Commanders
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {CHARACTERS.map((c) => {
                        const owned =
                          progress.unlockedAllAt100 || progress.unlockedCharacters.includes(c.id);
                        const equipped = progress.equippedCharacter === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            disabled={!owned && progress.coins < c.costCoins}
                            onClick={() => onBuyOrEquipCharacter(c.id)}
                            className={`text-left rounded-xl p-3 border flex items-center justify-between gap-2 ${
                              equipped
                                ? 'bg-[#36271C] border-amber-400'
                                : 'bg-[#291E16] border-white/10 disabled:opacity-55'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#FBF7EC]">
                                {c.name} · {c.title}
                              </div>
                              <div className="text-[11px] text-[#CBBAA4]">{c.perkLabel}</div>
                            </div>
                            {equipped ? (
                              <span className="text-[11px] font-bold text-emerald-400 shrink-0">
                                Equipped
                              </span>
                            ) : owned ? (
                              <span className="text-[11px] font-bold text-amber-300 shrink-0">
                                Equip
                              </span>
                            ) : (
                              <span className="text-[11px] font-mono font-bold text-amber-300 shrink-0">
                                {c.costCoins}c
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Accessories */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
                      Headgear &amp; Accessories
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ACCESSORIES.map((a) => {
                        const owned =
                          progress.unlockedAllAt100 || progress.unlockedAccessories.includes(a.id);
                        const equipped = progress.equippedAccessory === a.id;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            disabled={!owned && progress.coins < a.costCoins}
                            onClick={() => onBuyOrEquipAccessory(a.id)}
                            className={`text-left rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                              equipped
                                ? 'bg-[#36271C] border-amber-400'
                                : 'bg-[#291E16] border-white/10 disabled:opacity-55'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#FBF7EC]">{a.name}</div>
                              <div className="text-[11px] text-[#CBBAA4] truncate">{a.description}</div>
                            </div>
                            {equipped ? (
                              <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                            ) : owned ? (
                              <span className="text-[11px] font-bold text-amber-300 shrink-0">
                                Equip
                              </span>
                            ) : (
                              <span className="text-[11px] font-mono font-bold text-amber-300 shrink-0">
                                {a.costCoins}c
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* DLC Fortress Banner Sets */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-purple-300 mb-2">
                      DLC Fortress Sets (Store DLC Crates or Level 100)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {DLC_ITEMS.map((d) => {
                        const owned =
                          progress.unlockedAllAt100 || progress.unlockedDlcItems.includes(d.id);
                        const equipped = progress.equippedDlcItem === d.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            disabled={!owned}
                            onClick={() => onEquipDlcItem(d.id)}
                            className={`text-left rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                              equipped
                                ? 'bg-[#36271C] border-amber-400'
                                : owned
                                  ? 'bg-[#291E16] border-white/10'
                                  : 'bg-[#19130E] border-white/5 opacity-55'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold" style={{ color: d.bannerColor }}>
                                {d.name}
                              </div>
                              <div className="text-[11px] text-[#CBBAA4] truncate">{d.description}</div>
                            </div>
                            {equipped ? (
                              <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                            ) : !unlockedLabel(owned) ? (
                              <Lock className="h-3.5 w-3.5 text-[#8D7D6D] shrink-0" />
                            ) : (
                              <span className="text-[11px] font-bold text-amber-300 shrink-0">
                                Equip
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function unlockedLabel(owned: boolean) {
  return owned;
}

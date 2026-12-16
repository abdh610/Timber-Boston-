import type {
  AccessoryDef,
  AccessoryId,
  BaseSlot,
  BuildingDef,
  BuildingType,
  CharacterDef,
  CharacterId,
  CrateRewardResult,
  DlcItemDef,
  DlcItemId,
  EnchantmentDef,
  EnchantmentId,
  EnemyType,
  LogType,
  PlayerProgress,
  StageConfig,
  WaveConfig,
  WeaponDef,
  WeaponId,
} from '../types/game';

export const MAX_UPGRADE_LEVEL = 30;
export const TOTAL_LEVELS = 110;
export const BUILD_WOOD_COST = 4;
export const LAUNCH_WOOD_COST = 5;

export interface RankInfo {
  tier: number;
  name: string;
  minXp: number;
  color: string;
}

export const RANKS: RankInfo[] = [
  { tier: 1, name: 'Timber Recruit', minXp: 0, color: '#94A3B8' },
  { tier: 2, name: 'Woodland Scout', minXp: 80, color: '#A3E635' },
  { tier: 3, name: 'Oak Watchman', minXp: 180, color: '#4ADE80' },
  { tier: 4, name: 'Palisade Guard', minXp: 310, color: '#34D399' },
  { tier: 5, name: 'Timber Warden', minXp: 470, color: '#2DD4BF' },
  { tier: 6, name: 'Iron Hatchet', minXp: 660, color: '#22D3EE' },
  { tier: 7, name: 'Ballista Captain', minXp: 880, color: '#38BDF8' },
  { tier: 8, name: 'Gorge Sentinel', minXp: 1130, color: '#60A5FA' },
  { tier: 9, name: 'Bastion Knight', minXp: 1420, color: '#818CF8' },
  { tier: 10, name: 'Citadel Commander', minXp: 1750, color: '#A78BFA' },
  { tier: 11, name: 'Vampire Slayer', minXp: 2120, color: '#C084FC' },
  { tier: 12, name: 'Phantom Breaker', minXp: 2540, color: '#E879F9' },
  { tier: 13, name: 'Runed Warlord', minXp: 3000, color: '#F472B6' },
  { tier: 14, name: 'Ruby Marshal', minXp: 3520, color: '#FB7185' },
  { tier: 15, name: 'Siege Overlord', minXp: 4100, color: '#F97316' },
  { tier: 16, name: 'Dragon Hunter', minXp: 4750, color: '#FB923C' },
  { tier: 17, name: 'Wyrmbane Champion', minXp: 5480, color: '#FBBF24' },
  { tier: 18, name: 'Elder Conqueror', minXp: 6300, color: '#FACC15' },
  { tier: 19, name: 'Grand Bastion', minXp: 7250, color: '#FDE047' },
  { tier: 20, name: 'Mythic Sovereign', minXp: 8400, color: '#FEF08A' },
];

export function getRankFromXp(xp: number) {
  const safeXp = Math.max(0, Math.round(xp));
  let current = RANKS[0];
  let next: RankInfo | null = RANKS[1];
  for (let i = 0; i < RANKS.length; i += 1) {
    if (safeXp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] ?? null;
    }
  }
  const span = next ? next.minXp - current.minXp : 1;
  const pct = next ? Math.max(0, Math.min(100, ((safeXp - current.minXp) / span) * 100)) : 100;
  return { ...current, xp: safeXp, nextTierXp: next?.minXp ?? current.minXp, progressPct: pct };
}

export function getAxeStats(level: number, weaponId: WeaponId = 'iron_hatchet') {
  const clamped = Math.max(1, Math.min(MAX_UPGRADE_LEVEL, level));
  const wDef = getWeaponById(weaponId);
  const mult = wDef.damageMultiplier;
  const chopDamage = Math.round((16 + (clamped - 1) * 8 + Math.pow(clamped - 1, 1.25) * 1.6) * mult);
  const catapultDamage = Math.round((48 + (clamped - 1) * 20 + Math.pow(clamped - 1, 1.32) * 3.4) * mult);
  const turretDamage = Math.round((13 + (clamped - 1) * 5.2) * mult);
  const upgradeCost = Math.round(45 * Math.pow(1.26, clamped - 1));
  return { chopDamage, catapultDamage, turretDamage, upgradeCost };
}

export function getCutSpeedStats(level: number) {
  const clamped = Math.max(1, Math.min(MAX_UPGRADE_LEVEL, level));
  const swingsPerSecond = Number((1.85 + (clamped - 1) * 0.22).toFixed(2));
  const upgradeCost = Math.round(40 * Math.pow(1.24, clamped - 1));
  return { swingsPerSecond, upgradeCost };
}

export function getBuildSpeedStats(level: number) {
  const clamped = Math.max(1, Math.min(MAX_UPGRADE_LEVEL, level));
  const cooldownSeconds = Number(Math.max(0.24, 1.0 - (clamped - 1) * 0.028).toFixed(2));
  const repairAmount = Math.round(30 + (clamped - 1) * 7.5);
  const upgradeCost = Math.round(40 * Math.pow(1.24, clamped - 1));
  return { cooldownSeconds, repairAmount, upgradeCost };
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'iron_hatchet',
    name: 'Iron Hatchet',
    rarity: 'Common',
    damageMultiplier: 1.0,
    description: 'Reliable forester steel axe.',
    bladeColor: '#CBD5E1',
    glowColor: '#94A3B8',
  },
  {
    id: 'twin_greataxe',
    name: 'Twin-Bit Greataxe',
    rarity: 'Rare',
    damageMultiplier: 1.18,
    description: '+18% chop, turret & catapult damage.',
    bladeColor: '#38BDF8',
    glowColor: '#0284C7',
  },
  {
    id: 'clockwork_saw',
    name: 'Clockwork Saw-Axe',
    rarity: 'Rare',
    damageMultiplier: 1.28,
    description: '+28% timber-ripping machinery edge.',
    bladeColor: '#F59E0B',
    glowColor: '#D97706',
  },
  {
    id: 'frostbite_cleaver',
    name: 'Frostbite Cleaver',
    rarity: 'Epic',
    damageMultiplier: 1.42,
    description: '+42% glacial steel damage.',
    bladeColor: '#7DD3FC',
    glowColor: '#38BDF8',
  },
  {
    id: 'dragon_halberd',
    name: 'Dragonscale Halberd',
    rarity: 'Epic',
    damageMultiplier: 1.58,
    description: '+58% wyrm-forged siege damage.',
    bladeColor: '#FB7185',
    glowColor: '#E11D48',
  },
  {
    id: 'mythic_timberbane',
    name: 'Mythic Timberbane',
    rarity: 'Mythic',
    damageMultiplier: 1.85,
    description: '+85% sovereign rune-blade damage.',
    bladeColor: '#FDE047',
    glowColor: '#F59E0B',
  },
];

export const ENCHANTMENTS: EnchantmentDef[] = [
  {
    id: 'none',
    name: 'No Enchantment',
    element: 'Plain',
    color: '#94A3B8',
    description: 'Unenchanted steel edge.',
  },
  {
    id: 'ember_edge',
    name: 'Ember Edge',
    element: 'Fire',
    color: '#F97316',
    description: 'Catapult logs ignite enemies with burning DoT.',
  },
  {
    id: 'frost_bite',
    name: 'Frostbite Rune',
    element: 'Ice',
    color: '#38BDF8',
    description: 'Chills undead & dragons, slowing advance by 35%.',
  },
  {
    id: 'storm_caller',
    name: 'Stormcaller',
    element: 'Lightning',
    color: '#A855F7',
    description: 'Triggers chain lightning arcs onto nearby foes.',
  },
  {
    id: 'vampiric_timber',
    name: 'Vampiric Timber',
    element: 'Blood',
    color: '#E11D48',
    description: 'Restores +16 Wall HP whenever a catapult log lands.',
  },
  {
    id: 'fortune_cleave',
    name: 'Fortune Cleave',
    element: 'Gold',
    color: '#FACC15',
    description: '+35% bonus Coins from chopping & slain enemies.',
  },
  {
    id: 'siege_breaker',
    name: 'Siegebreaker',
    element: 'Pierce',
    color: '#10B981',
    description: '+40% armor-piercing damage vs Bosses & Dragons.',
  },
];

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'rowan',
    name: 'Rowan',
    title: 'Woodland Ranger',
    perkLabel: 'Balanced forester · Starter hero',
    costCoins: 0,
    skinColor: '#F6C8A0',
    tunicColor: '#2E7D4F',
    trimColor: '#2DD4BF',
    hairColor: '#5B3721',
    bonusWallHpPct: 0,
    bonusCutSpeedPct: 0,
    bonusCatapultPct: 0,
  },
  {
    id: 'bram',
    name: 'Bram',
    title: 'Ironbeard Mason',
    perkLabel: '+20% Wall Max HP',
    costCoins: 240,
    skinColor: '#EAB996',
    tunicColor: '#8B4527',
    trimColor: '#94A3B8',
    hairColor: '#9A3412',
    bonusWallHpPct: 0.2,
    bonusCutSpeedPct: 0,
    bonusCatapultPct: 0,
  },
  {
    id: 'mira',
    name: 'Mira',
    title: 'Whirlwind Chopper',
    perkLabel: '+18% Cutting Speed',
    costCoins: 480,
    skinColor: '#FAD1B2',
    tunicColor: '#1D4ED8',
    trimColor: '#FBBF24',
    hairColor: '#1E293B',
    bonusWallHpPct: 0,
    bonusCutSpeedPct: 0.18,
    bonusCatapultPct: 0,
  },
  {
    id: 'thorn',
    name: 'Captain Thorn',
    title: 'Siege Marshal',
    perkLabel: '+24% Catapult Damage',
    costCoins: 860,
    skinColor: '#D89E74',
    tunicColor: '#6D28D9',
    trimColor: '#F59E0B',
    hairColor: '#E2E8F0',
    bonusWallHpPct: 0.1,
    bonusCutSpeedPct: 0.1,
    bonusCatapultPct: 0.24,
  },
  {
    id: 'valkyrie',
    name: 'Freya',
    title: 'Sky Bastion Valkyrie',
    perkLabel: '+18% All Combat & Wall Stats',
    costCoins: 1500,
    skinColor: '#FCE0CB',
    tunicColor: '#0F766E',
    trimColor: '#FDE047',
    hairColor: '#FBBF24',
    bonusWallHpPct: 0.18,
    bonusCutSpeedPct: 0.18,
    bonusCatapultPct: 0.18,
  },
];

export const ACCESSORIES: AccessoryDef[] = [
  {
    id: 'none',
    name: 'No Accessory',
    description: 'Clean woodland look.',
    costCoins: 0,
    accentColor: '#94A3B8',
  },
  {
    id: 'ranger_hood',
    name: 'Leafshade Hood',
    description: 'Moss-green scout hood.',
    costCoins: 90,
    accentColor: '#22C55E',
  },
  {
    id: 'viking_horns',
    name: 'Timberguard Horns',
    description: 'Iron helm with twin horns.',
    costCoins: 190,
    accentColor: '#E2E8F0',
  },
  {
    id: 'brass_goggles',
    name: 'Tinker Goggles',
    description: 'Brass ballista-sighting lenses.',
    costCoins: 300,
    accentColor: '#F59E0B',
  },
  {
    id: 'lantern_pack',
    name: 'Firefly Lantern Pack',
    description: 'Amber glow camp pack.',
    costCoins: 430,
    accentColor: '#FB923C',
  },
  {
    id: 'golden_crown',
    name: 'Bastion Crown',
    description: 'Forged gold sovereign circlet.',
    costCoins: 700,
    accentColor: '#FACC15',
  },
  {
    id: 'dragon_crest',
    name: 'Dragonbone Crest',
    description: 'Apex wyrm-slayer helm.',
    costCoins: 1100,
    accentColor: '#E11D48',
  },
];

export const DLC_ITEMS: DlcItemDef[] = [
  {
    id: 'none',
    name: 'Standard Banner',
    description: 'Classic teal fortress crescent banners.',
    bannerColor: '#2DD4BF',
    auraColor: 'transparent',
  },
  {
    id: 'emerald_dragon_set',
    name: 'Emerald Dragon DLC',
    description: 'Jade dragon banners & golden trim across your fortress.',
    bannerColor: '#10B981',
    auraColor: '#34D399',
  },
  {
    id: 'clockwork_steam_pack',
    name: 'Clockwork Steam DLC',
    description: 'Brass foundry banners & gear-trimmed battlements.',
    bannerColor: '#F59E0B',
    auraColor: '#FBBF24',
  },
  {
    id: 'astral_cape',
    name: 'Astral Vanguard DLC',
    description: 'Starlight violet banners & arcane hero aura.',
    bannerColor: '#A855F7',
    auraColor: '#C084FC',
  },
  {
    id: 'obsidian_banner',
    name: 'Obsidian Wyrm DLC',
    description: 'Crimson-black dragon banners forged for Rank 20 rulers.',
    bannerColor: '#E11D48',
    auraColor: '#FB7185',
  },
];

export const BUILDINGS: BuildingDef[] = [
  {
    type: 'keep',
    name: 'Timber Citadel Keep',
    role: 'Core Fortress',
    description: 'Increases Wall Max HP & banner strength.',
    rubyCostBase: 14,
    coinCostBase: 120,
    maxLevel: 12,
    color: '#A16207',
  },
  {
    type: 'ballista_tower',
    name: 'Ballista Tower',
    role: 'Rapid Turret',
    description: 'Adds fast-firing timber bolts vs. Zombies & Skeletons.',
    rubyCostBase: 10,
    coinCostBase: 90,
    maxLevel: 12,
    color: '#D97706',
  },
  {
    type: 'stone_mortar',
    name: 'Stone Mortar Tower',
    role: 'Blast Artillery',
    description: 'Launches explosive stone shells with AoE splash.',
    rubyCostBase: 16,
    coinCostBase: 140,
    maxLevel: 12,
    color: '#64748B',
  },
  {
    type: 'repeater_turret',
    name: 'Repeater Crossbow',
    role: 'Anti-Ghost & Vampire',
    description: 'Rapid silver-tipped bolts strong vs. Ghosts & Vampires.',
    rubyCostBase: 18,
    coinCostBase: 160,
    maxLevel: 12,
    color: '#0EA5E9',
  },
  {
    type: 'arcane_spire',
    name: 'Arcane Tesla Spire',
    role: 'Chain Lightning',
    description: 'Zaps multiple flying Ghosts, Vampires & Dragons.',
    rubyCostBase: 24,
    coinCostBase: 220,
    maxLevel: 12,
    color: '#A855F7',
  },
  {
    type: 'auto_catapult',
    name: 'Auto-Catapult Engine',
    role: 'Siege Machinery',
    description: 'Automated timber catapult flinging bonus heavy logs.',
    rubyCostBase: 22,
    coinCostBase: 200,
    maxLevel: 12,
    color: '#B45309',
  },
  {
    type: 'dragon_flak',
    name: 'Dragon-Bane Flak',
    role: 'Anti-Dragon Machinery',
    description: 'Heavy flak cannon dealing massive damage to Dragons & Bosses.',
    rubyCostBase: 28,
    coinCostBase: 260,
    maxLevel: 12,
    color: '#E11D48',
  },
  {
    type: 'windmill',
    name: 'Timber Windmill',
    role: 'Economy Engine',
    description: 'Passively generates Wood during battle and +10% Coins.',
    rubyCostBase: 12,
    coinCostBase: 100,
    maxLevel: 12,
    color: '#22C55E',
  },
  {
    type: 'ruby_vault',
    name: 'Ruby Treasury',
    role: 'Ruby Amplifier',
    description: 'Boosts Ruby payouts from Bosses & PvP Base Raids.',
    rubyCostBase: 20,
    coinCostBase: 180,
    maxLevel: 12,
    color: '#F43F5E',
  },
];

export function getBuildingDef(type: BuildingType): BuildingDef {
  return BUILDINGS.find((b) => b.type === type) ?? BUILDINGS[0];
}

export function getBuildingUpgradeCost(type: BuildingType, level: number) {
  const def = getBuildingDef(type);
  const rubies = Math.round(def.rubyCostBase * Math.pow(1.28, level - 1));
  const coins = Math.round(def.coinCostBase * Math.pow(1.3, level - 1));
  return { rubies, coins };
}

export function computeBaseStats(baseSlots: BaseSlot[], wallUpgradeLevel: number) {
  let bonusWallHp = (wallUpgradeLevel - 1) * 65;
  let extraTurretCount = 0;
  let mortarPower = 0;
  let teslaPower = 0;
  let autoCatapultRate = 0;
  let dragonFlakPower = 0;
  let passiveWoodPerSec = 0;
  let bonusRubyPct = 0;
  let basePower = wallUpgradeLevel * 40;

  for (const slot of baseSlots) {
    const lv = slot.level;
    basePower += lv * 35;
    if (slot.type === 'keep') bonusWallHp += lv * 95;
    else if (slot.type === 'ballista_tower') extraTurretCount += 1;
    else if (slot.type === 'repeater_turret') extraTurretCount += 1;
    else if (slot.type === 'stone_mortar') mortarPower += 22 + lv * 10;
    else if (slot.type === 'arcane_spire') teslaPower += 18 + lv * 9;
    else if (slot.type === 'auto_catapult') autoCatapultRate += 0.22 + lv * 0.04;
    else if (slot.type === 'dragon_flak') dragonFlakPower += 36 + lv * 15;
    else if (slot.type === 'windmill') passiveWoodPerSec += 0.55 + lv * 0.18;
    else if (slot.type === 'ruby_vault') bonusRubyPct += 0.08 * lv;
  }

  return {
    bonusWallHp,
    extraTurretCount,
    mortarPower,
    teslaPower,
    autoCatapultRate,
    dragonFlakPower,
    passiveWoodPerSec,
    bonusRubyPct,
    basePower,
  };
}

export const DEFAULT_BASE_SLOTS: BaseSlot[] = [
  { id: 'slot-1', type: 'keep', gridX: 1, gridY: 1, level: 1 },
  { id: 'slot-2', type: 'ballista_tower', gridX: 2, gridY: 0, level: 1 },
  { id: 'slot-3', type: 'windmill', gridX: 0, gridY: 1, level: 1 },
  { id: 'slot-4', type: 'stone_mortar', gridX: 2, gridY: 2, level: 1 },
  { id: 'slot-5', type: 'repeater_turret', gridX: 3, gridY: 1, level: 1 },
  { id: 'slot-6', type: 'ruby_vault', gridX: 0, gridY: 2, level: 1 },
  { id: 'slot-7', type: 'auto_catapult', gridX: 1, gridY: 0, level: 1 },
  { id: 'slot-8', type: 'dragon_flak', gridX: 3, gridY: 2, level: 1 },
];

export function getCharacterById(id: CharacterId): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}
export function getAccessoryById(id: AccessoryId): AccessoryDef {
  return ACCESSORIES.find((a) => a.id === id) ?? ACCESSORIES[0];
}
export function getWeaponById(id: WeaponId): WeaponDef {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}
export function getEnchantmentById(id: EnchantmentId): EnchantmentDef {
  return ENCHANTMENTS.find((e) => e.id === id) ?? ENCHANTMENTS[0];
}
export function getDlcItemById(id: DlcItemId): DlcItemDef {
  return DLC_ITEMS.find((d) => d.id === id) ?? DLC_ITEMS[0];
}

const CHAPTER_THEMES = [
  { name: 'Sunlit Meadow', turf: '#7DA84A', accent: '#2DD4BF' },
  { name: 'Cedar Thicket', turf: '#739F44', accent: '#34D399' },
  { name: 'Mossy Hollow', turf: '#689342', accent: '#38BDF8' },
  { name: 'Whispering Pines', turf: '#5E8845', accent: '#A3E635' },
  { name: 'Twilight Gorge', turf: '#557A49', accent: '#F59E0B' },
  { name: 'Mist Ravine', turf: '#4E6E52', accent: '#818CF8' },
  { name: 'Ironwood Bastion', turf: '#4C644E', accent: '#94A3B8' },
  { name: 'Ember Woods', turf: '#5C6143', accent: '#FB923C' },
  { name: 'Obsidian Ridge', turf: '#4B5549', accent: '#A855F7' },
  { name: 'Dragonfire Sky', turf: '#57503E', accent: '#E11D48' },
  { name: 'Apex Dragonlands', turf: '#4E463F', accent: '#FACC15' },
];

function buildStageWaves(level: number): { waves: WaveConfig[]; bossTitle?: string } {
  const isBoss = level % 10 === 0;
  const waveCount = isBoss ? 3 : level > 50 ? 3 : 2;
  const waves: WaveConfig[] = [];

  for (let w = 0; w < waveCount; w += 1) {
    const groups: { type: EnemyType; count: number; interval: number }[] = [];
    const baseCount = 3 + Math.floor(level / 8) + w * 2;
    const interval = Math.max(0.58, 1.5 - level * 0.007);

    // Small & Big Zombies
    if (level < 20) {
      groups.push({ type: 'zombie_shambler', count: baseCount, interval });
    } else if (level < 55) {
      groups.push({
        type: w % 2 === 0 ? 'zombie_ghoul' : 'zombie_plague',
        count: baseCount,
        interval,
      });
    } else {
      groups.push({ type: 'zombie_plague', count: Math.ceil(baseCount * 0.7), interval });
    }

    if (level >= 8) {
      const bigType: EnemyType =
        level >= 65
          ? 'big_zombie_goliath'
          : level >= 35
            ? 'big_zombie_abomination'
            : 'big_zombie_hulk';
      groups.push({
        type: bigType,
        count: Math.max(1, Math.floor(level / 18) + (w === waveCount - 1 ? 1 : 0)),
        interval: Math.max(1.3, 2.3 - level * 0.006),
      });
    }

    // Skeletons
    if (level >= 3) {
      const skelType: EnemyType =
        level >= 52
          ? 'skeleton_bombardier'
          : level >= 30
            ? 'skeleton_boneguard'
            : level >= 15
              ? 'skeleton_crossbow'
              : 'skeleton_archer';
      groups.push({ type: skelType, count: Math.max(2, Math.floor(baseCount * 0.65)), interval });
    }

    // Ghosts (from level 21+)
    if (level >= 21) {
      const ghostType: EnemyType =
        level >= 70 ? 'ghost_wraith' : level >= 45 ? 'ghost_banshee' : 'ghost_wisp';
      groups.push({
        type: ghostType,
        count: Math.max(2, Math.floor(level / 15)),
        interval: Math.max(0.9, 1.8 - level * 0.005),
      });
    }

    // Vampires (from level 41+)
    if (level >= 41) {
      const vampType: EnemyType =
        level >= 80
          ? 'vampire_batlord'
          : level >= 60
            ? 'vampire_aristocrat'
            : 'vampire_stalker';
      groups.push({
        type: vampType,
        count: Math.max(2, Math.floor((level - 30) / 14)),
        interval: Math.max(1.0, 1.9 - level * 0.005),
      });
    }

    // Dragons throwing Dragon Breath in the last 20 levels (Levels 91–110)!
    if (level >= 91) {
      const dragonVariants: EnemyType[] = ['dragon_ember', 'dragon_frost', 'dragon_obsidian'];
      const dType = dragonVariants[(level + w) % dragonVariants.length];
      groups.push({
        type: dType,
        count: Math.max(1, Math.floor((level - 88) / 5) + (w === waveCount - 1 ? 1 : 0)),
        interval: 2.6,
      });
      if (level >= 101 && w === waveCount - 1) {
        groups.push({ type: 'dragon_frost', count: 2, interval: 2.8 });
      }
    }

    // Boss every 10 levels on the final wave
    if (isBoss && w === waveCount - 1) {
      const bossType: EnemyType =
        level >= 100
          ? 'dragon_elder_boss'
          : level >= 70
            ? 'boss_phantom_sovereign'
            : level >= 50
              ? 'boss_vampire_count'
              : level >= 30
                ? 'boss_plague_colossus'
                : 'boss_crypt_king';
      groups.push({ type: bossType, count: 1, interval: 1.0 });
    }

    waves.push({ delayBefore: w === 0 ? 0.8 : 2.2, groups });
  }

  let bossTitle: string | undefined;
  if (isBoss) {
    if (level === 100) bossTitle = 'Elder Sovereign Dragon (Unlock All!)';
    else if (level === 110) bossTitle = 'Apex Eternal Dragon';
    else if (level >= 70) bossTitle = `Phantom Sovereign Lv.${level}`;
    else if (level >= 50) bossTitle = `Crimson Vampire Count Lv.${level}`;
    else if (level >= 30) bossTitle = `Plague Abomination Colossus Lv.${level}`;
    else bossTitle = `Crypt Skeleton King Lv.${level}`;
  }

  return { waves, bossTitle };
}

export const STAGES: StageConfig[] = Array.from({ length: TOTAL_LEVELS }, (_, idx) => {
  const id = idx + 1;
  const chapterIdx = Math.min(CHAPTER_THEMES.length - 1, Math.floor((id - 1) / 10));
  const theme = CHAPTER_THEMES[chapterIdx];
  const isBoss = id % 10 === 0;
  const { waves, bossTitle } = buildStageWaves(id);

  const logTypes: LogType[] =
    id < 12 ? ['pine'] : id < 45 ? ['pine', 'oak'] : ['pine', 'oak', 'ironwood'];

  const enemyPreview =
    id >= 91
      ? 'Dragons with Dragon Breath, Vampires & Undead'
      : id >= 41
        ? 'Vampires, Ghosts, Big Zombies & Skeletons'
        : id >= 21
          ? 'Ghosts, Big Zombies & Crossbow Skeletons'
          : 'Zombies & Skeleton Raiders';

  return {
    id,
    name: isBoss ? bossTitle ?? `Boss Siege ${id}` : `${theme.name} ${((id - 1) % 10) + 1}`,
    chapterName: theme.name,
    description: isBoss
      ? `BOSS STAGE ${id}: ${bossTitle}. Survive the siege to earn Rubies & Rank XP!`
      : `Wave Threat: ${enemyPreview}.`,
    isBoss,
    bossTitle,
    rewardCoins: Math.round((55 + id * 12) * (isBoss ? 1.85 : 1)),
    rewardRubies: isBoss ? 12 + Math.floor(id / 10) * 4 : id % 5 === 0 ? 4 : 1,
    rankXpWin: isBoss ? 55 + Math.floor(id / 2) : 22 + Math.floor(id / 3),
    rankXpLoss: Math.max(10, Math.round(14 + id * 0.25)),
    logSpeedMultiplier: Number((1 + Math.min(0.95, id * 0.0085)).toFixed(2)),
    logTypes,
    turfColor: theme.turf,
    accentColor: theme.accent,
    waves,
  };
});

export function openCrateRoll(
  tier: 'coin' | 'ruby' | 'dlc',
  progress: PlayerProgress,
): CrateRewardResult {
  const roll = Math.random();

  if (tier === 'coin') {
    if (roll < 0.32) {
      const pool = ENCHANTMENTS.filter((e) => e.id !== 'none');
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const dup = progress.unlockedEnchantments.includes(pick.id);
      return {
        category: 'enchantment',
        id: pick.id,
        title: pick.name,
        subtitle: dup ? 'Duplicate converted to +90 Coins' : `${pick.element} Axe Enchantment`,
        rarity: 'Rare',
        duplicateBonusCoins: dup ? 90 : undefined,
      };
    }
    if (roll < 0.62) {
      const pool = WEAPONS.filter((w) => w.id !== 'iron_hatchet' && w.rarity !== 'Mythic');
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const dup = progress.unlockedWeapons.includes(pick.id);
      return {
        category: 'weapon',
        id: pick.id,
        title: pick.name,
        subtitle: dup ? 'Duplicate converted to +110 Coins' : pick.description,
        rarity: pick.rarity,
        duplicateBonusCoins: dup ? 110 : undefined,
      };
    }
    if (roll < 0.85) {
      const pool = ACCESSORIES.filter((a) => a.id !== 'none');
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const dup = progress.unlockedAccessories.includes(pick.id);
      return {
        category: 'accessory',
        id: pick.id,
        title: pick.name,
        subtitle: dup ? 'Duplicate converted to +75 Coins' : pick.description,
        rarity: 'Rare',
        duplicateBonusCoins: dup ? 75 : undefined,
      };
    }
    return {
      category: 'rubies',
      id: 'rubies',
      title: '+12 Rubies',
      subtitle: 'Base upgrade crystals',
      rarity: 'Rare',
      amount: 12,
    };
  }

  if (tier === 'ruby') {
    if (roll < 0.35) {
      const pool = WEAPONS.filter((w) => w.id !== 'iron_hatchet');
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const dup = progress.unlockedWeapons.includes(pick.id);
      return {
        category: 'weapon',
        id: pick.id,
        title: pick.name,
        subtitle: dup ? 'Duplicate converted to +240 Coins' : pick.description,
        rarity: pick.rarity,
        duplicateBonusCoins: dup ? 240 : undefined,
      };
    }
    if (roll < 0.65) {
      const pool = ENCHANTMENTS.filter((e) => e.id !== 'none');
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const dup = progress.unlockedEnchantments.includes(pick.id);
      return {
        category: 'enchantment',
        id: pick.id,
        title: pick.name,
        subtitle: dup ? 'Duplicate converted to +180 Coins' : pick.description,
        rarity: 'Epic',
        duplicateBonusCoins: dup ? 180 : undefined,
      };
    }
    const pool = CHARACTERS.filter((c) => c.id !== 'rowan');
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const dup = progress.unlockedCharacters.includes(pick.id);
    return {
      category: 'character',
      id: pick.id,
      title: `${pick.name} · ${pick.title}`,
      subtitle: dup ? 'Duplicate converted to +260 Coins' : pick.perkLabel,
      rarity: 'Epic',
      duplicateBonusCoins: dup ? 260 : undefined,
    };
  }

  // DLC Crate
  if (roll < 0.55) {
    const pool = DLC_ITEMS.filter((d) => d.id !== 'none');
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const dup = progress.unlockedDlcItems.includes(pick.id);
    return {
      category: 'dlc',
      id: pick.id,
      title: pick.name,
      subtitle: dup ? 'Duplicate converted to +350 Coins' : pick.description,
      rarity: 'Mythic',
      duplicateBonusCoins: dup ? 350 : undefined,
    };
  }
  const mythicWeapon = WEAPONS.find((w) => w.id === 'mythic_timberbane') ?? WEAPONS[WEAPONS.length - 1];
  const dup = progress.unlockedWeapons.includes(mythicWeapon.id);
  return {
    category: 'weapon',
    id: mythicWeapon.id,
    title: mythicWeapon.name,
    subtitle: dup ? 'Duplicate converted to +400 Coins' : mythicWeapon.description,
    rarity: 'Mythic',
    duplicateBonusCoins: dup ? 400 : undefined,
  };
}

export interface TitleDef {
  id: string;
  label: string;
  category: 'Milestone' | 'Rank';
  requirementText: string;
  color: string;
}

export const LEVEL_MILESTONES = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110] as const;

export const ALL_TITLES: TitleDef[] = [
  ...LEVEL_MILESTONES.map((lvl) => ({
    id: `${lvl} Level`,
    label: `${lvl} Level`,
    category: 'Milestone' as const,
    requirementText: `Clear Level ${lvl}`,
    color: lvl >= 100 ? '#FACC15' : lvl >= 60 ? '#FB7185' : '#38BDF8',
  })),
  ...RANKS.map((r) => ({
    id: r.name,
    label: r.name,
    category: 'Rank' as const,
    requirementText: `Reach Rank ${r.tier}`,
    color: r.color,
  })),
];

export function computeUnlockedTitles(
  levelStars: Record<string, number>,
  highestUnlockedLevel: number,
  rankTier: number,
  unlockedAllAt100: boolean,
): string[] {
  const unlocked = new Set<string>(['Timber Recruit']);
  for (const rank of RANKS) {
    if (rank.tier <= rankTier) {
      unlocked.add(rank.name);
    }
  }
  for (const lvl of LEVEL_MILESTONES) {
    if (
      (levelStars[String(lvl)] ?? 0) >= 1 ||
      highestUnlockedLevel > lvl ||
      (lvl <= 100 && unlockedAllAt100)
    ) {
      unlocked.add(`${lvl} Level`);
    }
  }
  return Array.from(unlocked);
}

export function formatClearTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '--';
  const totalSec = ms / 1000;
  if (totalSec < 60) {
    return `${totalSec.toFixed(2)}s`;
  }
  const mins = Math.floor(totalSec / 60);
  const remSec = (totalSec % 60).toFixed(1).padStart(4, '0');
  return `${mins}m ${remSec}s`;
}

export const BODY_ASSET_GALLERY = [
  {
    id: 'hero',
    title: 'Fortress Commander',
    subtitle: 'Full Hero Body Armor & Timber Battle Axe',
    src: '/src/assets/images/hero_commander_body_1797431739246.jpg',
  },
  {
    id: 'horde',
    title: 'Undead Legion',
    subtitle: 'Zombies, Skeletons, Phantom Ghosts & Vampires',
    src: '/src/assets/images/undead_horde_bodies_1797431743334.jpg',
  },
  {
    id: 'boss',
    title: 'Boss Overlord',
    subtitle: 'Crypt Skeleton King & Siege Bosses (Every 10 Levels)',
    src: '/src/assets/images/boss_overlord_body_1797431742275.jpg',
  },
  {
    id: 'dragon',
    title: 'Elder Sovereign Dragon',
    subtitle: 'Dragon Breath Wyrms (Levels 91–110)',
    src: '/src/assets/images/elder_dragon_body_1797431742629.jpg',
  },
] as const;

export function createDefaultProgress(uid: string, displayName: string): PlayerProgress {
  return {
    uid,
    displayName: (displayName || 'Woodcutter').slice(0, 64),
    avatarDataUrl: '',
    unlockedTitles: ['Timber Recruit'],
    equippedTitle: 'Timber Recruit',
    levelBestTimesMs: {},
    tutorialCompleted: false,
    allyAidActiveUntil: 0,
    allyAidFromName: '',
    coins: 120,
    rubies: 25,
    rankXp: 0,
    rankTier: 1,
    highestUnlockedLevel: 1,
    levelStars: {},
    unlockedAllAt100: false,
    axeLevel: 1,
    cutSpeedLevel: 1,
    buildSpeedLevel: 1,
    wallUpgradeLevel: 1,
    unlockedWeapons: ['iron_hatchet'],
    equippedWeapon: 'iron_hatchet',
    unlockedEnchantments: ['none'],
    equippedEnchantment: 'none',
    unlockedCharacters: ['rowan'],
    equippedCharacter: 'rowan',
    unlockedAccessories: ['none'],
    equippedAccessory: 'none',
    unlockedDlcItems: ['none'],
    equippedDlcItem: 'none',
    baseSlots: DEFAULT_BASE_SLOTS.map((s) => ({ ...s })),
  };
}

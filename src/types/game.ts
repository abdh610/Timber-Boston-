export type GameScreen = 'TITLE' | 'HUB' | 'BATTLE' | 'PVP_BATTLE';
export type BattleStatus = 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

export type CharacterId = 'rowan' | 'bram' | 'mira' | 'thorn' | 'valkyrie';
export type AccessoryId =
  | 'none'
  | 'ranger_hood'
  | 'viking_horns'
  | 'brass_goggles'
  | 'lantern_pack'
  | 'golden_crown'
  | 'dragon_crest';

export type WeaponId =
  | 'iron_hatchet'
  | 'twin_greataxe'
  | 'clockwork_saw'
  | 'frostbite_cleaver'
  | 'dragon_halberd'
  | 'mythic_timberbane';

export type EnchantmentId =
  | 'none'
  | 'ember_edge'
  | 'frost_bite'
  | 'storm_caller'
  | 'vampiric_timber'
  | 'fortune_cleave'
  | 'siege_breaker';

export type DlcItemId =
  | 'none'
  | 'emerald_dragon_set'
  | 'clockwork_steam_pack'
  | 'astral_cape'
  | 'obsidian_banner';

export type BuildingType =
  | 'keep'
  | 'ballista_tower'
  | 'stone_mortar'
  | 'repeater_turret'
  | 'arcane_spire'
  | 'auto_catapult'
  | 'dragon_flak'
  | 'windmill'
  | 'ruby_vault';

export interface BaseSlot {
  id: string;
  type: BuildingType;
  gridX: number;
  gridY: number;
  level: number;
}

export interface PlayerProgress {
  uid: string;
  displayName: string;
  avatarDataUrl: string;
  unlockedTitles: string[];
  equippedTitle: string;
  levelBestTimesMs: Record<string, number>;
  tutorialCompleted: boolean;
  allyAidActiveUntil: number;
  allyAidFromName: string;
  coins: number;
  rubies: number;
  rankXp: number;
  rankTier: number;
  highestUnlockedLevel: number;
  levelStars: Record<string, number>;
  unlockedAllAt100: boolean;
  axeLevel: number;
  cutSpeedLevel: number;
  buildSpeedLevel: number;
  wallUpgradeLevel: number;
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  unlockedEnchantments: EnchantmentId[];
  equippedEnchantment: EnchantmentId;
  unlockedCharacters: CharacterId[];
  equippedCharacter: CharacterId;
  unlockedAccessories: AccessoryId[];
  equippedAccessory: AccessoryId;
  unlockedDlcItems: DlcItemId[];
  equippedDlcItem: DlcItemId;
  baseSlots: BaseSlot[];
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  equippedTitle: string;
  avatarDataUrl: string;
  rankTier: number;
  rankXp: number;
  basePower: number;
  highestUnlockedLevel: number;
  equippedCharacter: CharacterId;
}

export interface WorldRecordEntry {
  stageId: number;
  holderUid: string;
  displayName: string;
  equippedTitle: string;
  equippedCharacter: CharacterId;
  bestTimeMs: number;
}

export interface PublicBaseSnapshot {
  uid: string;
  displayName: string;
  equippedTitle: string;
  avatarDataUrl: string;
  rankTier: number;
  rankXp: number;
  basePower: number;
  highestUnlockedLevel: number;
  equippedCharacter: CharacterId;
  equippedWeapon: WeaponId;
  equippedEnchantment: EnchantmentId;
  equippedAccessory: AccessoryId;
  equippedDlcItem: DlcItemId;
  wallUpgradeLevel: number;
  baseSlots: BaseSlot[];
  allyAidActiveUntil: number;
}

export interface AllyLink {
  id: string;
  pairKey: string;
  members: string[];
  requesterUid: string;
  recipientUid: string;
  requesterName: string;
  recipientName: string;
  requesterTitle: string;
  recipientTitle: string;
  status: 'pending' | 'accepted';
}

export interface AllyGift {
  id: string;
  senderUid: string;
  senderName: string;
  recipientUid: string;
  kind: 'coins' | 'rubies' | 'special_crate' | 'defense_aid';
  amount: number;
  claimed: boolean;
}

export type EnemyType =
  | 'zombie_shambler'
  | 'zombie_ghoul'
  | 'zombie_plague'
  | 'big_zombie_hulk'
  | 'big_zombie_abomination'
  | 'big_zombie_goliath'
  | 'skeleton_archer'
  | 'skeleton_crossbow'
  | 'skeleton_boneguard'
  | 'skeleton_bombardier'
  | 'ghost_wisp'
  | 'ghost_banshee'
  | 'ghost_wraith'
  | 'vampire_stalker'
  | 'vampire_aristocrat'
  | 'vampire_batlord'
  | 'dragon_ember'
  | 'dragon_frost'
  | 'dragon_obsidian'
  | 'boss_crypt_king'
  | 'boss_plague_colossus'
  | 'boss_vampire_count'
  | 'boss_phantom_sovereign'
  | 'dragon_elder_boss';

export interface WaveSpawnGroup {
  type: EnemyType;
  count: number;
  interval: number;
}

export interface WaveConfig {
  groups: WaveSpawnGroup[];
  delayBefore: number;
}

export type LogType = 'pine' | 'oak' | 'ironwood';

export interface StageConfig {
  id: number;
  name: string;
  chapterName: string;
  description: string;
  isBoss: boolean;
  bossTitle?: string;
  rewardCoins: number;
  rewardRubies: number;
  rankXpWin: number;
  rankXpLoss: number;
  logSpeedMultiplier: number;
  logTypes: LogType[];
  turfColor: string;
  accentColor: string;
  waves: WaveConfig[];
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  perkLabel: string;
  costCoins: number;
  skinColor: string;
  tunicColor: string;
  trimColor: string;
  hairColor: string;
  bonusWallHpPct: number;
  bonusCutSpeedPct: number;
  bonusCatapultPct: number;
}

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  description: string;
  costCoins: number;
  accentColor: string;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Mythic';
  damageMultiplier: number;
  description: string;
  bladeColor: string;
  glowColor: string;
}

export interface EnchantmentDef {
  id: EnchantmentId;
  name: string;
  element: string;
  color: string;
  description: string;
}

export interface DlcItemDef {
  id: DlcItemId;
  name: string;
  description: string;
  bannerColor: string;
  auraColor: string;
}

export interface BuildingDef {
  type: BuildingType;
  name: string;
  role: string;
  description: string;
  rubyCostBase: number;
  coinCostBase: number;
  maxLevel: number;
  color: string;
}

export interface BattleHudSnapshot {
  wood: number;
  wallHp: number;
  wallMaxHp: number;
  wallTier: number;
  tierProgress: number;
  tierTarget: number;
  waveIndex: number;
  totalWaves: number;
  enemiesRemaining: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  buildCooldownPct: number;
  launchCooldownPct: number;
  coinsEarnedSoFar: number;
  elapsedMs: number;
  allyAidActive: boolean;
}

export interface CrateRewardResult {
  category: 'weapon' | 'enchantment' | 'dlc' | 'character' | 'accessory' | 'rubies' | 'coins';
  id: string;
  title: string;
  subtitle: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Mythic';
  duplicateBonusCoins?: number;
  amount?: number;
}

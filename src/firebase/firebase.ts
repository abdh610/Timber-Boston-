import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ACCESSORIES,
  ALL_TITLES,
  BUILDINGS,
  CHARACTERS,
  DEFAULT_BASE_SLOTS,
  DLC_ITEMS,
  ENCHANTMENTS,
  MAX_UPGRADE_LEVEL,
  TOTAL_LEVELS,
  WEAPONS,
  computeBaseStats,
  computeUnlockedTitles,
  createDefaultProgress,
  getRankFromXp,
} from '../data/gameCatalog';
import type {
  AccessoryId,
  AllyGift,
  AllyLink,
  BaseSlot,
  BuildingType,
  CharacterId,
  DlcItemId,
  EnchantmentId,
  LeaderboardEntry,
  PlayerProgress,
  PublicBaseSnapshot,
  WeaponId,
  WorldRecordEntry,
} from '../types/game';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

const VALID_CHARS = new Set<string>(CHARACTERS.map((c) => c.id));
const VALID_ACCS = new Set<string>(ACCESSORIES.map((a) => a.id));
const VALID_WEAPONS = new Set<string>(WEAPONS.map((w) => w.id));
const VALID_ENCHANTS = new Set<string>(ENCHANTMENTS.map((e) => e.id));
const VALID_DLC = new Set<string>(DLC_ITEMS.map((d) => d.id));
const VALID_BUILDINGS = new Set<string>(BUILDINGS.map((b) => b.type));
const VALID_TITLES = new Set<string>(ALL_TITLES.map((t) => t.id));

function sanitizeDisplayName(name: string | null | undefined): string {
  const trimmed = (name ?? '').trim().slice(0, 64);
  return trimmed.length > 0 ? trimmed : 'Woodcutter';
}

export function sanitizeAvatarDataUrl(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 49000) return '';
  if (/^data:image\/(jpeg|png|webp);base64,.+$/.test(raw)) {
    return raw;
  }
  return '';
}

function sanitizeBaseSlots(rawSlots: unknown): BaseSlot[] {
  let baseSlots: BaseSlot[] = DEFAULT_BASE_SLOTS.map((s) => ({ ...s }));
  if (Array.isArray(rawSlots) && rawSlots.length === 8) {
    baseSlots = rawSlots.map((slot, idx) => {
      const fallback = DEFAULT_BASE_SLOTS[idx];
      const slotObj = slot as Partial<BaseSlot> | null | undefined;
      const bType =
        typeof slotObj?.type === 'string' && VALID_BUILDINGS.has(slotObj.type)
          ? (slotObj.type as BuildingType)
          : fallback.type;
      return {
        id: typeof slotObj?.id === 'string' ? slotObj.id.slice(0, 24) : fallback.id,
        type: bType,
        gridX: Math.max(0, Math.min(3, Math.round(Number(slotObj?.gridX ?? fallback.gridX)))),
        gridY: Math.max(0, Math.min(2, Math.round(Number(slotObj?.gridY ?? fallback.gridY)))),
        level: Math.max(1, Math.min(12, Math.round(Number(slotObj?.level ?? 1)))),
      };
    });
  }
  return baseSlots;
}

export function sanitizeProgress(
  raw: Partial<PlayerProgress>,
  uid: string,
  fallbackName: string,
): PlayerProgress {
  const unlockedChars = Array.isArray(raw.unlockedCharacters)
    ? raw.unlockedCharacters.filter((c): c is CharacterId => typeof c === 'string' && VALID_CHARS.has(c))
    : ['rowan' as CharacterId];
  if (!unlockedChars.includes('rowan')) unlockedChars.unshift('rowan');
  const uniqueChars = Array.from(new Set(unlockedChars)).slice(0, 15) as CharacterId[];

  const equippedCharacter =
    typeof raw.equippedCharacter === 'string' &&
    uniqueChars.includes(raw.equippedCharacter as CharacterId)
      ? (raw.equippedCharacter as CharacterId)
      : 'rowan';

  const unlockedAccs = Array.isArray(raw.unlockedAccessories)
    ? raw.unlockedAccessories.filter((a): a is AccessoryId => typeof a === 'string' && VALID_ACCS.has(a))
    : ['none' as AccessoryId];
  if (!unlockedAccs.includes('none')) unlockedAccs.unshift('none');
  const uniqueAccs = Array.from(new Set(unlockedAccs)).slice(0, 20) as AccessoryId[];

  const equippedAccessory =
    typeof raw.equippedAccessory === 'string' &&
    uniqueAccs.includes(raw.equippedAccessory as AccessoryId)
      ? (raw.equippedAccessory as AccessoryId)
      : 'none';

  const unlockedWeapons = Array.isArray(raw.unlockedWeapons)
    ? raw.unlockedWeapons.filter((w): w is WeaponId => typeof w === 'string' && VALID_WEAPONS.has(w))
    : ['iron_hatchet' as WeaponId];
  if (!unlockedWeapons.includes('iron_hatchet')) unlockedWeapons.unshift('iron_hatchet');
  const uniqueWeapons = Array.from(new Set(unlockedWeapons)).slice(0, 20) as WeaponId[];

  const equippedWeapon =
    typeof raw.equippedWeapon === 'string' && uniqueWeapons.includes(raw.equippedWeapon as WeaponId)
      ? (raw.equippedWeapon as WeaponId)
      : 'iron_hatchet';

  const unlockedEnchants = Array.isArray(raw.unlockedEnchantments)
    ? raw.unlockedEnchantments.filter(
        (e): e is EnchantmentId => typeof e === 'string' && VALID_ENCHANTS.has(e),
      )
    : ['none' as EnchantmentId];
  if (!unlockedEnchants.includes('none')) unlockedEnchants.unshift('none');
  const uniqueEnchants = Array.from(new Set(unlockedEnchants)).slice(0, 15) as EnchantmentId[];

  const equippedEnchantment =
    typeof raw.equippedEnchantment === 'string' &&
    uniqueEnchants.includes(raw.equippedEnchantment as EnchantmentId)
      ? (raw.equippedEnchantment as EnchantmentId)
      : 'none';

  const unlockedDlc = Array.isArray(raw.unlockedDlcItems)
    ? raw.unlockedDlcItems.filter((d): d is DlcItemId => typeof d === 'string' && VALID_DLC.has(d))
    : ['none' as DlcItemId];
  if (!unlockedDlc.includes('none')) unlockedDlc.unshift('none');
  const uniqueDlc = Array.from(new Set(unlockedDlc)).slice(0, 15) as DlcItemId[];

  const equippedDlcItem =
    typeof raw.equippedDlcItem === 'string' && uniqueDlc.includes(raw.equippedDlcItem as DlcItemId)
      ? (raw.equippedDlcItem as DlcItemId)
      : 'none';

  const cleanStars: Record<string, number> = {};
  if (raw.levelStars && typeof raw.levelStars === 'object') {
    for (let i = 1; i <= TOTAL_LEVELS; i += 1) {
      const k = String(i);
      const val = (raw.levelStars as Record<string, unknown>)[k];
      if (typeof val === 'number' && Number.isFinite(val)) {
        cleanStars[k] = Math.max(1, Math.min(3, Math.round(val)));
      }
    }
  }

  const cleanBestTimes: Record<string, number> = {};
  if (raw.levelBestTimesMs && typeof raw.levelBestTimesMs === 'object') {
    for (let i = 1; i <= TOTAL_LEVELS; i += 1) {
      const k = String(i);
      const val = (raw.levelBestTimesMs as Record<string, unknown>)[k];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        cleanBestTimes[k] = Math.max(1000, Math.min(3600000, Math.round(val)));
      }
    }
  }

  const baseSlots = sanitizeBaseSlots(raw.baseSlots);
  const rankXp = Math.max(0, Math.min(9999999, Math.round(Number(raw.rankXp ?? 0))));
  const rankInfo = getRankFromXp(rankXp);
  const highestUnlockedLevel = Math.max(
    1,
    Math.min(TOTAL_LEVELS, Math.round(Number(raw.highestUnlockedLevel ?? 1))),
  );
  const unlockedAllAt100 = Boolean(raw.unlockedAllAt100);

  const computedTitles = computeUnlockedTitles(
    cleanStars,
    highestUnlockedLevel,
    rankInfo.tier,
    unlockedAllAt100,
  );
  const existingValidTitles = Array.isArray(raw.unlockedTitles)
    ? raw.unlockedTitles.filter((t): t is string => typeof t === 'string' && VALID_TITLES.has(t))
    : [];
  const unlockedTitles = Array.from(new Set([...computedTitles, ...existingValidTitles])).slice(0, 40);

  const equippedTitle =
    typeof raw.equippedTitle === 'string' &&
    unlockedTitles.includes(raw.equippedTitle) &&
    raw.equippedTitle.length <= 48
      ? raw.equippedTitle
      : unlockedTitles[0] ?? 'Timber Recruit';

  return {
    uid,
    displayName: sanitizeDisplayName(typeof raw.displayName === 'string' ? raw.displayName : fallbackName),
    avatarDataUrl: sanitizeAvatarDataUrl(raw.avatarDataUrl),
    unlockedTitles,
    equippedTitle,
    levelBestTimesMs: cleanBestTimes,
    tutorialCompleted: Boolean(raw.tutorialCompleted),
    allyAidActiveUntil: Math.max(0, Math.round(Number(raw.allyAidActiveUntil ?? 0))),
    allyAidFromName:
      typeof raw.allyAidFromName === 'string' ? raw.allyAidFromName.trim().slice(0, 64) : '',
    coins: Math.max(0, Math.min(9999999, Math.round(Number(raw.coins ?? 120)))),
    rubies: Math.max(0, Math.min(9999999, Math.round(Number(raw.rubies ?? 25)))),
    rankXp,
    rankTier: rankInfo.tier,
    highestUnlockedLevel,
    levelStars: cleanStars,
    unlockedAllAt100,
    axeLevel: Math.max(1, Math.min(MAX_UPGRADE_LEVEL, Math.round(Number(raw.axeLevel ?? 1)))),
    cutSpeedLevel: Math.max(
      1,
      Math.min(MAX_UPGRADE_LEVEL, Math.round(Number(raw.cutSpeedLevel ?? 1))),
    ),
    buildSpeedLevel: Math.max(
      1,
      Math.min(MAX_UPGRADE_LEVEL, Math.round(Number(raw.buildSpeedLevel ?? 1))),
    ),
    wallUpgradeLevel: Math.max(
      1,
      Math.min(MAX_UPGRADE_LEVEL, Math.round(Number(raw.wallUpgradeLevel ?? 1))),
    ),
    unlockedWeapons: uniqueWeapons,
    equippedWeapon,
    unlockedEnchantments: uniqueEnchants,
    equippedEnchantment,
    unlockedCharacters: uniqueChars,
    equippedCharacter,
    unlockedAccessories: uniqueAccs,
    equippedAccessory,
    unlockedDlcItems: uniqueDlc,
    equippedDlcItem,
    baseSlots,
  };
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function syncLeaderboardEntry(progress: PlayerProgress): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== progress.uid) return;
  const path = `leaderboard/${progress.uid}`;
  const { basePower } = computeBaseStats(progress.baseSlots, progress.wallUpgradeLevel);
  try {
    await setDoc(doc(db, 'leaderboard', progress.uid), {
      uid: progress.uid,
      displayName: sanitizeDisplayName(progress.displayName),
      equippedTitle: (progress.equippedTitle || 'Timber Recruit').slice(0, 48),
      avatarDataUrl: sanitizeAvatarDataUrl(progress.avatarDataUrl),
      rankTier: Math.max(1, Math.min(20, progress.rankTier)),
      rankXp: Math.max(0, Math.min(9999999, progress.rankXp)),
      basePower: Math.max(1, Math.min(9999999, basePower)),
      highestUnlockedLevel: Math.max(1, Math.min(TOTAL_LEVELS, progress.highestUnlockedLevel)),
      equippedCharacter: progress.equippedCharacter,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncPublicBase(progress: PlayerProgress): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== progress.uid) return;
  const path = `publicBases/${progress.uid}`;
  const { basePower } = computeBaseStats(progress.baseSlots, progress.wallUpgradeLevel);
  try {
    await setDoc(doc(db, 'publicBases', progress.uid), {
      uid: progress.uid,
      displayName: sanitizeDisplayName(progress.displayName),
      equippedTitle: (progress.equippedTitle || 'Timber Recruit').slice(0, 48),
      avatarDataUrl: sanitizeAvatarDataUrl(progress.avatarDataUrl),
      rankTier: Math.max(1, Math.min(20, progress.rankTier)),
      rankXp: Math.max(0, Math.min(9999999, progress.rankXp)),
      basePower: Math.max(1, Math.min(9999999, basePower)),
      highestUnlockedLevel: Math.max(1, Math.min(TOTAL_LEVELS, progress.highestUnlockedLevel)),
      equippedCharacter: progress.equippedCharacter,
      equippedWeapon: progress.equippedWeapon,
      equippedEnchantment: progress.equippedEnchantment,
      equippedAccessory: progress.equippedAccessory,
      equippedDlcItem: progress.equippedDlcItem,
      wallUpgradeLevel: Math.max(1, Math.min(MAX_UPGRADE_LEVEL, progress.wallUpgradeLevel)),
      baseSlots: sanitizeBaseSlots(progress.baseSlots),
      allyAidActiveUntil: Math.max(0, Math.round(progress.allyAidActiveUntil || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchGlobalLeaderboard(): Promise<LeaderboardEntry[]> {
  if (!auth.currentUser) return [];
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('rankTier', '>=', 1),
      orderBy('rankTier', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      entries.push({
        uid: String(d.uid ?? docSnap.id),
        displayName: String(d.displayName ?? 'Woodcutter'),
        equippedTitle: String(d.equippedTitle ?? 'Timber Recruit'),
        avatarDataUrl: sanitizeAvatarDataUrl(d.avatarDataUrl),
        rankTier: Number(d.rankTier ?? 1),
        rankXp: Number(d.rankXp ?? 0),
        basePower: Number(d.basePower ?? 100),
        highestUnlockedLevel: Number(d.highestUnlockedLevel ?? 1),
        equippedCharacter: (d.equippedCharacter as CharacterId) ?? 'rowan',
      });
    });
    entries.sort((a, b) => b.rankXp - a.rankXp || b.basePower - a.basePower);
    return entries;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchShowcaseBases(): Promise<PublicBaseSnapshot[]> {
  if (!auth.currentUser) return [];
  const path = 'publicBases';
  try {
    const q = query(
      collection(db, path),
      where('basePower', '>=', 1),
      orderBy('basePower', 'desc'),
      limit(40),
    );
    const snap = await getDocs(q);
    const bases: PublicBaseSnapshot[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      bases.push({
        uid: String(d.uid ?? docSnap.id),
        displayName: String(d.displayName ?? 'Woodcutter'),
        equippedTitle: String(d.equippedTitle ?? 'Timber Recruit'),
        avatarDataUrl: sanitizeAvatarDataUrl(d.avatarDataUrl),
        rankTier: Number(d.rankTier ?? 1),
        rankXp: Number(d.rankXp ?? 0),
        basePower: Number(d.basePower ?? 100),
        highestUnlockedLevel: Number(d.highestUnlockedLevel ?? 1),
        equippedCharacter: (d.equippedCharacter as CharacterId) ?? 'rowan',
        equippedWeapon: (d.equippedWeapon as WeaponId) ?? 'iron_hatchet',
        equippedEnchantment: (d.equippedEnchantment as EnchantmentId) ?? 'none',
        equippedAccessory: (d.equippedAccessory as AccessoryId) ?? 'none',
        equippedDlcItem: (d.equippedDlcItem as DlcItemId) ?? 'none',
        wallUpgradeLevel: Number(d.wallUpgradeLevel ?? 1),
        baseSlots: sanitizeBaseSlots(d.baseSlots),
        allyAidActiveUntil: Number(d.allyAidActiveUntil ?? 0),
      });
    });
    return bases;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadOrCreateUserProgress(
  user: User,
  localGuestProgress?: PlayerProgress | null,
): Promise<PlayerProgress> {
  const docPath = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const rawData = snap.data() as Record<string, unknown>;
      const sanitized = sanitizeProgress(
        rawData as Partial<PlayerProgress>,
        user.uid,
        user.displayName ?? 'Woodcutter',
      );
      const needsMigration =
        rawData.avatarDataUrl === undefined ||
        rawData.unlockedTitles === undefined ||
        rawData.equippedTitle === undefined ||
        rawData.levelBestTimesMs === undefined ||
        rawData.tutorialCompleted === undefined ||
        rawData.allyAidActiveUntil === undefined ||
        rawData.allyAidFromName === undefined;
      if (needsMigration) {
        await updateDoc(docRef, {
          avatarDataUrl: sanitized.avatarDataUrl,
          unlockedTitles: sanitized.unlockedTitles,
          equippedTitle: sanitized.equippedTitle,
          levelBestTimesMs: sanitized.levelBestTimesMs,
          tutorialCompleted: sanitized.tutorialCompleted,
          allyAidActiveUntil: sanitized.allyAidActiveUntil,
          allyAidFromName: sanitized.allyAidFromName,
          updatedAt: serverTimestamp(),
        });
      }
      void syncLeaderboardEntry(sanitized);
      void syncPublicBase(sanitized);
      return sanitized;
    }
    const base = localGuestProgress
      ? sanitizeProgress(
          localGuestProgress,
          user.uid,
          user.displayName ?? localGuestProgress.displayName,
        )
      : createDefaultProgress(user.uid, sanitizeDisplayName(user.displayName));

    await setDoc(docRef, {
      ...base,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    void syncLeaderboardEntry(base);
    void syncPublicBase(base);
    return base;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function syncBattleOutcome(progress: PlayerProgress): Promise<void> {
  const docPath = `users/${progress.uid}`;
  try {
    await updateDoc(doc(db, 'users', progress.uid), {
      coins: progress.coins,
      rubies: progress.rubies,
      rankXp: progress.rankXp,
      rankTier: progress.rankTier,
      highestUnlockedLevel: progress.highestUnlockedLevel,
      levelStars: progress.levelStars,
      levelBestTimesMs: progress.levelBestTimesMs,
      unlockedAllAt100: progress.unlockedAllAt100,
      unlockedTitles: progress.unlockedTitles,
      unlockedWeapons: progress.unlockedWeapons,
      unlockedEnchantments: progress.unlockedEnchantments,
      unlockedCharacters: progress.unlockedCharacters,
      unlockedAccessories: progress.unlockedAccessories,
      unlockedDlcItems: progress.unlockedDlcItems,
      updatedAt: serverTimestamp(),
    });
    await syncLeaderboardEntry(progress);
    await syncPublicBase(progress);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function syncForgeUpgrades(progress: PlayerProgress): Promise<void> {
  const docPath = `users/${progress.uid}`;
  try {
    await updateDoc(doc(db, 'users', progress.uid), {
      coins: progress.coins,
      rubies: progress.rubies,
      axeLevel: progress.axeLevel,
      cutSpeedLevel: progress.cutSpeedLevel,
      buildSpeedLevel: progress.buildSpeedLevel,
      wallUpgradeLevel: progress.wallUpgradeLevel,
      updatedAt: serverTimestamp(),
    });
    await syncPublicBase(progress);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function syncGearAndCrates(progress: PlayerProgress): Promise<void> {
  const docPath = `users/${progress.uid}`;
  try {
    await updateDoc(doc(db, 'users', progress.uid), {
      coins: progress.coins,
      rubies: progress.rubies,
      unlockedWeapons: progress.unlockedWeapons,
      equippedWeapon: progress.equippedWeapon,
      unlockedEnchantments: progress.unlockedEnchantments,
      equippedEnchantment: progress.equippedEnchantment,
      unlockedCharacters: progress.unlockedCharacters,
      equippedCharacter: progress.equippedCharacter,
      unlockedAccessories: progress.unlockedAccessories,
      equippedAccessory: progress.equippedAccessory,
      unlockedDlcItems: progress.unlockedDlcItems,
      equippedDlcItem: progress.equippedDlcItem,
      allyAidActiveUntil: progress.allyAidActiveUntil,
      allyAidFromName: progress.allyAidFromName,
      updatedAt: serverTimestamp(),
    });
    await syncLeaderboardEntry(progress);
    await syncPublicBase(progress);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function syncBaseCustomization(progress: PlayerProgress): Promise<void> {
  const docPath = `users/${progress.uid}`;
  try {
    await updateDoc(doc(db, 'users', progress.uid), {
      coins: progress.coins,
      rubies: progress.rubies,
      baseSlots: progress.baseSlots,
      wallUpgradeLevel: progress.wallUpgradeLevel,
      updatedAt: serverTimestamp(),
    });
    await syncLeaderboardEntry(progress);
    await syncPublicBase(progress);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function syncProfileAndTutorial(progress: PlayerProgress): Promise<void> {
  const docPath = `users/${progress.uid}`;
  try {
    await updateDoc(doc(db, 'users', progress.uid), {
      displayName: sanitizeDisplayName(progress.displayName),
      avatarDataUrl: sanitizeAvatarDataUrl(progress.avatarDataUrl),
      equippedTitle: progress.equippedTitle,
      unlockedTitles: progress.unlockedTitles,
      tutorialCompleted: progress.tutorialCompleted,
      updatedAt: serverTimestamp(),
    });
    await syncLeaderboardEntry(progress);
    await syncPublicBase(progress);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function submitWorldRecordIfFaster(
  progress: PlayerProgress,
  stageId: number,
  clearTimeMs: number,
): Promise<{ isNewWorldRecord: boolean; record: WorldRecordEntry | null }> {
  if (!auth.currentUser || auth.currentUser.uid !== progress.uid) {
    return { isNewWorldRecord: false, record: null };
  }
  const safeStageId = Math.max(1, Math.min(TOTAL_LEVELS, Math.round(stageId)));
  const safeTimeMs = Math.max(1000, Math.min(3600000, Math.round(clearTimeMs)));
  const path = `worldRecords/${safeStageId}`;
  const docRef = doc(db, 'worldRecords', String(safeStageId));

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (snap.exists()) {
        const cur = snap.data();
        const curBest = Number(cur.bestTimeMs ?? 3600000);
        if (safeTimeMs >= curBest) {
          return {
            isNewWorldRecord: false,
            record: {
              stageId: safeStageId,
              holderUid: String(cur.holderUid ?? ''),
              displayName: String(cur.displayName ?? 'Woodcutter'),
              equippedTitle: String(cur.equippedTitle ?? 'Timber Recruit'),
              equippedCharacter: (cur.equippedCharacter as CharacterId) ?? 'rowan',
              bestTimeMs: curBest,
            },
          };
        }
      }
      const nextRecord: WorldRecordEntry = {
        stageId: safeStageId,
        holderUid: progress.uid,
        displayName: sanitizeDisplayName(progress.displayName),
        equippedTitle: (progress.equippedTitle || 'Timber Recruit').slice(0, 48),
        equippedCharacter: progress.equippedCharacter,
        bestTimeMs: safeTimeMs,
      };
      tx.set(docRef, {
        ...nextRecord,
        updatedAt: serverTimestamp(),
      });
      return { isNewWorldRecord: true, record: nextRecord };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchWorldRecords(): Promise<Record<number, WorldRecordEntry>> {
  if (!auth.currentUser) return {};
  const path = 'worldRecords';
  try {
    const q = query(collection(db, path), where('bestTimeMs', '>', 0), limit(110));
    const snap = await getDocs(q);
    const map: Record<number, WorldRecordEntry> = {};
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const stageId = Number(d.stageId ?? docSnap.id);
      if (stageId >= 1 && stageId <= TOTAL_LEVELS) {
        map[stageId] = {
          stageId,
          holderUid: String(d.holderUid ?? ''),
          displayName: String(d.displayName ?? 'Woodcutter'),
          equippedTitle: String(d.equippedTitle ?? 'Timber Recruit'),
          equippedCharacter: (d.equippedCharacter as CharacterId) ?? 'rowan',
          bestTimeMs: Number(d.bestTimeMs ?? 0),
        };
      }
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyAllies(uid: string): Promise<AllyLink[]> {
  if (!auth.currentUser) return [];
  const path = 'allies';
  try {
    const q = query(collection(db, path), where('members', 'array-contains', uid), limit(50));
    const snap = await getDocs(q);
    const links: AllyLink[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      links.push({
        id: String(d.id ?? docSnap.id),
        pairKey: String(d.pairKey ?? docSnap.id),
        members: Array.isArray(d.members) ? d.members.map(String) : [],
        requesterUid: String(d.requesterUid ?? ''),
        recipientUid: String(d.recipientUid ?? ''),
        requesterName: String(d.requesterName ?? 'Commander'),
        recipientName: String(d.recipientName ?? 'Commander'),
        requesterTitle: String(d.requesterTitle ?? 'Timber Recruit'),
        recipientTitle: String(d.recipientTitle ?? 'Timber Recruit'),
        status: d.status === 'accepted' ? 'accepted' : 'pending',
      });
    });
    return links;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendAllyRequest(
  myProgress: PlayerProgress,
  target: { uid: string; displayName: string; equippedTitle: string },
): Promise<AllyLink | null> {
  if (!auth.currentUser || auth.currentUser.uid !== myProgress.uid) return null;
  if (!target.uid || target.uid === myProgress.uid) return null;

  const sortedMembers = [myProgress.uid, target.uid].sort();
  const allyId = sortedMembers.join('__');
  const path = `allies/${allyId}`;
  const ref = doc(db, 'allies', allyId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const d = existing.data();
      return {
        id: String(d.id ?? allyId),
        pairKey: String(d.pairKey ?? allyId),
        members: Array.isArray(d.members) ? d.members.map(String) : sortedMembers,
        requesterUid: String(d.requesterUid ?? ''),
        recipientUid: String(d.recipientUid ?? ''),
        requesterName: String(d.requesterName ?? ''),
        recipientName: String(d.recipientName ?? ''),
        requesterTitle: String(d.requesterTitle ?? 'Timber Recruit'),
        recipientTitle: String(d.recipientTitle ?? 'Timber Recruit'),
        status: d.status === 'accepted' ? 'accepted' : 'pending',
      };
    }

    const payload: AllyLink = {
      id: allyId,
      pairKey: allyId,
      members: sortedMembers,
      requesterUid: myProgress.uid,
      recipientUid: target.uid,
      requesterName: sanitizeDisplayName(myProgress.displayName),
      recipientName: sanitizeDisplayName(target.displayName),
      requesterTitle: (myProgress.equippedTitle || 'Timber Recruit').slice(0, 48),
      recipientTitle: (target.equippedTitle || 'Timber Recruit').slice(0, 48),
      status: 'pending',
    };

    await setDoc(ref, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptAllyRequest(allyId: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `allies/${allyId}`;
  try {
    await updateDoc(doc(db, 'allies', allyId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeAllyLink(allyId: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `allies/${allyId}`;
  try {
    await deleteDoc(doc(db, 'allies', allyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function sendAllyGift(
  myProgress: PlayerProgress,
  recipientUid: string,
  kind: AllyGift['kind'],
  amount: number,
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== myProgress.uid) return;
  if (!recipientUid || recipientUid === myProgress.uid) return;

  const cleanUidPrefix = myProgress.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12);
  const giftId = `${cleanUidPrefix}_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`;
  const path = `allyGifts/${giftId}`;

  try {
    await setDoc(doc(db, 'allyGifts', giftId), {
      id: giftId,
      senderUid: myProgress.uid,
      senderName: sanitizeDisplayName(myProgress.displayName),
      recipientUid,
      kind,
      amount: Math.max(1, Math.min(500, Math.round(amount))),
      claimed: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyAllyGifts(uid: string): Promise<AllyGift[]> {
  if (!auth.currentUser) return [];
  const path = 'allyGifts';
  try {
    const q = query(collection(db, path), where('recipientUid', '==', uid), limit(40));
    const snap = await getDocs(q);
    const gifts: AllyGift[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const kind = d.kind;
      if (
        kind === 'coins' ||
        kind === 'rubies' ||
        kind === 'special_crate' ||
        kind === 'defense_aid'
      ) {
        gifts.push({
          id: String(d.id ?? docSnap.id),
          senderUid: String(d.senderUid ?? ''),
          senderName: String(d.senderName ?? 'Ally'),
          recipientUid: String(d.recipientUid ?? uid),
          kind,
          amount: Number(d.amount ?? 1),
          claimed: Boolean(d.claimed),
        });
      }
    });
    return gifts;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markAllyGiftClaimed(giftId: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `allyGifts/${giftId}`;
  try {
    await updateDoc(doc(db, 'allyGifts', giftId), {
      claimed: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

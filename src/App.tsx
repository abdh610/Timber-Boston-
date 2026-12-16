import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Cloud,
  CloudOff,
  Coins,
  Gem,
  Hammer,
  HeartHandshake,
  HelpCircle,
  LogIn,
  PackageOpen,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { AlliesModal } from './components/AlliesModal';
import { BaseBuilderPopover } from './components/BaseBuilderPopover';
import { BaseShowcaseModal } from './components/BaseShowcaseModal';
import { BattleScreen } from './components/BattleScreen';
import { CampaignModal } from './components/CampaignModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ForgeModal } from './components/ForgeModal';
import { FortressHubCanvas } from './components/FortressHubCanvas';
import { LeaderboardModal } from './components/LeaderboardModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWABadges';
import { PlayerAvatar } from './components/PlayerAvatar';
import { ProfileModal } from './components/ProfileModal';
import { PvpArenaScreen } from './components/PvpArenaScreen';
import { RewardedAdOverlay } from './components/RewardedAdOverlay';
import { StoreModal } from './components/StoreModal';
import { TitleScreen } from './components/TitleScreen';
import { TutorialOverlay } from './components/TutorialOverlay';
import {
  ACCESSORIES,
  CHARACTERS,
  DLC_ITEMS,
  ENCHANTMENTS,
  MAX_UPGRADE_LEVEL,
  STAGES,
  WEAPONS,
  computeBaseStats,
  computeUnlockedTitles,
  createDefaultProgress,
  formatClearTime,
  getAxeStats,
  getBuildSpeedStats,
  getBuildingDef,
  getBuildingUpgradeCost,
  getCutSpeedStats,
  getRankFromXp,
  openCrateRoll,
} from './data/gameCatalog';
import {
  acceptAllyRequest,
  auth,
  fetchMyAllies,
  fetchMyAllyGifts,
  fetchShowcaseBases,
  fetchWorldRecords,
  loadOrCreateUserProgress,
  markAllyGiftClaimed,
  removeAllyLink,
  sanitizeAvatarDataUrl,
  sanitizeProgress,
  sendAllyGift,
  sendAllyRequest,
  signInWithGoogle,
  signOutUser,
  submitWorldRecordIfFaster,
  syncBaseCustomization,
  syncBattleOutcome,
  syncForgeUpgrades,
  syncGearAndCrates,
  syncProfileAndTutorial,
} from './firebase/firebase';
import type {
  AccessoryId,
  AllyGift,
  AllyLink,
  BaseSlot,
  BuildingType,
  CharacterId,
  CrateRewardResult,
  DlcItemId,
  EnchantmentId,
  GameScreen,
  PlayerProgress,
  PublicBaseSnapshot,
  StageConfig,
  WeaponId,
  WorldRecordEntry,
} from './types/game';

const GUEST_STORAGE_KEY = 'timber_bastion_guest_v2';

function loadGuestProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      return sanitizeProgress(JSON.parse(raw) as Partial<PlayerProgress>, 'guest', 'Woodcutter');
    }
  } catch {
    // ignore storage parse failures
  }
  return createDefaultProgress('guest', 'Woodcutter');
}

function saveGuestProgress(prog: PlayerProgress) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // ignore storage errors
  }
}

type ActiveModal =
  | 'NONE'
  | 'CAMPAIGN'
  | 'STORE'
  | 'FORGE'
  | 'LEADERBOARD'
  | 'PROFILE'
  | 'SHOWCASE'
  | 'ALLIES';

interface PendingAdReward {
  label: string;
  apply: () => void;
}

function applyCrateReward(prev: PlayerProgress, reward: CrateRewardResult): PlayerProgress {
  let coins = prev.coins + (reward.duplicateBonusCoins ?? 0);
  let rubies = prev.rubies;
  let unlockedWeapons = prev.unlockedWeapons;
  let equippedWeapon = prev.equippedWeapon;
  let unlockedEnchantments = prev.unlockedEnchantments;
  let equippedEnchantment = prev.equippedEnchantment;
  let unlockedCharacters = prev.unlockedCharacters;
  let unlockedAccessories = prev.unlockedAccessories;
  let unlockedDlcItems = prev.unlockedDlcItems;
  let equippedDlcItem = prev.equippedDlcItem;

  if (reward.category === 'weapon' && !reward.duplicateBonusCoins) {
    const wId = reward.id as WeaponId;
    if (!unlockedWeapons.includes(wId)) unlockedWeapons = [...unlockedWeapons, wId];
    equippedWeapon = wId;
  } else if (reward.category === 'enchantment' && !reward.duplicateBonusCoins) {
    const eId = reward.id as EnchantmentId;
    if (!unlockedEnchantments.includes(eId)) unlockedEnchantments = [...unlockedEnchantments, eId];
    equippedEnchantment = eId;
  } else if (reward.category === 'character' && !reward.duplicateBonusCoins) {
    const cId = reward.id as CharacterId;
    if (!unlockedCharacters.includes(cId)) unlockedCharacters = [...unlockedCharacters, cId];
  } else if (reward.category === 'accessory' && !reward.duplicateBonusCoins) {
    const aId = reward.id as AccessoryId;
    if (!unlockedAccessories.includes(aId)) unlockedAccessories = [...unlockedAccessories, aId];
  } else if (reward.category === 'dlc' && !reward.duplicateBonusCoins) {
    const dId = reward.id as DlcItemId;
    if (!unlockedDlcItems.includes(dId)) unlockedDlcItems = [...unlockedDlcItems, dId];
    equippedDlcItem = dId;
  } else if (reward.category === 'rubies') {
    rubies = Math.min(9999999, rubies + (reward.amount ?? 12));
  } else if (reward.category === 'coins') {
    coins = Math.min(9999999, coins + (reward.amount ?? 80));
  }

  return {
    ...prev,
    coins: Math.min(9999999, coins),
    rubies,
    unlockedWeapons,
    equippedWeapon,
    unlockedEnchantments,
    equippedEnchantment,
    unlockedCharacters,
    unlockedAccessories,
    unlockedDlcItems,
    equippedDlcItem,
  };
}

function TimberBastionApp() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [activeModal, setActiveModal] = useState<ActiveModal>('NONE');
  const [activeStage, setActiveStage] = useState<StageConfig>(STAGES[0]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [movingSlotId, setMovingSlotId] = useState<string | null>(null);
  const [pendingAd, setPendingAd] = useState<PendingAdReward | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [tutorialOpen, setTutorialOpen] = useState(false);
  const autoTutorialOfferedRef = useRef(false);
  const [visitingBase, setVisitingBase] = useState<PublicBaseSnapshot | null>(null);
  const [worldRecords, setWorldRecords] = useState<Record<number, WorldRecordEntry>>({});
  const [allyLinks, setAllyLinks] = useState<AllyLink[]>([]);
  const [allyGifts, setAllyGifts] = useState<AllyGift[]>([]);
  const [lastClaimedCrate, setLastClaimedCrate] = useState<CrateRewardResult | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadGuestProgress());
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [syncError, setSyncError] = useState<Error | null>(null);

  if (syncError) {
    throw syncError;
  }

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3000);
  }, []);

  const refreshSocialAndRecords = useCallback(async (uid: string) => {
    try {
      const [links, gifts, records] = await Promise.all([
        fetchMyAllies(uid),
        fetchMyAllyGifts(uid),
        fetchWorldRecords(),
      ]);
      setAllyLinks(links);
      setAllyGifts(gifts);
      setWorldRecords(records);
    } catch {
      // keep existing local state if network fails
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          setAuthBusy(true);
          const guestSnapshot = loadGuestProgress();
          const hasGuestActivity =
            guestSnapshot.coins !== 120 ||
            guestSnapshot.rubies !== 25 ||
            guestSnapshot.highestUnlockedLevel > 1 ||
            guestSnapshot.axeLevel > 1 ||
            Boolean(guestSnapshot.avatarDataUrl) ||
            guestSnapshot.tutorialCompleted;
          const loaded = await loadOrCreateUserProgress(
            nextUser,
            hasGuestActivity ? guestSnapshot : null,
          );
          setProgress(loaded);
          setAuthError(null);
          void refreshSocialAndRecords(nextUser.uid);
        } catch (err) {
          setSyncError(err instanceof Error ? err : new Error(String(err)));
        } finally {
          setAuthBusy(false);
          setAuthReady(true);
        }
      } else {
        setProgress(loadGuestProgress());
        setAllyLinks([]);
        setAllyGifts([]);
        setWorldRecords({});
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [refreshSocialAndRecords]);

  useEffect(() => {
    if (
      screen === 'HUB' &&
      authReady &&
      !progress.tutorialCompleted &&
      !autoTutorialOfferedRef.current
    ) {
      autoTutorialOfferedRef.current = true;
      setTutorialOpen(true);
    }
  }, [authReady, progress.tutorialCompleted, screen]);

  const persistProgress = useCallback(
    (
      updated: PlayerProgress,
      syncFn: (p: PlayerProgress) => Promise<void>,
    ) => {
      if (user) {
        void syncFn(updated).catch((err) => {
          setSyncError(err instanceof Error ? err : new Error(String(err)));
        });
      } else {
        saveGuestProgress(updated);
      }
    },
    [user],
  );

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      setAuthError(
        msg.includes('popup')
          ? 'Sign-in popup was closed. Please allow popups and try again.'
          : msg,
      );
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setVisitingBase(null);
    setProgress(loadGuestProgress());
  };

  // Campaign Victory (including Level 100 Grand Unlock, Titles & Worldwide Speed Records!)
  const handleCompleteVictory = useCallback(
    (
      stageId: number,
      stars: number,
      coinsEarned: number,
      rubiesEarned: number,
      rankXpGain: number,
      clearTimeMs: number,
    ) => {
      let snapshotForWr: PlayerProgress | null = null;
      const safeClearMs = Math.max(1000, Math.min(3600000, Math.round(clearTimeMs)));

      setProgress((prev) => {
        const nextCoins = Math.min(9999999, prev.coins + coinsEarned);
        const nextRubies = Math.min(9999999, prev.rubies + rubiesEarned);
        const nextXp = Math.max(0, prev.rankXp + rankXpGain);
        const rankInfo = getRankFromXp(nextXp);
        const nextUnlocked = Math.min(
          STAGES.length,
          Math.max(prev.highestUnlockedLevel, stageId + 1),
        );
        const prevStars = prev.levelStars[String(stageId)] ?? 0;
        const nextStars = {
          ...prev.levelStars,
          [String(stageId)]: Math.max(prevStars, stars),
        };
        const prevBest = prev.levelBestTimesMs[String(stageId)] ?? 0;
        const nextBestTimes = {
          ...prev.levelBestTimesMs,
          [String(stageId)]: prevBest > 0 ? Math.min(prevBest, safeClearMs) : safeClearMs,
        };

        const hit100 = stageId >= 100 && !prev.unlockedAllAt100;
        const nextUnlockedAll = prev.unlockedAllAt100 || hit100;
        const nextTitles = Array.from(
          new Set([
            ...prev.unlockedTitles,
            ...computeUnlockedTitles(
              nextStars,
              nextUnlocked,
              rankInfo.tier,
              nextUnlockedAll,
            ),
          ]),
        ).slice(0, 40);

        const newlyUnlockedTitle = nextTitles.find((t) => !prev.unlockedTitles.includes(t));
        if (newlyUnlockedTitle) {
          showToast(`New Title Unlocked: «${newlyUnlockedTitle}»!`);
        }

        const updated: PlayerProgress = {
          ...prev,
          coins: nextCoins,
          rubies: nextRubies,
          rankXp: nextXp,
          rankTier: rankInfo.tier,
          highestUnlockedLevel: nextUnlocked,
          levelStars: nextStars,
          levelBestTimesMs: nextBestTimes,
          unlockedAllAt100: nextUnlockedAll,
          unlockedTitles: nextTitles,
          unlockedWeapons: hit100 ? WEAPONS.map((w) => w.id) : prev.unlockedWeapons,
          unlockedEnchantments: hit100 ? ENCHANTMENTS.map((e) => e.id) : prev.unlockedEnchantments,
          unlockedCharacters: hit100 ? CHARACTERS.map((c) => c.id) : prev.unlockedCharacters,
          unlockedAccessories: hit100 ? ACCESSORIES.map((a) => a.id) : prev.unlockedAccessories,
          unlockedDlcItems: hit100 ? DLC_ITEMS.map((d) => d.id) : prev.unlockedDlcItems,
        };
        snapshotForWr = updated;
        persistProgress(updated, syncBattleOutcome);
        return updated;
      });

      if (user && snapshotForWr) {
        void submitWorldRecordIfFaster(snapshotForWr, stageId, safeClearMs)
          .then((res) => {
            if (res.record) {
              setWorldRecords((prevMap) => ({ ...prevMap, [stageId]: res.record! }));
            }
            if (res.isNewWorldRecord) {
              showToast(`NEW WORLD RECORD on Lv.${stageId}: ${formatClearTime(safeClearMs)}!`);
            }
          })
          .catch(() => {
            // ignore transient WR submission failure
          });
      }
    },
    [persistProgress, showToast, user],
  );

  // Campaign Defeat (Rank XP loss & possible rank degradation)
  const handleCompleteDefeat = useCallback(
    (rankXpLoss: number) => {
      setProgress((prev) => {
        const nextXp = Math.max(0, prev.rankXp - rankXpLoss);
        const rankInfo = getRankFromXp(nextXp);
        const updated: PlayerProgress = {
          ...prev,
          rankXp: nextXp,
          rankTier: rankInfo.tier,
        };
        persistProgress(updated, syncBattleOutcome);
        return updated;
      });
    },
    [persistProgress],
  );

  // Live PvP Result
  const handlePvpResult = useCallback(
    (won: boolean, coinsDelta: number, rubiesDelta: number, rankXpDelta: number) => {
      setProgress((prev) => {
        const nextXp = Math.max(0, prev.rankXp + rankXpDelta);
        const rankInfo = getRankFromXp(nextXp);
        const nextTitles = Array.from(
          new Set([
            ...prev.unlockedTitles,
            ...computeUnlockedTitles(
              prev.levelStars,
              prev.highestUnlockedLevel,
              rankInfo.tier,
              prev.unlockedAllAt100,
            ),
          ]),
        ).slice(0, 40);
        const updated: PlayerProgress = {
          ...prev,
          coins: Math.min(9999999, prev.coins + coinsDelta),
          rubies: Math.min(9999999, prev.rubies + rubiesDelta),
          rankXp: nextXp,
          rankTier: rankInfo.tier,
          unlockedTitles: nextTitles,
        };
        persistProgress(updated, syncBattleOutcome);
        return updated;
      });
    },
    [persistProgress],
  );

  // Profile & Tutorial Handlers
  const handleSaveProfile = (
    displayName: string,
    avatarDataUrl: string,
    equippedTitle: string,
  ) => {
    setProgress((prev) => {
      const cleanName = displayName.trim().slice(0, 64) || 'Woodcutter';
      const cleanAvatar = sanitizeAvatarDataUrl(avatarDataUrl);
      const validTitle = prev.unlockedTitles.includes(equippedTitle)
        ? equippedTitle
        : prev.equippedTitle;
      const updated: PlayerProgress = {
        ...prev,
        displayName: cleanName,
        avatarDataUrl: cleanAvatar,
        equippedTitle: validTitle,
      };
      persistProgress(updated, syncProfileAndTutorial);
      return updated;
    });
    showToast('Commander Profile Updated!');
  };

  const handleCompleteTutorial = () => {
    setTutorialOpen(false);
    setProgress((prev) => {
      if (prev.tutorialCompleted) return prev;
      const updated: PlayerProgress = { ...prev, tutorialCompleted: true };
      persistProgress(updated, syncProfileAndTutorial);
      return updated;
    });
  };

  // Allies & Special Crates Handlers
  const handleSendAllyRequest = async (target: {
    uid: string;
    displayName: string;
    equippedTitle: string;
  }) => {
    if (!user) return;
    await sendAllyRequest(progress, target);
    const links = await fetchMyAllies(user.uid);
    setAllyLinks(links);
    showToast(`Ally request sent to ${target.displayName}!`);
  };

  const handleAcceptAlly = async (allyId: string) => {
    if (!user) return;
    await acceptAllyRequest(allyId);
    const links = await fetchMyAllies(user.uid);
    setAllyLinks(links);
    showToast('Alliance formed! You can now aid each other’s bases.');
  };

  const handleRemoveAlly = async (allyId: string) => {
    if (!user) return;
    await removeAllyLink(allyId);
    const links = await fetchMyAllies(user.uid);
    setAllyLinks(links);
  };

  const handleSendGift = async (
    recipientUid: string,
    recipientName: string,
    kind: AllyGift['kind'],
  ) => {
    if (!user) return;
    const coinCost = kind === 'coins' ? 40 : kind === 'special_crate' ? 120 : 0;
    const rubyCost = kind === 'rubies' ? 5 : 0;
    const amount = kind === 'coins' ? 60 : kind === 'rubies' ? 6 : 1;

    if (progress.coins < coinCost || progress.rubies < rubyCost) {
      showToast('Not enough Coins or Rubies for this gift.');
      return;
    }

    if (coinCost > 0 || rubyCost > 0) {
      setProgress((prev) => {
        const updated: PlayerProgress = {
          ...prev,
          coins: prev.coins - coinCost,
          rubies: prev.rubies - rubyCost,
        };
        persistProgress(updated, syncGearAndCrates);
        return updated;
      });
    }

    await sendAllyGift(progress, recipientUid, kind, amount);
    showToast(
      kind === 'defense_aid'
        ? `Deployed 24h Defense Reinforcements to ${recipientName}!`
        : kind === 'special_crate'
          ? `Sent a Special Relic Crate to ${recipientName}!`
          : `Sent +${amount} ${kind === 'rubies' ? 'Rubies' : 'Coins'} to ${recipientName}!`,
    );
  };

  const handleClaimGift = async (gift: AllyGift) => {
    if (!user || gift.claimed) return;
    await markAllyGiftClaimed(gift.id);
    setAllyGifts((prev) => prev.map((g) => (g.id === gift.id ? { ...g, claimed: true } : g)));

    if (gift.kind === 'special_crate') {
      const reward = openCrateRoll('ruby', progress);
      soundEngine.playVictory();
      setLastClaimedCrate(reward);
      setProgress((prev) => {
        const updated = applyCrateReward(prev, reward);
        persistProgress(updated, syncGearAndCrates);
        return updated;
      });
      showToast(`Special Crate Dropped: ${reward.title}!`);
    } else if (gift.kind === 'defense_aid') {
      soundEngine.playBuild();
      const until = Date.now() + 24 * 60 * 60 * 1000;
      setProgress((prev) => {
        const updated: PlayerProgress = {
          ...prev,
          allyAidActiveUntil: until,
          allyAidFromName: gift.senderName,
        };
        persistProgress(updated, syncGearAndCrates);
        return updated;
      });
      showToast(`${gift.senderName}'s Garrison Aid is now defending your base for 24h!`);
    } else if (gift.kind === 'rubies') {
      soundEngine.playVictory();
      setProgress((prev) => {
        const updated: PlayerProgress = {
          ...prev,
          rubies: Math.min(9999999, prev.rubies + gift.amount),
        };
        persistProgress(updated, syncGearAndCrates);
        return updated;
      });
      showToast(`Claimed +${gift.amount} Rubies from ${gift.senderName}!`);
    } else {
      soundEngine.playCoin();
      setProgress((prev) => {
        const updated: PlayerProgress = {
          ...prev,
          coins: Math.min(9999999, prev.coins + gift.amount),
        };
        persistProgress(updated, syncGearAndCrates);
        return updated;
      });
      showToast(`Claimed +${gift.amount} Coins from ${gift.senderName}!`);
    }
  };

  const handleVisitAllyUid = async (uid: string) => {
    try {
      const allBases = await fetchShowcaseBases();
      const match = allBases.find((b) => b.uid === uid);
      if (match) {
        setActiveModal('NONE');
        setSelectedSlotId(null);
        setMovingSlotId(null);
        setVisitingBase(match);
      } else {
        showToast('This ally has not published a fortress layout yet.');
      }
    } catch {
      showToast('Could not load ally base right now.');
    }
  };

  // Forge Upgrades
  const handleUpgradeStat = (kind: 'axe' | 'cutSpeed' | 'buildSpeed' | 'wall') => {
    setProgress((prev) => {
      if (kind === 'wall') {
        const wallCost = Math.round(8 * Math.pow(1.22, prev.wallUpgradeLevel - 1));
        if (prev.wallUpgradeLevel >= MAX_UPGRADE_LEVEL || prev.rubies < wallCost) return prev;
        soundEngine.playBuild();
        const updated: PlayerProgress = {
          ...prev,
          rubies: prev.rubies - wallCost,
          wallUpgradeLevel: prev.wallUpgradeLevel + 1,
        };
        persistProgress(updated, syncForgeUpgrades);
        return updated;
      }

      const cost =
        kind === 'axe'
          ? getAxeStats(prev.axeLevel, prev.equippedWeapon).upgradeCost
          : kind === 'cutSpeed'
            ? getCutSpeedStats(prev.cutSpeedLevel).upgradeCost
            : getBuildSpeedStats(prev.buildSpeedLevel).upgradeCost;
      const curLevel =
        kind === 'axe'
          ? prev.axeLevel
          : kind === 'cutSpeed'
            ? prev.cutSpeedLevel
            : prev.buildSpeedLevel;

      if (curLevel >= MAX_UPGRADE_LEVEL || prev.coins < cost) return prev;
      soundEngine.playCoin();
      const updated: PlayerProgress = {
        ...prev,
        coins: prev.coins - cost,
        axeLevel: kind === 'axe' ? prev.axeLevel + 1 : prev.axeLevel,
        cutSpeedLevel: kind === 'cutSpeed' ? prev.cutSpeedLevel + 1 : prev.cutSpeedLevel,
        buildSpeedLevel: kind === 'buildSpeed' ? prev.buildSpeedLevel + 1 : prev.buildSpeedLevel,
      };
      persistProgress(updated, syncForgeUpgrades);
      return updated;
    });
  };

  // Weapons, Enchantments, Characters, Accessories, DLC
  const handleEquipWeapon = (id: WeaponId) => {
    setProgress((prev) => {
      if (!prev.unlockedAllAt100 && !prev.unlockedWeapons.includes(id)) return prev;
      soundEngine.playBuild();
      const updated = { ...prev, equippedWeapon: id };
      persistProgress(updated, syncGearAndCrates);
      return updated;
    });
  };

  const handleEquipEnchantment = (id: EnchantmentId) => {
    setProgress((prev) => {
      if (!prev.unlockedAllAt100 && !prev.unlockedEnchantments.includes(id)) return prev;
      soundEngine.playBuild();
      const updated = { ...prev, equippedEnchantment: id };
      persistProgress(updated, syncGearAndCrates);
      return updated;
    });
  };

  const handleRollEnchantment = () => {
    const costRubies = 14;
    setProgress((prev) => {
      if (prev.rubies < costRubies) return prev;
      const pool = ENCHANTMENTS.filter((e) => e.id !== 'none');
      const pick = pool[Math.floor(Math.random() * pool.length)];
      soundEngine.playVictory();
      const nextUnlocked = prev.unlockedEnchantments.includes(pick.id)
        ? prev.unlockedEnchantments
        : [...prev.unlockedEnchantments, pick.id];
      const updated: PlayerProgress = {
        ...prev,
        rubies: prev.rubies - costRubies,
        unlockedEnchantments: nextUnlocked,
        equippedEnchantment: pick.id,
      };
      showToast(`Axe Enchanted: ${pick.name} (${pick.element})!`);
      persistProgress(updated, syncGearAndCrates);
      return updated;
    });
  };

  const handleBuyOrEquipCharacter = (charId: CharacterId) => {
    const def = CHARACTERS.find((c) => c.id === charId);
    if (!def) return;
    setProgress((prev) => {
      const owned = prev.unlockedAllAt100 || prev.unlockedCharacters.includes(charId);
      if (!owned && prev.coins < def.costCoins) return prev;
      soundEngine.playCoin();
      const updated: PlayerProgress = {
        ...prev,
        coins: owned ? prev.coins : prev.coins - def.costCoins,
        unlockedCharacters: owned
          ? prev.unlockedCharacters
          : [...prev.unlockedCharacters, charId],
        equippedCharacter: charId,
      };
      persistProgress(updated, syncGearAndCrates);
      return updated;
    });
  };

  const handleBuyOrEquipAccessory = (accId: AccessoryId) => {
    const def = ACCESSORIES.find((a) => a.id === accId);
    if (!def) return;
    setProgress((prev) => {
      const owned = prev.unlockedAllAt100 || prev.unlockedAccessories.includes(accId);
      if (!owned && prev.coins < def.costCoins) return prev;
      soundEngine.playCoin();
      const updated: PlayerProgress = {
        ...prev,
        coins: owned ? prev.coins : prev.coins - def.costCoins,
        unlockedAccessories: owned
          ? prev.unlockedAccessories
          : [...prev.unlockedAccessories, accId],
        equippedAccessory: accId,
      };
      persistProgress(updated, syncGearAndCrates);
      return updated;
    });
  };

  const handleEquipDlcItem = (dlcId: DlcItemId) => {
    setProgress((prev) => {
      if (!prev.unlockedAllAt100 && !prev.unlockedDlcItems.includes(dlcId)) return prev;
      soundEngine.playBuild();
      const updated = { ...prev, equippedDlcItem: dlcId };
      persistProgress(updated, syncGearAndCrates);
      return updated;
    });
  };

  // Top Store Mystery Crates
  const handleOpenCrate = (tier: 'coin' | 'ruby' | 'dlc'): CrateRewardResult | null => {
    const coinCost = tier === 'coin' ? 140 : 0;
    const rubyCost = tier === 'ruby' ? 18 : tier === 'dlc' ? 45 : 0;

    if (progress.coins < coinCost || progress.rubies < rubyCost) return null;

    const reward = openCrateRoll(tier, progress);
    soundEngine.playVictory();

    setProgress((prev) => {
      if (prev.coins < coinCost || prev.rubies < rubyCost) return prev;
      const afterSpend: PlayerProgress = {
        ...prev,
        coins: prev.coins - coinCost,
        rubies: prev.rubies - rubyCost,
      };
      const updated = applyCrateReward(afterSpend, reward);
      persistProgress(updated, syncGearAndCrates);
      return updated;
    });

    return reward;
  };

  // Opt-In Rewarded Ads (ONLY from Store or Post-Victory summary)
  const handleWatchStoreAd = (rewardKind: 'coins' | 'rubies' | 'crate') => {
    if (rewardKind === 'coins') {
      setPendingAd({
        label: '+80 Bonus Coins',
        apply: () => {
          soundEngine.playCoin();
          setProgress((prev) => {
            const updated = { ...prev, coins: Math.min(9999999, prev.coins + 80) };
            persistProgress(updated, syncGearAndCrates);
            return updated;
          });
          showToast('Claimed +80 Coins!');
        },
      });
    } else if (rewardKind === 'rubies') {
      setPendingAd({
        label: '+20 Bonus Rubies',
        apply: () => {
          soundEngine.playVictory();
          setProgress((prev) => {
            const updated = { ...prev, rubies: Math.min(9999999, prev.rubies + 20) };
            persistProgress(updated, syncGearAndCrates);
            return updated;
          });
          showToast('Claimed +20 Rubies!');
        },
      });
    } else {
      setPendingAd({
        label: 'Free Mystery Coin Crate',
        apply: () => {
          const reward = openCrateRoll('coin', progress);
          soundEngine.playVictory();
          setProgress((prev) => {
            const updated = applyCrateReward(prev, reward);
            persistProgress(updated, syncGearAndCrates);
            return updated;
          });
          showToast(`Free Crate Dropped: ${reward.title}!`);
        },
      });
    }
  };

  const handleWatchDoubleCoinsAd = useCallback(
    (bonusCoins: number) => {
      setPendingAd({
        label: `+${bonusCoins} Bonus Coins`,
        apply: () => {
          soundEngine.playCoin();
          setProgress((prev) => {
            const updated = { ...prev, coins: Math.min(9999999, prev.coins + bonusCoins) };
            persistProgress(updated, syncBattleOutcome);
            return updated;
          });
          showToast(`Doubled! +${bonusCoins} Coins added!`);
        },
      });
    },
    [persistProgress, showToast],
  );

  // Base Customization (Upgrade, Move, Swap Turret / Machinery)
  const handleUpgradeBuilding = (slotId: string) => {
    setProgress((prev) => {
      const idx = prev.baseSlots.findIndex((s) => s.id === slotId);
      if (idx === -1) return prev;
      const slot = prev.baseSlots[idx];
      const def = getBuildingDef(slot.type);
      const { rubies: cost } = getBuildingUpgradeCost(slot.type, slot.level);
      if (slot.level >= def.maxLevel || prev.rubies < cost) return prev;
      soundEngine.playBuild();
      const nextSlots = prev.baseSlots.map((s) =>
        s.id === slotId ? { ...s, level: s.level + 1 } : s,
      );
      const updated: PlayerProgress = {
        ...prev,
        rubies: prev.rubies - cost,
        baseSlots: nextSlots,
      };
      persistProgress(updated, syncBaseCustomization);
      return updated;
    });
  };

  const handleSwapBuildingType = (slotId: string, nextType: BuildingType) => {
    const swapCost = 12;
    setProgress((prev) => {
      if (prev.rubies < swapCost) return prev;
      soundEngine.playBuild();
      const nextSlots = prev.baseSlots.map((s) =>
        s.id === slotId ? { ...s, type: nextType } : s,
      );
      const updated: PlayerProgress = {
        ...prev,
        rubies: prev.rubies - swapCost,
        baseSlots: nextSlots,
      };
      persistProgress(updated, syncBaseCustomization);
      return updated;
    });
  };

  const handleSelectGridCell = (gridX: number, gridY: number) => {
    if (!movingSlotId || visitingBase) return;
    setProgress((prev) => {
      const moving = prev.baseSlots.find((s) => s.id === movingSlotId);
      if (!moving) return prev;
      const occupant = prev.baseSlots.find(
        (s) => s.id !== movingSlotId && s.gridX === gridX && s.gridY === gridY,
      );
      const nextSlots = prev.baseSlots.map((s) => {
        if (s.id === movingSlotId) return { ...s, gridX, gridY };
        if (occupant && s.id === occupant.id) {
          return { ...s, gridX: moving.gridX, gridY: moving.gridY };
        }
        return s;
      });
      soundEngine.playBuild();
      const updated: PlayerProgress = { ...prev, baseSlots: nextSlots };
      persistProgress(updated, syncBaseCustomization);
      return updated;
    });
    setMovingSlotId(null);
  };

  const rankInfo = getRankFromXp(progress.rankXp);
  const baseStats = useMemo(
    () => computeBaseStats(progress.baseSlots, progress.wallUpgradeLevel),
    [progress.baseSlots, progress.wallUpgradeLevel],
  );
  const selectedSlot: BaseSlot | null = useMemo(
    () =>
      visitingBase
        ? null
        : progress.baseSlots.find((s) => s.id === selectedSlotId) ?? null,
    [progress.baseSlots, selectedSlotId, visitingBase],
  );

  const unclaimedGiftCount = useMemo(
    () => allyGifts.filter((g) => !g.claimed).length,
    [allyGifts],
  );
  const incomingAllyCount = useMemo(
    () => allyLinks.filter((l) => l.status === 'pending' && l.recipientUid === progress.uid).length,
    [allyLinks, progress.uid],
  );
  const allyAlertCount = unclaimedGiftCount + incomingAllyCount;

  const startStage = (stage: StageConfig) => {
    setActiveModal('NONE');
    setSelectedSlotId(null);
    setMovingSlotId(null);
    setVisitingBase(null);
    setActiveStage(stage);
    setScreen('BATTLE');
  };

  const handleNextStage = () => {
    const next = STAGES.find((s) => s.id === activeStage.id + 1);
    if (next) {
      setActiveStage(next);
      setScreen('BATTLE');
    } else {
      setScreen('HUB');
    }
  };

  return (
    <div className="h-dvh w-full bg-[#0C150E] overflow-hidden select-none">
      {screen === 'TITLE' && (
        <TitleScreen
          user={user}
          authBusy={!authReady || authBusy}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          onSignOut={handleSignOut}
          onEnterGame={() => setScreen('HUB')}
        />
      )}

      {screen === 'HUB' && (
        <div className="h-dvh w-full relative overflow-hidden bg-[#6A943E]">
          {/* Full-Bleed Sunlit Isometric Fortress Hub */}
          <FortressHubCanvas
            progress={progress}
            visitingBase={visitingBase}
            selectedSlotId={visitingBase ? null : selectedSlotId}
            movingSlotId={visitingBase ? null : movingSlotId}
            onSelectSlot={(slot) => {
              if (!visitingBase) setSelectedSlotId(slot.id);
            }}
            onSelectGridCell={handleSelectGridCell}
            onTapHero={() => {
              if (!visitingBase) setActiveModal('FORGE');
            }}
          />

          {/* Top CoC-Inspired HUD Overlay (pointer-events-none wrapper) */}
          <header className="pointer-events-none absolute top-0 left-0 right-0 p-2.5 sm:p-3 flex items-start justify-between gap-2 z-20">
            {/* Left Cluster: Profile (Avatar + Name + Equipped Title) + Power */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveModal('PROFILE')}
                className="min-h-[48px] rounded-2xl bg-[#1D1510]/92 border border-amber-400/40 px-2.5 py-1.5 flex items-center gap-2.5 shadow-lg active:scale-95 transition-transform"
              >
                <PlayerAvatar
                  avatarDataUrl={progress.avatarDataUrl}
                  characterId={progress.equippedCharacter}
                  accessoryId={progress.equippedAccessory}
                  weaponId={progress.equippedWeapon}
                  enchantmentId={progress.equippedEnchantment}
                  dlcItemId={progress.equippedDlcItem}
                  size={36}
                  displayName={progress.displayName}
                />
                <div className="text-left leading-tight">
                  <div className="text-xs font-extrabold text-[#FBF7EC] flex items-center gap-1.5 whitespace-nowrap">
                    <span className="max-w-[96px] sm:max-w-[130px] truncate">
                      {progress.displayName}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-extrabold text-[#140E09]"
                      style={{ backgroundColor: rankInfo.color }}
                    >
                      R{rankInfo.tier}
                    </span>
                  </div>
                  <div className="text-[10px] font-bold text-amber-300 truncate max-w-[135px]">
                    «{progress.equippedTitle}»
                  </div>
                </div>
              </button>

              <div className="hidden lg:flex items-center gap-1.5 rounded-2xl bg-[#1D1510]/85 border border-emerald-400/30 px-3 py-2 text-xs font-mono tabular-nums font-bold text-emerald-300">
                <Shield className="h-4 w-4" />
                Power {baseStats.basePower}
              </div>
            </div>

            {/* Center Top: STORE Button + Coins & Rubies */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setActiveModal('STORE')}
                className="min-h-[46px] px-3.5 sm:px-4 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-500 border-2 border-amber-200 text-[#1E130B] font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-xl active:scale-95 transition-transform"
              >
                <PackageOpen className="h-4 w-4" />
                STORE
              </button>

              <div className="min-h-[44px] bg-[#1D1510]/90 border border-amber-400/30 rounded-2xl px-2.5 sm:px-3 flex items-center gap-1.5 text-xs font-mono tabular-nums font-bold text-amber-300 shadow-lg">
                <Coins className="h-4 w-4 text-amber-400" />
                {progress.coins}
              </div>

              <div className="min-h-[44px] bg-[#24131A]/90 border border-rose-400/35 rounded-2xl px-2.5 sm:px-3 flex items-center gap-1.5 text-xs font-mono tabular-nums font-bold text-rose-300 shadow-lg">
                <Gem className="h-4 w-4 text-rose-400" />
                {progress.rubies}
              </div>
            </div>

            {/* Right Cluster: Showcase, Allies, Rankings, Tutorial, Cloud, Audio */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveModal('SHOWCASE')}
                title="Base Showcase"
                className="min-h-[44px] px-2.5 rounded-xl bg-[#1D1510]/90 border border-emerald-400/35 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Users className="h-4 w-4" />
                <span className="hidden xl:inline">Showcase</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (user) void refreshSocialAndRecords(user.uid);
                  setActiveModal('ALLIES');
                }}
                title="Allies & Gifts"
                className="relative min-h-[44px] px-2.5 rounded-xl bg-[#1D1510]/90 border border-teal-400/35 text-teal-300 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <HeartHandshake className="h-4 w-4" />
                <span className="hidden xl:inline">Allies</span>
                {allyAlertCount > 0 && (
                  <span className="h-4 min-w-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-extrabold flex items-center justify-center">
                    {allyAlertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('LEADERBOARD')}
                title="Global Rankings & World Records"
                className="min-h-[44px] px-2.5 rounded-xl bg-[#1D1510]/90 border border-amber-400/30 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Trophy className="h-4 w-4" />
                <span className="hidden xl:inline">Rankings</span>
              </button>

              <button
                type="button"
                onClick={() => setTutorialOpen(true)}
                title="How to Play Tutorial"
                aria-label="Open Tutorial"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1D1510]/90 border border-sky-400/35 text-sky-300 flex items-center justify-center"
              >
                <HelpCircle className="h-4 w-4" />
              </button>

              <PWAInstallButton />

              {user ? (
                <button
                  type="button"
                  onClick={() => setScreen('TITLE')}
                  title={`Cloud synced as ${user.displayName ?? 'Woodcutter'}`}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-emerald-950/85 border border-emerald-400/40 text-emerald-300 flex items-center justify-center"
                >
                  <Cloud className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={authBusy}
                  title="Sign in for Cloud Save, Allies & World Records"
                  className="min-h-[44px] px-2.5 rounded-xl bg-[#1D1510]/90 border border-amber-400/30 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {authReady ? <CloudOff className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">Sign In</span>
                </button>
              )}

              <button
                type="button"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                onClick={() => setMuted(soundEngine.toggleMute())}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1D1510]/90 border border-white/15 text-[#FBF7EC] flex items-center justify-center"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-amber-300" />
                )}
              </button>
            </div>
          </header>

          {/* Visiting Another Player's Base Banner */}
          {visitingBase && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 rounded-2xl bg-[#1D1510]/95 border-2 border-emerald-400/60 px-4 py-2 text-xs font-extrabold text-[#FBF7EC] flex flex-wrap items-center gap-3 shadow-2xl">
              <span>
                Visiting {visitingBase.displayName}&apos;s Fortress ·{' '}
                <span className="text-amber-300">«{visitingBase.equippedTitle}»</span> · Power{' '}
                {visitingBase.basePower}
              </span>
              <button
                type="button"
                onClick={() => setVisitingBase(null)}
                className="min-h-[34px] px-3 rounded-xl bg-amber-500 text-[#1E130B] font-extrabold text-xs inline-flex items-center gap-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to My Base
              </button>
            </div>
          )}

          {/* Moving Building Banner */}
          {movingSlotId && !visitingBase && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 rounded-2xl bg-sky-600/95 border border-sky-200 px-4 py-2 text-xs font-extrabold text-white flex items-center gap-3 shadow-xl">
              <span>Tap any glowing courtyard tile to place structure</span>
              <button
                type="button"
                onClick={() => setMovingSlotId(null)}
                className="rounded-lg bg-black/30 px-2.5 py-1 text-[11px]"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Toast Feedback */}
          {toastMsg && (
            <div className="fixed top-16 right-4 z-50 rounded-2xl bg-[#1D1510]/95 border border-amber-400/50 px-4 py-2.5 text-xs font-extrabold text-amber-300 shadow-2xl inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              {toastMsg}
            </div>
          )}

          {/* Bottom-Left CoC-Style Attack Controls */}
          {!visitingBase && (
            <div className="pointer-events-none fixed bottom-3 left-3 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (user) {
                    void fetchWorldRecords()
                      .then(setWorldRecords)
                      .catch(() => {});
                  }
                  setActiveModal('CAMPAIGN');
                }}
                className="pointer-events-auto min-h-[58px] px-4 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-500 border-2 border-amber-100 text-[#1E130B] font-extrabold text-sm inline-flex items-center gap-2.5 shadow-2xl active:scale-95 transition-transform"
              >
                <Shield className="h-5 w-5" />
                <div className="text-left leading-tight">
                  <div>Attack! Campaign</div>
                  <div className="text-[10px] font-bold opacity-85">
                    Lv.{progress.highestUnlockedLevel}/110
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedSlotId(null);
                  setMovingSlotId(null);
                  setScreen('PVP_BATTLE');
                }}
                className="pointer-events-auto min-h-[58px] px-4 rounded-2xl bg-gradient-to-b from-rose-500 to-rose-600 border-2 border-rose-200 text-white font-extrabold text-sm inline-flex items-center gap-2 shadow-2xl active:scale-95 transition-transform"
              >
                <Swords className="h-5 w-5" />
                <div className="text-left leading-tight">
                  <div>Live Base Raid</div>
                  <div className="text-[10px] font-semibold opacity-90">Real-Time PvP</div>
                </div>
              </button>
            </div>
          )}

          {/* Bottom-Right Base Builder & Hero Forge Controls */}
          {!visitingBase && (
            <div className="pointer-events-none fixed bottom-3 right-3 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (selectedSlotId) {
                    setSelectedSlotId(null);
                  } else if (progress.baseSlots[1]) {
                    setSelectedSlotId(progress.baseSlots[1].id);
                  }
                }}
                className="pointer-events-auto min-h-[54px] px-3.5 rounded-2xl bg-[#1D1510]/90 border border-amber-400/35 text-[#FBF7EC] font-bold text-xs inline-flex items-center gap-2 shadow-xl active:scale-95 transition-transform"
              >
                <Wrench className="h-4 w-4 text-rose-400" />
                <div className="text-left leading-tight">
                  <div>Base Builder</div>
                  <div className="text-[10px] text-[#CBBAA4]">Tap Any Plot</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('FORGE')}
                className="pointer-events-auto min-h-[54px] px-3.5 rounded-2xl bg-[#1D1510]/90 border border-amber-400/35 text-[#FBF7EC] font-bold text-xs inline-flex items-center gap-2 shadow-xl active:scale-95 transition-transform"
              >
                <Hammer className="h-4 w-4 text-amber-400" />
                <div className="text-left leading-tight">
                  <div>Hero &amp; Forge</div>
                  <div className="text-[10px] text-[#CBBAA4]">Axes &amp; Enchants</div>
                </div>
              </button>
            </div>
          )}

          {/* Inline Base Plot Inspector Popover */}
          {selectedSlot && !visitingBase && (
            <BaseBuilderPopover
              slot={selectedSlot}
              progress={progress}
              onUpgradeBuilding={handleUpgradeBuilding}
              onStartMove={(slotId) => setMovingSlotId(slotId)}
              onSwapBuildingType={handleSwapBuildingType}
              onClose={() => setSelectedSlotId(null)}
            />
          )}

          {/* Modals */}
          {activeModal === 'CAMPAIGN' && (
            <CampaignModal
              progress={progress}
              worldRecords={worldRecords}
              onStartStage={startStage}
              onClose={() => setActiveModal('NONE')}
            />
          )}

          {activeModal === 'STORE' && (
            <StoreModal
              progress={progress}
              onOpenCrate={handleOpenCrate}
              onWatchStoreAd={handleWatchStoreAd}
              onClose={() => setActiveModal('NONE')}
            />
          )}

          {activeModal === 'FORGE' && (
            <ForgeModal
              progress={progress}
              onUpgradeStat={handleUpgradeStat}
              onEquipWeapon={handleEquipWeapon}
              onEquipEnchantment={handleEquipEnchantment}
              onRollEnchantment={handleRollEnchantment}
              onBuyOrEquipCharacter={handleBuyOrEquipCharacter}
              onBuyOrEquipAccessory={handleBuyOrEquipAccessory}
              onEquipDlcItem={handleEquipDlcItem}
              onClose={() => setActiveModal('NONE')}
            />
          )}

          {activeModal === 'LEADERBOARD' && (
            <LeaderboardModal
              progress={progress}
              isSignedIn={Boolean(user)}
              onSignIn={() => {
                setActiveModal('NONE');
                void handleGoogleSignIn();
              }}
              onClose={() => setActiveModal('NONE')}
            />
          )}

          {activeModal === 'PROFILE' && (
            <ProfileModal
              progress={progress}
              onSaveProfile={handleSaveProfile}
              onClose={() => setActiveModal('NONE')}
            />
          )}

          {activeModal === 'SHOWCASE' && (
            <BaseShowcaseModal
              progress={progress}
              isSignedIn={Boolean(user)}
              allyLinks={allyLinks}
              onVisitBase={(base) => {
                setActiveModal('NONE');
                setSelectedSlotId(null);
                setMovingSlotId(null);
                setVisitingBase(base.uid === progress.uid ? null : base);
              }}
              onSendAllyRequest={handleSendAllyRequest}
              onSignIn={() => {
                setActiveModal('NONE');
                void handleGoogleSignIn();
              }}
              onClose={() => setActiveModal('NONE')}
            />
          )}

          {activeModal === 'ALLIES' && (
            <AlliesModal
              progress={progress}
              isSignedIn={Boolean(user)}
              allyLinks={allyLinks}
              allyGifts={allyGifts}
              lastClaimedCrate={lastClaimedCrate}
              onDismissCrateBanner={() => setLastClaimedCrate(null)}
              onAcceptAlly={handleAcceptAlly}
              onRemoveAlly={handleRemoveAlly}
              onSendGift={handleSendGift}
              onClaimGift={handleClaimGift}
              onOpenShowcase={() => setActiveModal('SHOWCASE')}
              onVisitAllyUid={handleVisitAllyUid}
              onSignIn={() => {
                setActiveModal('NONE');
                void handleGoogleSignIn();
              }}
              onClose={() => setActiveModal('NONE')}
            />
          )}

          {tutorialOpen && <TutorialOverlay onComplete={handleCompleteTutorial} />}

          <OfflineIndicator />
        </div>
      )}

      {screen === 'BATTLE' && (
        <BattleScreen
          stage={activeStage}
          progress={progress}
          hasNextStage={activeStage.id < STAGES.length}
          onCompleteVictory={handleCompleteVictory}
          onCompleteDefeat={handleCompleteDefeat}
          onWatchDoubleCoinsAd={handleWatchDoubleCoinsAd}
          onExitToFortress={() => setScreen('HUB')}
          onNextStage={handleNextStage}
        />
      )}

      {screen === 'PVP_BATTLE' && (
        <PvpArenaScreen
          progress={progress}
          onPvpResult={handlePvpResult}
          onExit={() => setScreen('HUB')}
        />
      )}

      {/* Optional Rewarded Ad Modal (Strictly Store & Post-Victory only) */}
      {pendingAd && (
        <RewardedAdOverlay
          rewardLabel={pendingAd.label}
          onClaimReward={() => {
            const fn = pendingAd.apply;
            setPendingAd(null);
            fn();
          }}
          onCancel={() => setPendingAd(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TimberBastionApp />
    </ErrorBoundary>
  );
}

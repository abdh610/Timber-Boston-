import { useState } from 'react';
import type {
  AccessoryId,
  CharacterId,
  DlcItemId,
  EnchantmentId,
  WeaponId,
} from '../types/game';
import { HeroAvatarSvg } from './HeroAvatarSvg';

interface PlayerAvatarProps {
  avatarDataUrl?: string;
  characterId?: CharacterId;
  accessoryId?: AccessoryId;
  weaponId?: WeaponId;
  enchantmentId?: EnchantmentId;
  dlcItemId?: DlcItemId;
  size?: number;
  displayName?: string;
  className?: string;
}

export function PlayerAvatar({
  avatarDataUrl = '',
  characterId = 'rowan',
  accessoryId = 'none',
  weaponId = 'iron_hatchet',
  enchantmentId = 'none',
  dlcItemId = 'none',
  size = 44,
  displayName = 'Commander',
  className = '',
}: PlayerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const showCustom = Boolean(avatarDataUrl) && !imgFailed;

  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-xl overflow-hidden bg-[#2B1F16] border border-amber-400/35 flex items-center justify-center shrink-0 ${className}`}
    >
      {showCustom ? (
        <img
          src={avatarDataUrl}
          alt={displayName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <HeroAvatarSvg
          characterId={characterId}
          accessoryId={accessoryId}
          weaponId={weaponId}
          enchantmentId={enchantmentId}
          dlcItemId={dlcItemId}
          size={size}
        />
      )}
    </div>
  );
}

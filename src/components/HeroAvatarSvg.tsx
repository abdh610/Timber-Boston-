import {
  getAccessoryById,
  getCharacterById,
  getDlcItemById,
  getEnchantmentById,
  getWeaponById,
} from '../data/gameCatalog';
import type {
  AccessoryId,
  CharacterId,
  DlcItemId,
  EnchantmentId,
  WeaponId,
} from '../types/game';

interface HeroAvatarSvgProps {
  characterId: CharacterId;
  accessoryId: AccessoryId;
  weaponId?: WeaponId;
  enchantmentId?: EnchantmentId;
  dlcItemId?: DlcItemId;
  size?: number;
  className?: string;
}

export function HeroAvatarSvg({
  characterId,
  accessoryId,
  weaponId = 'iron_hatchet',
  enchantmentId = 'none',
  dlcItemId = 'none',
  size = 84,
  className = '',
}: HeroAvatarSvgProps) {
  const char = getCharacterById(characterId);
  const acc = getAccessoryById(accessoryId);
  const weapon = getWeaponById(weaponId);
  const enchant = getEnchantmentById(enchantmentId);
  const dlc = getDlcItemById(dlcItemId);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-label={`${char.name} avatar`}
    >
      {/* Enchantment / DLC Aura */}
      {(enchantmentId !== 'none' || dlcItemId !== 'none') && (
        <circle
          cx="50"
          cy="54"
          r="38"
          fill={enchantmentId !== 'none' ? enchant.color : dlc.bannerColor}
          opacity="0.16"
        />
      )}

      <ellipse cx="50" cy="90" rx="26" ry="6" fill="rgba(0,0,0,0.35)" />

      {/* DLC Cape */}
      {dlcItemId !== 'none' && (
        <path
          d="M 28 52 L 18 84 L 82 84 L 72 52 Z"
          fill={dlc.bannerColor}
          stroke="#1E140E"
          strokeWidth="2.4"
          opacity="0.88"
        />
      )}

      {accessoryId === 'lantern_pack' && (
        <g>
          <rect x="19" y="45" width="14" height="22" rx="4" fill="#6B3F22" stroke="#1E140E" strokeWidth="2.5" />
          <circle cx="22" cy="39" r="6" fill="#FDE047" opacity="0.35" />
          <rect x="17" y="34" width="10" height="12" rx="3" fill="#FB923C" stroke="#1E140E" strokeWidth="2" />
        </g>
      )}

      {/* Weapon */}
      <g transform="translate(66, 32) rotate(18)">
        <rect x="4" y="0" width="6" height="48" rx="3" fill="#7C4A26" stroke="#1E140E" strokeWidth="2.4" />
        <path
          d="M 8 3 C 23 -1, 28 14, 23 24 L 8 19 Z"
          fill={weapon.bladeColor}
          stroke="#1E140E"
          strokeWidth="2.4"
        />
        {weaponId === 'twin_greataxe' || weaponId === 'mythic_timberbane' ? (
          <path
            d="M 4 5 C -8 2, -10 15, -6 21 L 4 17 Z"
            fill={weapon.bladeColor}
            stroke="#1E140E"
            strokeWidth="2.2"
          />
        ) : null}
        {enchantmentId !== 'none' && (
          <path
            d="M 20 5 C 25 11, 25 18, 21 22"
            stroke={enchant.color}
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Body */}
      <path
        d="M 29 56 C 29 48, 71 48, 71 56 L 74 84 C 74 87, 26 87, 26 84 Z"
        fill={char.tunicColor}
        stroke="#1E140E"
        strokeWidth="3"
      />
      <rect x="27" y="68" width="46" height="8" rx="2" fill="#3B2516" stroke="#1E140E" strokeWidth="2" />
      <rect x="45" y="67" width="10" height="10" rx="2" fill={char.trimColor} stroke="#1E140E" strokeWidth="2" />

      {/* Head */}
      <circle cx="50" cy="37" r="19" fill={char.skinColor} stroke="#1E140E" strokeWidth="3" />

      {characterId === 'bram' ? (
        <path
          d="M 32 39 C 32 58, 68 58, 68 39 C 62 46, 38 46, 32 39 Z"
          fill={char.hairColor}
          stroke="#1E140E"
          strokeWidth="2.4"
        />
      ) : null}

      <path
        d="M 32 32 C 33 18, 67 18, 68 32 C 62 24, 38 24, 32 32 Z"
        fill={char.hairColor}
        stroke="#1E140E"
        strokeWidth="2.4"
      />

      {/* Eyes */}
      <circle cx="43" cy="36" r="2.6" fill="#1E140E" />
      <circle cx="57" cy="36" r="2.6" fill="#1E140E" />
      <path d="M 45 44 Q 50 48 55 44" stroke="#1E140E" strokeWidth="2.2" fill="none" strokeLinecap="round" />

      {/* Accessories */}
      {accessoryId === 'ranger_hood' && (
        <path
          d="M 27 38 C 26 14, 50 8, 56 11 C 72 15, 73 28, 72 38 C 65 25, 37 25, 27 38 Z"
          fill="#166534"
          stroke="#1E140E"
          strokeWidth="2.6"
        />
      )}
      {accessoryId === 'viking_horns' && (
        <g>
          <path d="M 32 28 C 35 16, 65 16, 68 28 Z" fill="#64748B" stroke="#1E140E" strokeWidth="2.5" />
          <path d="M 32 24 C 21 21, 18 11, 24 6 C 25 13, 29 17, 35 19 Z" fill="#F8FAFC" stroke="#1E140E" strokeWidth="2.3" />
          <path d="M 68 24 C 79 21, 82 11, 76 6 C 75 13, 71 17, 65 19 Z" fill="#F8FAFC" stroke="#1E140E" strokeWidth="2.3" />
        </g>
      )}
      {accessoryId === 'brass_goggles' && (
        <g>
          <rect x="31" y="25" width="38" height="5" rx="2" fill="#78350F" stroke="#1E140E" strokeWidth="1.8" />
          <circle cx="42" cy="27" r="6.5" fill={acc.accentColor} stroke="#1E140E" strokeWidth="2.2" />
          <circle cx="58" cy="27" r="6.5" fill={acc.accentColor} stroke="#1E140E" strokeWidth="2.2" />
          <circle cx="42" cy="27" r="3.5" fill="#7DD3FC" />
          <circle cx="58" cy="27" r="3.5" fill="#7DD3FC" />
        </g>
      )}
      {accessoryId === 'golden_crown' && (
        <path
          d="M 34 22 L 36 8 L 44 16 L 50 6 L 56 16 L 64 8 L 66 22 Z"
          fill="#FACC15"
          stroke="#1E140E"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {accessoryId === 'dragon_crest' && (
        <g>
          <path d="M 31 27 L 50 9 L 69 27 Z" fill="#E11D48" stroke="#1E140E" strokeWidth="2.4" />
          <path d="M 36 22 L 24 10 L 40 16 Z" fill="#FDE047" stroke="#1E140E" strokeWidth="2" />
          <path d="M 64 22 L 76 10 L 60 16 Z" fill="#FDE047" stroke="#1E140E" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

import type {
  AccessoryDef,
  CharacterDef,
  DlcItemDef,
  EnchantmentDef,
  EnemyType,
  WeaponDef,
} from '../types/game';

export interface HeroRenderOptions {
  charDef: CharacterDef;
  weaponDef: WeaponDef;
  enchantDef: EnchantmentDef;
  accessoryDef: AccessoryDef;
  dlcDef: DlcItemDef;
  swingAngle: number;
  scale?: number;
  elapsed: number;
}

export interface EnemyRenderInput {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  radius: number;
  flash: number;
  windup: number;
  isBoss: boolean;
  isFlying: boolean;
  breathTimer: number;
  chillTimer: number;
  burnTimer: number;
  hp: number;
  maxHp: number;
}

export function drawHeroBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: HeroRenderOptions,
) {
  const { charDef, weaponDef, enchantDef, accessoryDef, dlcDef, swingAngle, elapsed } = opts;
  const scale = opts.scale ?? 1;
  const breathe = Math.sin(elapsed * 3.4) * 1.2;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 29, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional DLC aura
  if (dlcDef.id !== 'none') {
    ctx.save();
    ctx.strokeStyle = dlcDef.auraColor;
    ctx.globalAlpha = 0.45 + Math.sin(elapsed * 4) * 0.15;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Flowing ranger / DLC cape behind body
  const capeSway = Math.sin(elapsed * 4.2) * 3;
  ctx.fillStyle = dlcDef.id !== 'none' ? dlcDef.bannerColor : charDef.trimColor;
  ctx.strokeStyle = '#1E140E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-11, -5 + breathe);
  ctx.lineTo(-22 + capeSway, 24);
  ctx.lineTo(-4, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lantern pack on back if equipped
  if (accessoryDef.id === 'lantern_pack') {
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-19, -4 + breathe, 8, 15);
    ctx.strokeRect(-19, -4 + breathe, 8, 15);
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(-18, -8 + breathe, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Boots & Legs
  ctx.fillStyle = '#3F281A';
  ctx.fillRect(-11, 18, 8, 11);
  ctx.strokeRect(-11, 18, 8, 11);
  ctx.fillRect(3, 18, 8, 11);
  ctx.strokeRect(3, 18, 8, 11);

  // Armored Tunic Torso
  ctx.fillStyle = charDef.tunicColor;
  ctx.beginPath();
  ctx.roundRect(-14, -7 + breathe, 28, 27, 7);
  ctx.fill();
  ctx.stroke();

  // Leather belt & brass buckle
  ctx.fillStyle = '#4A2C18';
  ctx.fillRect(-14, 10 + breathe, 28, 5);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-4, 9 + breathe, 8, 7);
  ctx.strokeRect(-4, 9 + breathe, 8, 7);

  // Shoulder pauldrons
  ctx.fillStyle = '#785134';
  ctx.beginPath();
  ctx.arc(-13, -3 + breathe, 6, 0, Math.PI * 2);
  ctx.arc(13, -3 + breathe, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Oak Shield on Left Arm
  ctx.fillStyle = '#8B5A2B';
  ctx.beginPath();
  ctx.arc(-15, 6 + breathe, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.arc(-15, 6 + breathe, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Head + Hair
  ctx.fillStyle = charDef.skinColor;
  ctx.beginPath();
  ctx.arc(0, -19 + breathe, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes & determined brow
  ctx.fillStyle = '#1E140E';
  ctx.fillRect(2, -21 + breathe, 2.5, 3);
  ctx.fillRect(7, -21 + breathe, 2.5, 3);

  // Hair tuft
  ctx.fillStyle = charDef.hairColor;
  ctx.beginPath();
  ctx.arc(-2, -26 + breathe, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Headgear / Accessory
  if (accessoryDef.id === 'ranger_hood') {
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(-14, -18 + breathe);
    ctx.lineTo(-2, -36 + breathe);
    ctx.lineTo(13, -23 + breathe);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (accessoryDef.id === 'viking_horns') {
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(0, -24 + breathe, 12, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-10, -25 + breathe);
    ctx.lineTo(-19, -37 + breathe);
    ctx.lineTo(-6, -30 + breathe);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -25 + breathe);
    ctx.lineTo(19, -37 + breathe);
    ctx.lineTo(6, -30 + breathe);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (accessoryDef.id === 'brass_goggles') {
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-2, -24 + breathe, 13, 6);
    ctx.strokeRect(-2, -24 + breathe, 13, 6);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(2, -21 + breathe, 2.5, 0, Math.PI * 2);
    ctx.arc(8, -21 + breathe, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (accessoryDef.id === 'golden_crown') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-10, -29 + breathe);
    ctx.lineTo(-8, -39 + breathe);
    ctx.lineTo(-3, -33 + breathe);
    ctx.lineTo(0, -41 + breathe);
    ctx.lineTo(4, -33 + breathe);
    ctx.lineTo(9, -39 + breathe);
    ctx.lineTo(10, -29 + breathe);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (accessoryDef.id === 'dragon_crest') {
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.moveTo(-11, -24 + breathe);
    ctx.lineTo(-4, -41 + breathe);
    ctx.lineTo(4, -34 + breathe);
    ctx.lineTo(11, -40 + breathe);
    ctx.lineTo(11, -25 + breathe);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Right Arm & Articulated Weapon
  ctx.save();
  ctx.translate(13, 0 + breathe);
  ctx.rotate(swingAngle);
  ctx.fillStyle = '#6D3E1E';
  ctx.fillRect(-2, -32, 5, 34);
  ctx.strokeRect(-2, -32, 5, 34);

  ctx.fillStyle = weaponDef.bladeColor;
  if (weaponDef.id === 'twin_greataxe' || weaponDef.id === 'mythic_timberbane') {
    ctx.beginPath();
    ctx.moveTo(2, -31);
    ctx.lineTo(22, -25);
    ctx.lineTo(16, -9);
    ctx.lineTo(2, -15);
    ctx.lineTo(-14, -10);
    ctx.lineTo(-18, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weaponDef.id === 'clockwork_saw') {
    ctx.beginPath();
    ctx.arc(8, -22, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(2, -30);
    ctx.lineTo(21, -24);
    ctx.lineTo(14, -10);
    ctx.lineTo(2, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (enchantDef.id !== 'none') {
    ctx.strokeStyle = enchantDef.color;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

export function drawAllyDefenderBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsed: number,
  phase: number,
) {
  const bob = Math.abs(Math.sin(elapsed * 6.5 + phase)) * 3;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 12 + bob, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1E140E';
  ctx.lineWidth = 1.8;
  // Teal ally cloak & armored body
  ctx.fillStyle = '#0D9488';
  ctx.beginPath();
  ctx.roundRect(-7, -3, 14, 15, 4);
  ctx.fill();
  ctx.stroke();

  // Head & steel helmet
  ctx.fillStyle = '#F5C7A3';
  ctx.beginPath();
  ctx.arc(0, -8, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.arc(0, -10, 6.8, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  // Spear / Halberd
  ctx.fillStyle = '#78350F';
  ctx.fillRect(6, -18, 2.5, 24);
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.moveTo(7.2, -24);
  ctx.lineTo(3.5, -17);
  ctx.lineTo(11, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawEnemyBody(
  ctx: CanvasRenderingContext2D,
  e: EnemyRenderInput,
  elapsed: number,
) {
  const bob = Math.sin(elapsed * 6 + e.id) * (e.isFlying ? 4 : 2);
  const flash = e.flash > 0;

  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.type.startsWith('ghost_')) {
    ctx.globalAlpha = 0.78;
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, e.radius + (e.isFlying ? 14 : 5), e.radius * 0.9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Telegraph ring
  if (e.windup > 0) {
    ctx.strokeStyle = `rgba(239,68,68,${0.4 + e.windup * 0.6})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, bob, e.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Chill / Burn status halo
  if (e.chillTimer > 0) {
    ctx.strokeStyle = 'rgba(56,189,248,0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, bob, e.radius + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (e.burnTimer > 0) {
    ctx.strokeStyle = 'rgba(249,115,22,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, bob, e.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(0, bob);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.2;

  if (e.type.startsWith('dragon_')) {
    const scale = e.isBoss ? 1.48 : 1.05;
    ctx.scale(scale, scale);
    const bodyCol = flash
      ? '#FFFFFF'
      : e.type === 'dragon_frost'
        ? '#0284C7'
        : e.type === 'dragon_obsidian'
          ? '#581C87'
          : e.isBoss
            ? '#B45309'
            : '#DC2626';
    const bellyCol = flash ? '#FFFFFF' : e.type === 'dragon_frost' ? '#BAE6FD' : '#FBBF24';
    const wingFlap = Math.sin(elapsed * 9.5 + e.id) * 14;

    // Articulated Spiked Tail
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.quadraticCurveTo(32, 12 + wingFlap * 0.3, 40, -4);
    ctx.lineTo(31, -8);
    ctx.quadraticCurveTo(22, 2, 10, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Massive Wing
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(14, -34 + wingFlap);
    ctx.lineTo(30, -14 + wingFlap * 0.5);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scaled Torso & Belly Plates
    ctx.beginPath();
    ctx.ellipse(2, 2, 16, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(-2, 5, 10, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Horned Dragon Head Facing Left
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-24, -14, 19, 14, 5);
    ctx.fill();
    ctx.stroke();
    // Horns
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-10, -13);
    ctx.lineTo(-2, -24);
    ctx.lineTo(-5, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing Eye & Jaw
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-18, -9, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Active Dragon Breath Flame/Frost Cone
    if (e.breathTimer > 0) {
      const cone = ctx.createLinearGradient(-22, -4, -155, -4);
      cone.addColorStop(
        0,
        e.type === 'dragon_frost' ? 'rgba(56,189,248,0.92)' : 'rgba(249,115,22,0.92)',
      );
      cone.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(-22, -5);
      ctx.lineTo(-155, -36);
      ctx.lineTo(-155, 28);
      ctx.closePath();
      ctx.fill();
    }
  } else if (e.isBoss) {
    // Towering Boss Overlords (Crypt King, Plague Colossus, Vampire Count, Phantom Sovereign)
    const primary = flash
      ? '#FFFFFF'
      : e.type === 'boss_vampire_count'
        ? '#881337'
        : e.type === 'boss_phantom_sovereign'
          ? '#0E7490'
          : e.type === 'boss_plague_colossus'
            ? '#3F6212'
            : '#334155';
    const trim = flash ? '#FFFFFF' : '#F59E0B';

    // Royal Tattered Cape
    ctx.fillStyle = '#450A0A';
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(26, 26);
    ctx.lineTo(6, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy Legs
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-14, 16, 10, 16);
    ctx.strokeRect(-14, 16, 10, 16);
    ctx.fillRect(4, 16, 10, 16);
    ctx.strokeRect(4, 16, 10, 16);

    // Massive Armored Chest
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.roundRect(-20, -16, 40, 34, 8);
    ctx.fill();
    ctx.stroke();

    // Spiked Pauldrons
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(-20, -10, 9, 0, Math.PI * 2);
    ctx.arc(20, -10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crowned Skull / Boss Head
    ctx.fillStyle = e.type === 'boss_crypt_king' ? '#E2E8F0' : primary;
    ctx.beginPath();
    ctx.arc(0, -25, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-11, -33);
    ctx.lineTo(-8, -45);
    ctx.lineTo(-2, -37);
    ctx.lineTo(0, -47);
    ctx.lineTo(4, -37);
    ctx.lineTo(9, -45);
    ctx.lineTo(11, -33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Crimson Eyes
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-7, -27, 4, 4);
    ctx.fillRect(1, -27, 4, 4);

    // Colossal Rune Warhammer / Halberd
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-26, -34, 5, 42);
    ctx.strokeRect(-26, -34, 5, 42);
    ctx.fillStyle = trim;
    ctx.fillRect(-35, -38, 22, 13);
    ctx.strokeRect(-35, -38, 22, 13);
  } else if (e.type.startsWith('big_zombie_')) {
    // Muscular Big Zombie Brute
    const skin = flash ? '#FFFFFF' : e.type === 'big_zombie_goliath' ? '#365314' : '#4D7C0F';
    ctx.fillStyle = '#3F2E21';
    ctx.fillRect(-10, 11, 8, 11);
    ctx.strokeRect(-10, 11, 8, 11);
    ctx.fillRect(2, 11, 8, 11);
    ctx.strokeRect(2, 11, 8, 11);

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(-16, -12, 32, 25, 7);
    ctx.fill();
    ctx.stroke();

    // Tattered shoulder armor & outstretched fist
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.arc(10, -8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.fillRect(-22, -6, 10, 8);
    ctx.strokeRect(-22, -6, 10, 8);

    // Head
    ctx.beginPath();
    ctx.arc(-2, -19, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-8, -21, 3, 3);
  } else if (e.type.startsWith('skeleton_')) {
    const bone = flash ? '#FFFFFF' : '#E2E8F0';
    // Ribcage & Spine
    ctx.fillStyle = bone;
    ctx.fillRect(-5, -5, 10, 18);
    ctx.strokeRect(-5, -5, 10, 18);
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-6, -1);
    ctx.lineTo(6, -1);
    ctx.moveTo(-6, 4);
    ctx.lineTo(6, 4);
    ctx.stroke();

    // Skull
    ctx.strokeStyle = '#111827';
    ctx.fillStyle = bone;
    ctx.beginPath();
    ctx.arc(0, -13, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-6, -15, 3, 3);
    ctx.fillRect(-1, -15, 3, 3);

    // Bow or Bomb
    if (e.type === 'skeleton_bombardier') {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(-12, 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F97316';
      ctx.fillRect(-13, -6, 3, 4);
    } else {
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-8, 0, 11, Math.PI * 0.6, Math.PI * 1.4);
      ctx.stroke();
    }
  } else if (e.type.startsWith('ghost_')) {
    const glow = flash ? '#FFFFFF' : e.type === 'ghost_wraith' ? '#22D3EE' : '#7DD3FC';
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(-14, -12, -11, 10);
    ctx.lineTo(-5, 16);
    ctx.lineTo(0, 10);
    ctx.lineTo(6, 16);
    ctx.lineTo(12, 10);
    ctx.quadraticCurveTo(14, -12, 0, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#083344';
    ctx.fillRect(-6, -10, 3.5, 4);
    ctx.fillRect(0, -10, 3.5, 4);
  } else if (e.type.startsWith('vampire_')) {
    const cloak = flash ? '#FFFFFF' : '#9F1239';
    // Bat wings for aristocrat / batlord
    if (e.type !== 'vampire_stalker') {
      ctx.fillStyle = '#311022';
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.lineTo(20, -18 + Math.sin(elapsed * 12) * 5);
      ctx.lineTo(15, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // High-collared Crimson Cape + Armor
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(-11, -12);
    ctx.lineTo(0, -18);
    ctx.lineTo(13, -12);
    ctx.lineTo(10, 14);
    ctx.lineTo(-10, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pale Vampire Face
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(0, -13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-5, -15, 2.5, 2.5);
    ctx.fillRect(0, -15, 2.5, 2.5);
  } else {
    // Small Zombies (Shambler / Ghoul / Plague)
    const skin = flash ? '#FFFFFF' : e.type === 'zombie_plague' ? '#84CC16' : '#65A30D';
    ctx.fillStyle = '#573B26';
    ctx.beginPath();
    ctx.roundRect(-9, -4, 18, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.fillRect(-15, -3, 8, 5);
    ctx.strokeRect(-15, -3, 8, 5);
    ctx.beginPath();
    ctx.arc(-1, -11, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-6, -13, 2.5, 2.5);
  }

  ctx.restore();

  if (!e.isBoss && e.hp < e.maxHp) {
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(-w / 2, -e.radius - 13 + bob, w, 4);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-w / 2, -e.radius - 13 + bob, w * Math.max(0, e.hp / e.maxHp), 4);
  }

  ctx.restore();
}

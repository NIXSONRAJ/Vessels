// VESSELS — Handcrafted 16-Bit Pixel Art Sprite & Portrait Engine
// Renders crisp 16x24 top-down RPG sprites (4 dirs, walk frames, possessed black eyes)
// and 32x32 manga-style pixel portraits for every character + entities.

export const CHARACTERS = {
  nick: {
    name: 'NICK MERCER',
    short: 'Nick',
    role: 'Observer · Thesis Lead',
    skin: '#cfa082',
    skinDark: '#9e7054',
    hair: '#17161a',
    hairHi: '#34323b',
    shirt: '#1c1e26',
    shirtHi: '#323645',
    pants: '#171920',
    accent: '#c95c38', // cigarette ember / warmth
    glasses: false,
    tall: true,
    clay: false,
  },
  shiny: {
    name: 'SHINY MAGDELENE',
    short: 'Shiny',
    role: 'Intuition · Cream Cardigan',
    skin: '#c99474',
    skinDark: '#926247',
    hair: '#121015',
    hairHi: '#2d2833',
    shirt: '#ddd2be', // cream knit cardigan matching cover_page.png!
    shirtHi: '#f0e8d7',
    pants: '#1e2029',
    accent: '#9e141b',
    glasses: true, // thick slightly crooked glasses
    tall: false,
    cardigan: true,
  },
  jane: {
    name: 'JANE HARRINGTON',
    short: 'Jane',
    role: 'Exorcist · Medium',
    skin: '#c08e72',
    skinDark: '#875c45',
    hair: '#1c181b',
    hairHi: '#423a40',
    shirt: '#4c3e3c',
    shirtHi: '#6b5754',
    pants: '#252126',
    accent: '#8f7257', // clay on forearms
    glasses: false,
    tall: false,
    clay: true,
  },
  max: {
    name: 'MAX HARRINGTON',
    short: 'Max',
    role: 'Investigator · Veteran',
    skin: '#c79779',
    skinDark: '#91664c',
    hair: '#2a282b',
    hairHi: '#5a565b',
    shirt: '#32383d',
    shirtHi: '#4b535b',
    pants: '#1f2226',
    accent: '#7ea87f', // Geo-K2 sage LED
    glasses: false,
    beard: true,
    tall: true,
  },
  kevin: {
    name: 'KEVIN SHELBY',
    short: 'Kevin',
    role: 'Anchor · Logistics',
    skin: '#c89777',
    skinDark: '#92664a',
    hair: '#19171a',
    hairHi: '#363238',
    shirt: '#3a4654',
    shirtHi: '#546478',
    pants: '#20242d',
    accent: '#c7ae78',
    glasses: false,
    tall: true,
  },
  ethan: {
    name: 'ETHAN GOODMAN',
    short: 'Ethan',
    role: 'Spark · EVP Operator',
    skin: '#d4a688',
    skinDark: '#9c7156',
    hair: '#211916',
    hairHi: '#473630',
    shirt: '#544637',
    shirtHi: '#78634f',
    pants: '#222126',
    accent: '#d9534f',
    glasses: false,
    tall: false,
  },
  cath: {
    name: 'CATH VALENTINE',
    short: 'Cath',
    role: 'Heartbeat · Caretaker',
    skin: '#d1a184',
    skinDark: '#9b6f54',
    hair: '#1b1414',
    hairHi: '#3f302f',
    shirt: '#4a3036',
    shirtHi: '#6b454e',
    pants: '#202029',
    accent: '#d4a574',
    glasses: false,
    tall: false,
  },
  demon: {
    name: 'THE DEMON',
    short: 'Demon',
    role: 'Escaped Entity',
    skin: '#121015',
    skinDark: '#060508',
    hair: '#09080c',
    hairHi: '#241e29',
    shirt: '#0f0c14',
    shirtHi: '#221a2a',
    pants: '#08060a',
    accent: '#d93840',
    horned: true,
    tall: true,
  },
  devil: {
    name: 'THE DEVIL',
    short: 'Devil',
    role: 'First Presence · Mirror World',
    skin: '#191d24',
    skinDark: '#090b0f',
    hair: '#0c0f14',
    hairHi: '#7f8c96',
    shirt: '#14171e',
    shirtHi: '#5a6773',
    pants: '#0d1016',
    accent: '#cbd8e2',
    cosmic: true,
    tall: true,
  },
};

function monoHex(hex) {
  if (!hex || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  return `rgb(${y}, ${Math.min(255, y + 6)}, ${Math.min(255, y + 14)})`;
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

/**
 * Draw a crisp 16-bit top-down RPG character sprite centered horizontally at (cx, footY).
 * Logical pixel scale `s` defaults to 2 (making sprites 32x48 on canvas).
 */
export function drawCharacterSprite(ctx, charId, cx, footY, opts = {}) {
  const base = CHARACTERS[charId] || CHARACTERS.nick;
  const s = opts.scale || 2;
  const dir = opts.dir || 'down'; // down, up, left, right
  const frame = opts.frame || 0; // 0 idle, 1 walkA, 2 walkB
  const time = opts.time || 0;
  const possessed = Boolean(opts.possessed);
  const monochrome = Boolean(opts.monochrome);
  const c = monochrome ? {
    ...base,
    skin: monoHex(base.skin), skinDark: monoHex(base.skinDark),
    hair: monoHex(base.hair), hairHi: monoHex(base.hairHi),
    shirt: monoHex(base.shirt), shirtHi: monoHex(base.shirtHi),
    pants: monoHex(base.pants),
  } : base;
  const collapsed = Boolean(opts.collapsed);
  const holdingLantern = Boolean(opts.lantern);

  ctx.save();

  const bob = collapsed ? 0 : (frame === 0 ? Math.sin(time * 3.1) * 0.45 : (frame === 1 ? -1 : -0.5));
  const x0 = Math.round(cx - 8 * s);
  const y0 = Math.round(footY - (c.tall ? 25 : 23) * s + bob * s);

  // Soft elliptical pixel shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, footY, (collapsed ? 11 : 7) * s, 2.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (collapsed) {
    // Fallen silhouette / draped blanket for tragic story beats
    const blanketColor = opts.blanket ? '#5f5b55' : c.shirt;
    px(ctx, cx - 10 * s, footY - 5 * s, 20 * s, 5 * s, '#0b0b0d');
    px(ctx, cx - 9 * s, footY - 4 * s, 18 * s, 4 * s, blanketColor);
    px(ctx, cx - 7 * s, footY - 4 * s, 6 * s, 3 * s, opts.blanket ? '#77726a' : c.shirtHi);
    px(ctx, cx - 12 * s, footY - 4 * s, 4 * s, 4 * s, opts.blanket ? '#474440' : c.hair);
    if (opts.bloodPool) {
      ctx.fillStyle = 'rgba(130, 12, 18, 0.78)';
      ctx.fillRect(Math.round(cx - 8 * s), Math.round(footY + 0.5 * s), Math.round(14 * s), Math.round(2.5 * s));
    }
    ctx.restore();
    return;
  }

  // Cosmic Devil silhouette: tall floating geometry cloak
  if (c.cosmic) {
    const aura = 0.25 + 0.12 * Math.sin(time * 2.2);
    ctx.fillStyle = `rgba(180, 200, 220, ${aura})`;
    ctx.fillRect(x0 - 2 * s, y0 - 4 * s, 20 * s, 30 * s);
    px(ctx, x0 + 2 * s, y0 - 3 * s, 12 * s, 28 * s, '#090b10');
    px(ctx, x0 + 4 * s, y0 - 1 * s, 8 * s, 24 * s, '#121620');
    // Subtle silver constellation geometry inside
    const pulse = (Math.sin(time * 3) + 1) * 0.5;
    px(ctx, x0 + 7 * s, y0 + 4 * s, 2 * s, 2 * s, pulse > 0.5 ? '#e4edf5' : '#8b9cad');
    px(ctx, x0 + 5 * s, y0 + 9 * s, 1 * s, 1 * s, '#cbd8e2');
    px(ctx, x0 + 10 * s, y0 + 12 * s, 1 * s, 1 * s, '#cbd8e2');
    ctx.restore();
    return;
  }

  // Demon horns if entity
  if (c.horned) {
    px(ctx, x0 + 1 * s, y0 - 4 * s, 3 * s, 4 * s, '#19141d');
    px(ctx, x0, y0 - 6 * s, 2 * s, 3 * s, '#2e2436');
    px(ctx, x0 + 12 * s, y0 - 4 * s, 3 * s, 4 * s, '#19141d');
    px(ctx, x0 + 14 * s, y0 - 6 * s, 2 * s, 3 * s, '#2e2436');
  }

  const legL = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const legR = -legL;

  // Outline glow / crisp dark ink backdrop
  const h = c.tall ? 25 : 23;
  // Legs / shoes
  px(ctx, x0 + 4 * s, y0 + (h - 6 + legL) * s, 3 * s, 5 * s, c.pants);
  px(ctx, x0 + 9 * s, y0 + (h - 6 + legR) * s, 3 * s, 5 * s, c.pants);
  px(ctx, x0 + 4 * s, y0 + (h - 1 + legL) * s, 3 * s, 1.5 * s, '#0b0b0e');
  px(ctx, x0 + 9 * s, y0 + (h - 1 + legR) * s, 3 * s, 1.5 * s, '#0b0b0e');

  // Torso / Cardigan / Jacket
  const bodyY = y0 + 10 * s;
  const bodyH = h - 16;
  px(ctx, x0 + 3 * s, bodyY, 10 * s, bodyH * s, '#070709'); // ink border
  px(ctx, x0 + 3.5 * s, bodyY + 0.5 * s, 9 * s, (bodyH - 0.5) * s, c.shirt);
  px(ctx, x0 + 4.5 * s, bodyY + 1 * s, 3 * s, (bodyH - 2) * s, c.shirtHi);

  if (c.cardigan) {
    // Shiny's dark inner tee + open knit cardigan + buttons
    px(ctx, x0 + 6.5 * s, bodyY + 1 * s, 3 * s, (bodyH - 1) * s, '#17171c');
    px(ctx, x0 + 5.5 * s, bodyY + 2.5 * s, 1 * s, 1 * s, '#968a74');
    px(ctx, x0 + 5.5 * s, bodyY + 5 * s, 1 * s, 1 * s, '#968a74');
  } else if (charId === 'nick' && dir === 'down') {
    // Subtle collar / zipper line
    px(ctx, x0 + 7.5 * s, bodyY + 1 * s, 1 * s, (bodyH - 1) * s, '#484d5e');
  }

  // Arms
  const armSwing = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  px(ctx, x0 + 2 * s, bodyY + (1 + armSwing) * s, 2 * s, 5.5 * s, c.shirt);
  px(ctx, x0 + 12 * s, bodyY + (1 - armSwing) * s, 2 * s, 5.5 * s, c.shirt);
  px(ctx, x0 + 2 * s, bodyY + (6 + armSwing) * s, 2 * s, 1.5 * s, c.clay ? '#7b6149' : c.skin);
  px(ctx, x0 + 12 * s, bodyY + (6 - armSwing) * s, 2 * s, 1.5 * s, c.clay ? '#7b6149' : c.skin);

  // Lantern in right hand if active
  if (holdingLantern) {
    const lx = x0 + 13 * s;
    const ly = bodyY + 6 * s;
    px(ctx, lx - 0.5 * s, ly, 3 * s, 4 * s, '#1f1c18');
    px(ctx, lx + 0.2 * s, ly + 1 * s, 1.6 * s, 2 * s, '#ffcf6e');
  }

  // Head
  px(ctx, x0 + 3.5 * s, y0 + 1.5 * s, 9 * s, 8.5 * s, '#070709');
  px(ctx, x0 + 4 * s, y0 + 2 * s, 8 * s, 8 * s, dir === 'up' ? c.hair : c.skin);
  // Jaw shadow
  if (dir !== 'up') {
    px(ctx, x0 + 4 * s, y0 + 8.5 * s, 8 * s, 1.5 * s, c.skinDark);
  }
  // Beard (Max)
  if (c.beard && dir !== 'up') {
    px(ctx, x0 + 4 * s, y0 + 7.2 * s, 8 * s, 2.8 * s, '#252326');
    px(ctx, x0 + 5.5 * s, y0 + 6.5 * s, 5 * s, 1 * s, '#252326');
  }

  // Hair cap
  px(ctx, x0 + 3 * s, y0, 10 * s, 3.8 * s, c.hair);
  px(ctx, x0 + 4 * s, y0 + 0.8 * s, 4 * s, 1.5 * s, c.hairHi);
  if (charId === 'shiny' || charId === 'cath' || charId === 'jane') {
    // Longer hair framing face/back
    px(ctx, x0 + 2.8 * s, y0 + 2 * s, 1.6 * s, dir === 'up' ? 9 * s : 7 * s, c.hair);
    px(ctx, x0 + 11.6 * s, y0 + 2 * s, 1.6 * s, dir === 'up' ? 9 * s : 7 * s, c.hair);
    if (dir === 'up') {
      px(ctx, x0 + 3.5 * s, y0 + 2 * s, 9 * s, 9 * s, c.hair);
    }
  } else if (dir === 'up') {
    px(ctx, x0 + 3.5 * s, y0 + 2 * s, 9 * s, 6.5 * s, c.hair);
  }

  // Eyes / Glasses / Possessed Black Eyes
  const blink = (Math.sin(time * 0.9 + (charId.charCodeAt(0))) > 0.985) && !possessed && !c.horned;
  if (dir !== 'up' && !blink) {
    const exOff = dir === 'left' ? -1.4 : dir === 'right' ? 1.4 : 0;
    const eyeColor = c.horned ? '#e33b42' : possessed ? '#020204' : '#0f1014';
    const eyeH = possessed ? 2.2 : 1.5;
    const eyeW = possessed ? 1.8 : 1.2;
    px(ctx, x0 + (5.2 + exOff) * s, y0 + 5.2 * s, eyeW * s, eyeH * s, eyeColor);
    px(ctx, x0 + (9.4 + exOff) * s, y0 + 5.2 * s, eyeW * s, eyeH * s, eyeColor);
    if (!possessed && !c.horned) {
      px(ctx, x0 + (5.4 + exOff) * s, y0 + 5.3 * s, 0.5 * s, 0.5 * s, '#fff');
      px(ctx, x0 + (9.6 + exOff) * s, y0 + 5.3 * s, 0.5 * s, 0.5 * s, '#fff');
    }
    if (c.glasses) {
      ctx.strokeStyle = '#19171a';
      ctx.lineWidth = Math.max(1, s * 0.6);
      // Slightly crooked glasses!
      ctx.strokeRect(x0 + (4.5 + exOff) * s, y0 + 4.8 * s, 2.8 * s, 2.4 * s);
      ctx.strokeRect(x0 + (8.6 + exOff) * s, y0 + 4.5 * s, 2.8 * s, 2.4 * s);
      px(ctx, x0 + (7.3 + exOff) * s, y0 + 5.5 * s, 1.3 * s, 0.6 * s, '#19171a');
    }
    // Nick's subtle cigarette ember when idle
    if (charId === 'nick' && opts.smoking && dir === 'down') {
      px(ctx, x0 + 9.2 * s, y0 + 8.3 * s, 2.6 * s, 0.6 * s, '#e8e4da');
      px(ctx, x0 + 11.4 * s, y0 + 8.3 * s, 0.8 * s, 0.6 * s, '#ff683b');
    }
  }

  ctx.restore();
}

/**
 * Draw a crisp 32x32 pixel portrait bust for JRPG dialogue boxes & storyboard cuts.
 */
export function drawPortrait(canvas, charId, expression = 'normal') {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  const c = CHARACTERS[charId] || CHARACTERS.nick;
  const u = W / 32;

  // Dramatic dark halftone backdrop
  ctx.fillStyle = expression === 'possessed' ? '#120608' : expression === 'devil' ? '#0b0e14' : '#111218';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = expression === 'possessed' ? 'rgba(217, 56, 64, 0.14)' : 'rgba(199, 174, 120, 0.08)';
  for (let y = 0; y < 32; y += 2) {
    for (let x = (y % 4 === 0 ? 0 : 1); x < 32; x += 2) {
      ctx.fillRect(x * u, y * u, u * 0.8, u * 0.8);
    }
  }

  if (charId === 'devil') {
    px(ctx, 8 * u, 2 * u, 16 * u, 30 * u, '#05070b');
    px(ctx, 11 * u, 5 * u, 10 * u, 25 * u, '#0e131d');
    const stars = [[13, 8], [18, 10], [15, 14], [19, 17], [12, 20], [17, 23]];
    ctx.strokeStyle = 'rgba(203, 216, 226, 0.5)';
    ctx.lineWidth = u * 0.5;
    ctx.beginPath();
    stars.forEach(([sx, sy], i) => {
      if (i === 0) ctx.moveTo(sx * u, sy * u);
      else ctx.lineTo(sx * u, sy * u);
    });
    ctx.stroke();
    stars.forEach(([sx, sy]) => px(ctx, (sx - 0.6) * u, (sy - 0.6) * u, 1.2 * u, 1.2 * u, '#eef4fa'));
    return;
  }

  if (charId === 'demon') {
    px(ctx, 4 * u, 2 * u, 4 * u, 10 * u, '#1b1520');
    px(ctx, 24 * u, 2 * u, 4 * u, 10 * u, '#1b1520');
    px(ctx, 8 * u, 8 * u, 16 * u, 20 * u, '#0c090e');
    px(ctx, 11 * u, 13 * u, 3 * u, 2.5 * u, '#e53940');
    px(ctx, 18 * u, 13 * u, 3 * u, 2.5 * u, '#e53940');
    return;
  }

  // Shoulders
  px(ctx, 5 * u, 23 * u, 22 * u, 9 * u, c.shirt);
  px(ctx, 7 * u, 24 * u, 5 * u, 8 * u, c.shirtHi);
  if (c.cardigan) px(ctx, 12 * u, 23 * u, 8 * u, 9 * u, '#15151a');
  // Neck
  px(ctx, 13 * u, 19 * u, 6 * u, 5 * u, c.skinDark);
  // Hair back
  if (charId === 'shiny' || charId === 'cath' || charId === 'jane') {
    px(ctx, 6 * u, 6 * u, 20 * u, 21 * u, c.hair);
  }
  // Head
  px(ctx, 9 * u, 7 * u, 14 * u, 14 * u, c.skin);
  px(ctx, 9 * u, 18 * u, 14 * u, 3 * u, c.skinDark);
  if (c.beard) px(ctx, 9 * u, 16 * u, 14 * u, 5 * u, '#242226');
  // Hair top
  px(ctx, 8 * u, 4 * u, 16 * u, 6 * u, c.hair);
  px(ctx, 10 * u, 5.5 * u, 6 * u, 2 * u, c.hairHi);
  if (charId === 'shiny' || charId === 'cath' || charId === 'jane') {
    px(ctx, 8 * u, 8 * u, 2.5 * u, 12 * u, c.hair);
    px(ctx, 21.5 * u, 8 * u, 2.5 * u, 12 * u, c.hair);
  }

  // Eyes (echoing cover_page.png hollow pitch-black eyes when possessed/hollow!)
  const isHollow = expression === 'possessed' || expression === 'hollow';
  const eyeCol = isHollow ? '#020204' : '#101014';
  const eyeH = isHollow ? 3.5 : expression === 'shock' ? 2.8 : 2;
  px(ctx, 11 * u, 12.5 * u, 3.5 * u, eyeH * u, isHollow ? '#020204' : '#ede7db');
  px(ctx, 17.5 * u, 12.5 * u, 3.5 * u, eyeH * u, isHollow ? '#020204' : '#ede7db');
  if (!isHollow) {
    px(ctx, 12.3 * u, 12.7 * u, 1.8 * u, 1.8 * u, eyeCol);
    px(ctx, 18.8 * u, 12.7 * u, 1.8 * u, 1.8 * u, eyeCol);
    px(ctx, 12.5 * u, 12.9 * u, 0.7 * u, 0.7 * u, '#fff');
    px(ctx, 19 * u, 12.9 * u, 0.7 * u, 0.7 * u, '#fff');
  } else {
    px(ctx, 12.2 * u, 13.5 * u, 1 * u, 1 * u, 'rgba(217, 56, 64, 0.3)');
    px(ctx, 18.7 * u, 13.5 * u, 1 * u, 1 * u, 'rgba(217, 56, 64, 0.3)');
  }

  // Eyebrows
  const browY = expression === 'shock' ? 10.6 : expression === 'tense' ? 11.4 : 11.6;
  px(ctx, 11 * u, browY * u, 3.6 * u, 0.9 * u, c.hair);
  px(ctx, 17.4 * u, (browY - 0.3) * u, 3.6 * u, 0.9 * u, c.hair);

  // Glasses (Shiny's thick slightly crooked frames)
  if (c.glasses) {
    ctx.strokeStyle = '#141217';
    ctx.lineWidth = u * 1.1;
    ctx.strokeRect(10.2 * u, 11.8 * u, 5 * u, 4 * u);
    ctx.strokeRect(16.8 * u, 11.4 * u, 5 * u, 4 * u);
    px(ctx, 15.2 * u, 13 * u, 1.6 * u, 0.9 * u, '#141217');
  }

  // Mouth
  if (expression === 'shock') {
    px(ctx, 14.5 * u, 17.2 * u, 3 * u, 2 * u, '#2a1618');
  } else if (expression === 'possessed') {
    px(ctx, 13.5 * u, 17.6 * u, 5 * u, 0.8 * u, '#241517');
    px(ctx, 13 * u, 17.1 * u, 1 * u, 0.8 * u, '#241517');
    px(ctx, 18 * u, 17.1 * u, 1 * u, 0.8 * u, '#241517');
  } else {
    px(ctx, 14 * u, 17.5 * u, 4 * u, 0.8 * u, '#5e3c2f');
  }

  // Subtle crimson vignette border for possessed
  if (expression === 'possessed') {
    ctx.strokeStyle = 'rgba(217, 56, 64, 0.65)';
    ctx.lineWidth = u;
    ctx.strokeRect(u * 0.5, u * 0.5, W - u, H - u);
  }
}

/**
 * Draw the circular damaged Varadan / Mirror Key Symbol in crisp pixel-vector geometry.
 */
export function drawKeySymbol(ctx, cx, cy, r, opts = {}) {
  const damaged = Boolean(opts.damaged);
  const glow = opts.glow || 0;
  const color = opts.color || '#c7ae78';
  ctx.save();
  if (glow > 0) {
    ctx.shadowColor = opts.glowColor || '#d93840';
    ctx.shadowBlur = glow;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, damaged ? Math.PI * 1.15 : Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = Math.max(1, r * 0.055);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.64, damaged ? 0.4 : 0, damaged ? Math.PI * 1.35 : Math.PI * 2);
  ctx.stroke();

  // Inner concentric arcs + fulfillment fulcrum
  const spokes = damaged ? 3 : 6;
  for (let i = 0; i < spokes; i++) {
    const a = (i / 6) * Math.PI * 2 + (opts.spin || 0);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.16);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

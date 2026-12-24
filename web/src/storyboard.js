// VESSELS — Animated 2D Comic/Manga Storyboard Canvas Engine
// Pairs our 10 handcrafted 16-bit gothic manga splash plates with live animated pixel-art
// overlays (rain, lightning, flickering lantern light, breathing pixel sprites, Geo-K2 spike,
// mirror fractures, steaming Hole mist, screentone parallax, and camera shake on horror reveals).

import { CHARACTERS, drawCharacterSprite, drawKeySymbol } from './sprites.js';

const PANELS = {
  prologue: 'assets/panels/panel_prologue_hole.webp',
  nickSleep: 'assets/panels/panel_nick_sleep.webp',
  well: 'assets/panels/panel_varadan_well.webp',
  mirrorPos: 'assets/panels/panel_mirror_possession.webp',
  storm: 'assets/panels/panel_storm_house.webp',
  kitchen: 'assets/panels/panel_kitchen_geok2.webp',
  wrathEnvy: 'assets/panels/panel_sins_wrath_envy.webp',
  slothGreed: 'assets/panels/panel_sins_sloth_greed.webp',
  devil: 'assets/panels/panel_mirror_world_devil.webp',
  ending: 'assets/panels/panel_ending_hole.webp',
};

// Complete chapter-to-scene storyboard director map for ALL 27 sections!
export const CHAPTER_SCENES = {
  0:  { loc: 'VESSELS · NOVEL', time: '18+ EDITION', geok2: '0.0 mG', map: 'harrington', phase: 'before', plate: 'mirrorPos', cast: ['shiny', 'nick'], fx: 'mist', beats: ['TITLE', 'DEDICATION'] },
  1:  { loc: 'ADVISORY', time: 'PREFERENCES', geok2: '0.2 mG', map: 'harrington', phase: 'before', plate: 'storm', cast: ['nick'], fx: 'rain', beats: ['AGE 18+', 'AUDIO', 'DARK MODE'] },
  2:  { loc: 'SYNOPSIS', time: 'ONE NIGHT', geok2: '2.1 mG', map: 'varadan', phase: 'before', plate: 'well', cast: ['nick', 'shiny', 'jane', 'max'], fx: 'symbol', beats: ['THE KEY', 'THE DOOR', 'SEVEN SINS'] },
  3:  { loc: 'CONTENTS', time: '27 PAGES', geok2: '0.3 mG', map: 'harrington', phase: 'before', plate: 'kitchen', cast: ['nick', 'shiny', 'kevin', 'ethan', 'cath'], fx: 'lantern', beats: ['PART I', 'PART II', 'PART III', 'PART IV–V'] },
  4:  { loc: 'HARRINGTON GARDEN', time: 'TUESDAY AM', geok2: '0.0 mG', map: 'garden', phase: 'epilogue', plate: 'prologue', cast: ['shiny', 'nick'], fx: 'mist', beats: ['THE HOLE', 'SIX BODIES', 'THE CRYING'] },
  5:  { loc: "NICK'S APARTMENT", time: '5:09 AM', geok2: '1.8 mG', map: 'apartment', phase: 'before', plate: 'nickSleep', cast: ['nick'], fx: 'glitch', beats: ['THE COLD', 'THE COPY', '4:57 AM', 'THE HAIR'] },
  6:  { loc: 'CAMPUS & THESIS', time: 'BEFORE', geok2: '0.2 mG', map: 'harrington', phase: 'before', plate: 'kitchen', cast: ['nick', 'shiny', 'kevin', 'ethan', 'cath'], fx: 'lantern', beats: ['THE FIVE', 'SHINY', 'THE WOUND'] },
  7:  { loc: 'HARRINGTON DOOR', time: '4:17 PM', geok2: '0.4 mG', map: 'harrington', phase: 'before', plate: 'mirrorPos', cast: ['shiny', 'max', 'jane', 'kevin'], fx: 'mist', beats: ['THE CHANNEL', 'LANA', 'THE KEY'] },
  8:  { loc: 'VARADAN ESTATE', time: 'AFTERNOON', geok2: '7.2+ mG', map: 'varadan', phase: 'before', plate: 'well', cast: ['nick', 'shiny', 'max', 'jane', 'ethan', 'cath'], fx: 'symbol', beats: ['TAMARIND', 'THE WELL', 'SYMBOL', 'EVP VOICE'] },
  9:  { loc: "NICK'S DESK", time: '11:43 PM', geok2: '3.6 mG', map: 'apartment', phase: 'before', plate: 'nickSleep', cast: ['nick'], fx: 'symbol', beats: ['MISSING ARC', 'MIRROR KEY', 'SILENCE'] },
  10: { loc: 'HARRINGTON HOUSE', time: 'EVENING', geok2: '0.5 mG', map: 'harrington', phase: 'before', plate: 'kitchen', cast: ['nick', 'shiny', 'max', 'jane', 'kevin', 'ethan', 'cath'], fx: 'lantern', beats: ['SEVEN IN', 'ROOMS', 'LANTERNS'] },
  11: { loc: 'HARRINGTON HALL', time: 'LATE NIGHT', geok2: '1.4 mG', map: 'harrington', phase: 'before', plate: 'mirrorPos', cast: ['nick', 'shiny', 'jane'], fx: 'mist', beats: ['THE HOUSE', 'BEFORE', 'WATCHING'] },
  12: { loc: 'HALLWAY MIRROR', time: '11:15 PM', geok2: '4.2 mG', map: 'harrington', phase: 'possession', plate: 'mirrorPos', cast: ['shiny', 'demon', 'nick'], fx: 'mirrorCrack', beats: ['14°C COLD', 'ONE DROP', 'THE GOAT', 'VESSEL'] },
  13: { loc: 'THE CYCLONE', time: '11:30 PM', geok2: '4.9 mG', map: 'harrington', phase: 'storm', plate: 'storm', cast: ['max', 'kevin', 'nick', 'shiny'], fx: 'storm', beats: ['THE TREE', '2 INCHES', 'FLOODED'] },
  14: { loc: 'LIVING ROOM', time: '11:50 PM', geok2: '4.9 mG', map: 'harrington', phase: 'storm', plate: 'kitchen', cast: ['max', 'kevin', 'nick', 'jane', 'ethan'], fx: 'geok2', beats: ['4.9 mG', '10:47 PM', 'THE DOOR'] },
  15: { loc: 'KITCHEN TABLE', time: '12:09 AM', geok2: '5.3 mG', map: 'harrington', phase: 'storm', plate: 'kitchen', cast: ['jane', 'nick', 'shiny', 'kevin', 'ethan', 'max', 'cath'], fx: 'lantern', beats: ['MIRROR WORLD', 'THE DEVIL', 'THE VESSEL'] },
  16: { loc: 'FIRST SIN · WRATH', time: '12:31 AM', geok2: '5.8 mG', map: 'harrington', phase: 'wrath', plate: 'wrathEnvy', cast: ['ethan', 'nick', 'kevin', 'jane', 'shiny'], fx: 'blood', beats: ['EVP SCREAM', 'BREADKNIFE', 'DARKNESS', 'LOCKED IN'] },
  17: { loc: 'SECOND SIN · ENVY', time: '2:43 AM', geok2: '6.4 mG', map: 'garden', phase: 'envy', plate: 'wrathEnvy', cast: ['max', 'shiny', 'kevin'], fx: 'blood', beats: ['BASEMENT', 'LANA AUDIO', '2:43 AM', 'TEA'] },
  18: { loc: 'THIRD SIN · SLOTH', time: '3:22 AM', geok2: '6.9 mG', map: 'harrington', phase: 'sloth', plate: 'slothGreed', cast: ['cath', 'kevin', 'shiny', 'nick'], fx: 'drip', beats: ['7 MINUTES', 'FOUR WORDS', 'BATHTUB', '4:01 AM'] },
  19: { loc: 'FOURTH SIN · GLUTTONY', time: '3:36 AM', geok2: '7.0 mG', map: 'harrington', phase: 'sloth', plate: 'slothGreed', cast: ['kevin'], fx: 'lantern', beats: ['NOTEBOOKS', 'FOUR WORDS'] },
  20: { loc: 'GREED & LUST', time: '4:34 AM', geok2: '7.2+ mG', map: 'harrington', phase: 'greed', plate: 'mirrorPos', cast: ['jane', 'shiny', 'nick'], fx: 'mirrorCrack', beats: ['LANA GONE', 'JANE', 'KITCHEN', 'THE PRICE'] },
  21: { loc: 'THE MIRROR WORLD', time: '4:58 AM', geok2: '7.2+ mG', map: 'mirror', phase: 'mirror', plate: 'devil', cast: ['nick', 'devil', 'demon'], fx: 'mirror', beats: ['GREY WORLD', 'THE DOOR', '5:41 AM', 'THE SOUL'] },
  22: { loc: 'KITCHEN DAWN', time: '5:44 AM', geok2: '2.4 mG', map: 'harrington', phase: 'hole', plate: 'kitchen', cast: ['shiny', 'nick'], fx: 'mist', beats: ['VACATED', 'MEMORY', 'LOVE'] },
  23: { loc: 'THE GARDEN HOLE', time: '6:01 AM', geok2: '0.0 mG', map: 'garden', phase: 'hole', plate: 'ending', cast: ['nick', 'shiny'], fx: 'rainMist', beats: ['11 MIN LEFT', 'HAND IN HAND', 'SHE JUMPED'] },
  24: { loc: 'EPILOGUE', time: 'TWO MONTHS', geok2: '0.0 mG', map: 'garden', phase: 'epilogue', plate: 'prologue', cast: ['shiny', 'nick'], fx: 'mist', beats: ['EMPTY BATTERY', 'TWO SOUNDS', '…RIGHT?'] },
  25: { loc: 'ABOUT THE AUTHOR', time: 'NIXSON', geok2: '0.0 mG', map: 'apartment', phase: 'epilogue', plate: 'devil', cast: ['nick'], fx: 'symbol', beats: ['AUTHOR', 'CRAFT'] },
  26: { loc: 'ACKNOWLEDGEMENTS', time: 'FIN', geok2: '0.0 mG', map: 'garden', phase: 'epilogue', plate: 'ending', cast: ['nick', 'shiny'], fx: 'mist', beats: ['TO ALL', 'TO HER'] },
};

const SFX_RULES = [
  [/maxing out|7\.2/i, '7.2+ mG!!'],
  [/screamed|scream/i, 'KRRRRR—!'],
  [/shattered|glass broke|crack/i, 'CRACK!!'],
  [/tamarind.*fell|house shook|enormous/i, 'THOOOM!!'],
  [/chirped|alarm/i, 'CHIRP!'],
  [/stuttered/i, 'TK-TK-TK'],
  [/bathtub|water/i, 'DRIP…'],
  [/she jumped|earth closed/i, '…'],
  [/nick\.\s*it's\.\s*shiny/i, 'FOUR WORDS'],
  [/good,\s*the devil/i, 'GOOD.'],
  [/one drop/i, 'DROP.'],
];

const imageCache = new Map();
function getPlateImage(key) {
  const url = PANELS[key] || PANELS.prologue;
  if (!imageCache.has(url)) {
    const img = new Image();
    img.src = url;
    imageCache.set(url, img);
  }
  return imageCache.get(url);
}

export class StoryboardEngine {
  constructor(canvas, sfxEl, captionEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sfxEl = sfxEl;
    this.captionEl = captionEl;
    this.scene = CHAPTER_SCENES[4];
    this.beatIdx = 0;
    this.pRatio = 0;
    this.time = 0;
    this.shake = 0;
    this.flash = 0;
    this.mood = 'dread';
    this.active = true;
    this.rafId = null;
    this.lastTs = 0;
    this.particles = Array.from({ length: 65 }, () => ({
      x: Math.random() * 640,
      y: Math.random() * 400,
      v: 90 + Math.random() * 140,
      s: 1 + Math.random() * 2,
    }));
    this.sfxTimer = null;
  }

  start() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const loop = (now) => {
      if (!this.active) { this.rafId = null; return; }
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this.time += dt;
      this.shake = Math.max(0, this.shake - dt * 18);
      this.flash = Math.max(0, this.flash - dt * 2.2);
      this.render(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setChapter(chId) {
    this.scene = CHAPTER_SCENES[chId] || CHAPTER_SCENES[4];
    this.beatIdx = 0;
    this.pRatio = 0;
    this.flash = 0.25;
    getPlateImage(this.scene.plate);
    return this.scene;
  }

  setBeat(idx, total) {
    this.beatIdx = idx;
    this.pRatio = total > 1 ? idx / (total - 1) : 0;
    this.shake = 2.5;
  }

  onParagraph(text, pIdx, totalP, mood = 'dread') {
    this.pRatio = totalP > 1 ? pIdx / (totalP - 1) : 0;
    this.mood = mood;
    const numBeats = this.scene.beats.length;
    this.beatIdx = Math.min(numBeats - 1, Math.floor(this.pRatio * numBeats));

    // Update manga caption box with concise excerpt
    const clean = text.replace(/\n+/g, ' ').trim();
    if (this.captionEl) {
      this.captionEl.textContent = clean.length > 195 ? `${clean.slice(0, 192)}…` : clean;
    }

    // Trigger manga SFX burst + camera shake on dramatic words
    for (const [re, label] of SFX_RULES) {
      if (re.test(clean)) {
        this.triggerSfx(label);
        this.shake = label.includes('!') ? 7 : 3;
        if (label.includes('THOOOM') || label.includes('CRACK') || label.includes('7.2')) {
          this.flash = 0.55;
        }
        break;
      }
    }
    if (mood === 'devil' || mood === 'demon') {
      this.shake = 3.5;
    }
  }

  triggerSfx(label) {
    if (!this.sfxEl) return;
    this.sfxEl.textContent = label;
    this.sfxEl.classList.add('is-visible');
    clearTimeout(this.sfxTimer);
    this.sfxTimer = setTimeout(() => {
      this.sfxEl.classList.remove('is-visible');
    }, 2100);
  }

  render(dt) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const sc = this.scene;

    ctx.save();
    ctx.fillStyle = '#050507';
    ctx.fillRect(0, 0, W, H);

    // Camera shake for impact beats
    if (this.shake > 0.1) {
      ctx.translate((Math.random() - 0.5) * this.shake * 2, (Math.random() - 0.5) * this.shake * 2);
    }

    // 0. Procedural 16-bit atmospheric fallback landscape (ensures canvas is never bare black)
    const skyG = ctx.createLinearGradient(0, 0, 0, H);
    if (sc.phase === 'mirror') {
      skyG.addColorStop(0, '#2a323b'); skyG.addColorStop(0.55, '#191f26'); skyG.addColorStop(1, '#0c0f13');
    } else if (sc.fx === 'blood' || sc.fx === 'mirrorCrack') {
      skyG.addColorStop(0, '#180c0f'); skyG.addColorStop(0.6, '#0e0a0e'); skyG.addColorStop(1, '#060507');
    } else {
      skyG.addColorStop(0, '#1a2029'); skyG.addColorStop(0.58, '#13161b'); skyG.addColorStop(1, '#07080a');
    }
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, W, H);
    // Subtle distant horizon silhouettes (house roofline & ancient tamarind canopy)
    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(40, H * 0.44, 170, H * 0.56);
    ctx.beginPath(); ctx.moveTo(24, H * 0.45); ctx.lineTo(125, H * 0.30); ctx.lineTo(226, H * 0.45); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(W - 110, H * 0.38, 78, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(W - 122, H * 0.38, 24, H * 0.62);
    // Distant amber window glow
    ctx.fillStyle = `rgba(226, 164, 76, ${0.42 + Math.sin(this.time * 5) * 0.12})`;
    ctx.fillRect(98, H * 0.52, 26, 32);

    // 1. Draw the 16-bit gothic manga splash plate with subtle breathing Ken-Burns pan
    const img = getPlateImage(sc.plate);
    if (img && img.complete && img.naturalWidth > 0) {
      const zoom = 1.06 + 0.05 * Math.sin(this.time * 0.28) + this.pRatio * 0.05;
      const panX = (this.pRatio - 0.5) * -36 + Math.sin(this.time * 0.35) * 8;
      const panY = Math.cos(this.time * 0.22) * 5;
      const dw = W * zoom;
      const dh = H * zoom;
      ctx.drawImage(img, (W - dw) / 2 + panX, (H - dh) / 2 + panY, dw, dh);
      if (sc.fx === 'mirror' || this.mood === 'devil') {
        ctx.fillStyle = 'rgba(130, 148, 168, 0.18)';
        ctx.fillRect(0, 0, W, H);
      } else if (this.mood === 'demon' || this.mood === 'vessel') {
        ctx.fillStyle = 'rgba(110, 10, 16, 0.22)';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // 2. Scene-specific animated FX layers
    if (sc.fx === 'rain' || sc.fx === 'storm' || sc.fx === 'rainMist') {
      const count = sc.fx === 'storm' ? 65 : 34;
      ctx.strokeStyle = 'rgba(205, 222, 240, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        p.x -= p.v * 0.32 * dt;
        p.y += p.v * 1.45 * dt;
        if (p.y > H) { p.y = -15; p.x = Math.random() * (W + 140); }
        if (p.x < -30) p.x = W + 20;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 5, p.y + 13);
      }
      ctx.stroke();
      if (sc.fx === 'storm' && Math.sin(this.time * 1.37) > 0.992) {
        this.flash = 0.6;
      }
    }

    if (sc.fx === 'mist' || sc.fx === 'rainMist' || sc.fx === 'mirror') {
      for (let i = 0; i < 4; i++) {
        const mx = ((this.time * (14 + i * 5) + i * 190) % (W + 240)) - 120;
        const my = H * 0.58 + Math.sin(this.time * 0.6 + i) * 20;
        const g = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
        g.addColorStop(0, sc.fx === 'mirror' ? 'rgba(195,210,224,0.14)' : 'rgba(190,198,208,0.10)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(mx - 130, my - 90, 260, 180);
      }
    }

    if (sc.fx === 'lantern' || sc.fx === 'geok2') {
      const f = 0.1 + Math.sin(this.time * 11) * 0.03 + Math.sin(this.time * 23) * 0.015;
      const lg = ctx.createRadialGradient(W * 0.45, H * 0.6, 20, W * 0.45, H * 0.6, 300);
      lg.addColorStop(0, `rgba(255, 190, 95, ${f})`);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
    }

    if (sc.fx === 'symbol') {
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.12 * Math.sin(this.time * 2);
      drawKeySymbol(ctx, W * 0.78, H * 0.34, 48, {
        damaged: true, color: '#d8c08c', glow: 14, glowColor: '#c8323a', spin: this.time * 0.14,
      });
      ctx.restore();
    }

    if (sc.fx === 'mirrorCrack' && this.beatIdx >= 1) {
      ctx.strokeStyle = 'rgba(235, 240, 248, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W * 0.68, 0);
      ctx.lineTo(W * 0.61, H * 0.35);
      ctx.lineTo(W * 0.72, H * 0.62);
      ctx.lineTo(W * 0.57, H);
      ctx.stroke();
    }

    if (sc.fx === 'blood' || sc.fx === 'drip') {
      // Subtle crimson corner heartbeat pulse
      const pulse = Math.pow(Math.max(0, Math.sin(this.time * 3.4)), 4) * 0.22;
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(140, 12, 18, ${0.22 + pulse})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    // 3. Manga Inset Sprite Corner Box (shows animated 16-bit character actors reacting live!)
    if (sc.cast && sc.cast.length > 0 && this.beatIdx >= 0) {
      const boxW = Math.min(200, 32 + sc.cast.slice(0, 3).length * 44);
      const boxH = 66;
      const bx = 12;
      const by = 12;
      ctx.fillStyle = 'rgba(6, 6, 9, 0.80)';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = this.mood === 'demon' || this.mood === 'vessel' ? '#d93840' : '#c7ae78';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boxW, boxH);
      sc.cast.slice(0, 3).forEach((id, i) => {
        drawCharacterSprite(ctx, id, bx + 34 + i * 44, by + 57, {
          scale: 1.55,
          dir: 'down',
          time: this.time + i,
          possessed: (id === 'shiny' && (sc.phase === 'possession' || sc.phase === 'wrath' || sc.phase === 'envy' || sc.phase === 'sloth' || sc.phase === 'greed')) || id === 'demon',
          monochrome: sc.phase === 'mirror',
        });
      });
    }

    // 4. Geo-K2 live waveform strip (upper-right corner when reading high-EMF chapters)
    if (sc.fx === 'geok2' || sc.geok2.includes('4.') || sc.geok2.includes('5.') || sc.geok2.includes('6.') || sc.geok2.includes('7.')) {
      const gw = 110;
      const gh = 28;
      const gx = W - gw - 12;
      const gy = 12;
      ctx.fillStyle = 'rgba(8, 10, 12, 0.85)';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = sc.geok2.includes('7.') ? '#d93840' : '#e2a44c';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, gw, gh);
      ctx.strokeStyle = sc.geok2.includes('7.') ? '#ff4750' : '#f0b857';
      ctx.beginPath();
      for (let x = 0; x < gw - 8; x += 2) {
        const amp = sc.geok2.includes('7.') ? 10 : 6;
        const y = gy + gh / 2 + Math.sin(this.time * 18 + x * 0.35) * amp * Math.cos(this.time * 4 + x * 0.08);
        if (x === 0) ctx.moveTo(gx + 4 + x, y);
        else ctx.lineTo(gx + 4 + x, y);
      }
      ctx.stroke();
    }

    // 5. Crisp Manga Border & Ink Corners + Flash
    ctx.strokeStyle = '#040406';
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, W, H);

    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(235, 240, 255, ${this.flash})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }
}

export function getPlateUrl(chId) {
  const sc = CHAPTER_SCENES[chId] || CHAPTER_SCENES[4];
  return PANELS[sc.plate] || PANELS.prologue;
}

export function getCharacterColor(charId) {
  return (CHARACTERS[charId] && CHARACTERS[charId].shirtHi) || '#c7ae78';
}

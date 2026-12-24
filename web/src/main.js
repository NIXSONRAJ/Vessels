// VESSELS — Main Application Controller
// Connects the 27-chapter verbatim story, animated 16-bit manga storyboard, multi-panel
// comic grid, playable 16-bit top-down RPG open world, modulated female voice engine,
// atmospheric audio foley, and localStorage annotations ecosystem.

import { AnnotationsStore } from './annotations.js';
import { VesselsAudioEngine } from './audio.js';
import { drawPortrait, CHARACTERS } from './sprites.js';
import { StoryboardEngine, CHAPTER_SCENES, getPlateUrl, getCharacterColor } from './storyboard.js';
import { WorldEngine } from './world.js';

const PREFS_KEY = 'vessels_prefs_v1';

const state = {
  story: null,
  chapters: [],
  chIdx: 4, // Default entry to PROLOGUE — The Legend of the Hole
  mode: 'storybook', // 'storybook' | 'comic' | 'world'
  activePIdx: 0,
  autoAdvance: true,
  autoScroll: true,
  scanlines: true,
  inspectedPara: null, // { chId, pIdx }
  activeHotspot: null,
  prefs: {
    theme: 'dark',
    font: 'classic',
    fontSize: 18,
    lineSpace: 1.8,
    align: 'left',
  },
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const annotations = new AnnotationsStore();
let storyboard = null;
let world = null;
let audio = null;
let coverAnimId = null;

function announce(msg) {
  const el = $('#sr-announcer');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => { el.textContent = msg; }, 30);
}

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      Object.assign(state.prefs, p.prefs || {});
      state.autoAdvance = p.autoAdvance ?? true;
      state.autoScroll = p.autoScroll ?? true;
      state.scanlines = p.scanlines ?? true;
    }
  } catch { /* ignore */ }
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      prefs: state.prefs,
      autoAdvance: state.autoAdvance,
      autoScroll: state.autoScroll,
      scanlines: state.scanlines,
    }));
  } catch { /* ignore */ }
}

function applyVisualPrefs() {
  document.documentElement.setAttribute('data-theme', state.prefs.theme);
  document.documentElement.style.setProperty('--book-size', `${state.prefs.fontSize}px`);
  document.documentElement.style.setProperty('--book-lh', `${state.prefs.lineSpace}`);

  const bookEl = $('#book-paragraphs');
  if (bookEl) {
    bookEl.className = `book-paragraphs font-${state.prefs.font}`;
    bookEl.setAttribute('data-align', state.prefs.align);
  }
  const stage = $('.canvas-stage');
  if (stage) stage.classList.toggle('has-scanlines', state.scanlines);

  $('#pref-theme').value = state.prefs.theme;
  $('#pref-font').value = state.prefs.font;
  $('#pref-fontsize').value = String(state.prefs.fontSize);
  $('#val-fontsize').textContent = `${state.prefs.fontSize}px`;
  $('#pref-linespace').value = String(state.prefs.lineSpace);
  $('#val-linespace').textContent = Number(state.prefs.lineSpace).toFixed(2);
  $('#pref-align').value = state.prefs.align;
  $('#pref-scanlines').checked = state.scanlines;
  $('#pref-auto-scroll').checked = state.autoScroll;
}

// Cover ambient floating ash/dust canvas
function startCoverFx() {
  const c = $('#cover-fx-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
  resize();
  window.addEventListener('resize', resize);
  const specks = Array.from({ length: 48 }, () => ({
    x: Math.random() * c.width,
    y: Math.random() * c.height,
    r: 1 + Math.random() * 2,
    vy: 8 + Math.random() * 18,
    vx: -6 + Math.random() * 12,
    a: 0.15 + Math.random() * 0.45,
  }));
  const tick = () => {
    if ($('#cover-screen').hidden) { coverAnimId = null; return; }
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of specks) {
      s.x += s.vx * 0.016;
      s.y += s.vy * 0.016;
      if (s.y > c.height + 10) { s.y = -10; s.x = Math.random() * c.width; }
      if (s.x < -10) s.x = c.width + 10;
      if (s.x > c.width + 10) s.x = -10;
      ctx.fillStyle = `rgba(214, 191, 141, ${s.a})`;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    coverAnimId = requestAnimationFrame(tick);
  };
  coverAnimId = requestAnimationFrame(tick);
}

function buildAnnotatedFragment(segments) {
  const frag = document.createDocumentFragment();
  for (const s of segments) {
    let node = document.createTextNode(s.t);
    if (s.i) {
      const em = document.createElement('em');
      em.appendChild(node);
      node = em;
    }
    if (s.b) {
      const strong = document.createElement('strong');
      strong.appendChild(node);
      node = strong;
    }
    frag.appendChild(node);
  }
  return frag;
}

function getPartKicker(ch) {
  if (ch.type === 'FRONT_MATTER') return 'FRONT MATTER · UNABRIDGED';
  if (ch.type === 'BACK_MATTER') return 'BACK MATTER · APPENDIX';
  if (ch.id === 4) return 'PROLOGUE';
  if (ch.id >= 5 && ch.id <= 11) return 'PART ONE · BEFORE THE DARK';
  if (ch.id >= 12 && ch.id <= 15) return 'PART TWO · THE NIGHT';
  if (ch.id >= 16 && ch.id <= 20) return 'PART THREE · THE SEVEN TESTS';
  if (ch.id === 21) return 'PART FOUR · THE MIRROR WORLD';
  if (ch.id === 22 || ch.id === 23) return 'PART FIVE · THE HOLE';
  return 'EPILOGUE';
}

function updateBookmarkUI() {
  const ch = state.chapters[state.chIdx];
  if (!ch) return;
  const marked = annotations.isBookmarked(ch.id);
  $('#bookmark-ribbon').classList.toggle('is-active', marked);
  const btn = $('#btn-toggle-bookmark');
  btn.setAttribute('aria-pressed', String(marked));
  $('#annotation-count').textContent = String(annotations.getTotalCount());
}

function renderToc() {
  const list = $('#toc-list');
  list.replaceChildren();
  state.chapters.forEach((ch, idx) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `toc-item-btn${idx === state.chIdx ? ' is-current' : ''}`;
    const num = document.createElement('span');
    num.className = 'toc-num';
    num.textContent = ch.pageLabel;
    const title = document.createElement('span');
    title.className = 'toc-title';
    title.textContent = ch.title.replace(/\n/g, ' — ');
    const wc = document.createElement('span');
    wc.className = 'toc-words';
    const hasAudio = audio?.hasNeuralFor(ch.id) ? '🎙 ' : '';
    wc.textContent = `${hasAudio}${ch.wordCount.toLocaleString()}w`;
    btn.append(num, title, wc);
    btn.addEventListener('click', () => {
      goToChapter(idx, 0, { playTurn: true });
      $('#dlg-toc').close();
    });
    li.appendChild(btn);
    list.appendChild(li);
  });
}

function renderStoryboardMeta(scene) {
  $('#sb-location-tag').textContent = scene.loc;
  $('#sb-time-tag').textContent = scene.time;
  const gEl = $('#sb-geok2-tag');
  gEl.textContent = scene.geok2;
  gEl.className = 'geok2-tag';
  if (scene.geok2.includes('7.') || scene.geok2.includes('5.') || scene.geok2.includes('6.')) gEl.classList.add('is-danger');
  else if (scene.geok2.includes('2.') || scene.geok2.includes('3.') || scene.geok2.includes('4.')) gEl.classList.add('is-warn');

  const castEl = $('#sb-cast-strip');
  castEl.replaceChildren();
  (scene.cast || []).slice(0, 4).forEach((cid) => {
    const chip = document.createElement('span');
    chip.className = 'cast-chip';
    const dot = document.createElement('span');
    dot.className = 'cast-dot';
    dot.style.background = getCharacterColor(cid);
    const lbl = document.createElement('span');
    lbl.textContent = CHARACTERS[cid]?.short || cid;
    chip.append(dot, lbl);
    castEl.appendChild(chip);
  });

  const strip = $('#sb-beat-strip');
  strip.replaceChildren();
  const ch = state.chapters[state.chIdx];
  scene.beats.forEach((b, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `beat-btn${i === 0 ? ' is-active' : ''}`;
    const k = document.createElement('strong');
    k.textContent = `0${i + 1}`;
    const lbl = document.createElement('span');
    lbl.textContent = b;
    btn.append(k, lbl);
    btn.addEventListener('click', () => {
      $$('#sb-beat-strip .beat-btn').forEach((x, xi) => x.classList.toggle('is-active', xi === i));
      storyboard.setBeat(i, scene.beats.length);
      const targetP = Math.min(ch.paragraphs.length - 1, Math.floor((i / scene.beats.length) * ch.paragraphs.length));
      highlightActiveParagraph(targetP, true);
    });
    strip.appendChild(btn);
  });
}

function renderBookChapter() {
  const ch = state.chapters[state.chIdx];
  if (!ch) return;

  // Update header & document title
  const singleTitle = ch.title.replace(/\n/g, ' — ');
  $('#hdr-page-label').textContent = ch.pageLabel;
  $('#hdr-chapter-title').textContent = singleTitle;
  document.title = `${singleTitle} | VESSELS`;

  $('#book-part-kicker').textContent = getPartKicker(ch);
  $('#book-chapter-title').textContent = ch.title;
  $('#book-word-count').textContent = `${ch.wordCount.toLocaleString()} words`;
  $('#book-page-num').textContent = `Page ${ch.pageLabel}`;
  $('#pager-indicator').textContent = `${ch.pageLabel} · (${state.chIdx + 1}/${state.chapters.length})`;
  $('#btn-prev-chapter').disabled = state.chIdx === 0;
  $('#btn-next-chapter').disabled = state.chIdx === state.chapters.length - 1;

  // Progress bar across full novella
  $('#mini-scrubber-fill').style.width = `${((state.chIdx + 1) / state.chapters.length) * 100}%`;

  // Render 100% verbatim paragraphs
  const container = $('#book-paragraphs');
  container.replaceChildren();
  ch.paragraphs.forEach((segs, pIdx) => {
    const raw = segs.map((s) => s.t).join('');
    const p = document.createElement('p');
    p.className = 'story-p';
    p.dataset.pIdx = String(pIdx);
    if (/^\d{1,2}:\d{2}\s*(AM|PM)/i.test(raw.trim())) p.classList.add('is-timestamp');
    if (annotations.isHighlighted(ch.id, pIdx)) p.classList.add('is-highlighted');
    const note = annotations.getNote(ch.id, pIdx);
    if (note) p.classList.add('has-note');

    const num = document.createElement('span');
    num.className = 'p-num';
    num.setAttribute('aria-hidden', 'true');
    num.textContent = String(pIdx + 1);
    p.appendChild(num);
    p.appendChild(buildAnnotatedFragment(segs));

    if (note) {
      const noteEl = document.createElement('span');
      noteEl.className = 'story-p-note-preview';
      noteEl.textContent = `Note: ${note}`;
      p.appendChild(noteEl);
    }

    p.addEventListener('click', () => openParagraphInspector(ch.id, pIdx));
    container.appendChild(p);
  });

  // Update Storyboard Canvas & HUD
  const scene = storyboard.setChapter(ch.id);
  renderStoryboardMeta(scene);
  const firstText = ch.paragraphs[state.activePIdx]?.map((s) => s.t).join('') || '';
  storyboard.onParagraph(firstText, state.activePIdx, ch.paragraphs.length, 'dread');

  // Update engine badge
  const hasNeural = audio.hasNeuralFor(ch.id);
  $('#nar-engine-badge').textContent = (audio.enginePref !== 'webspeech' && hasNeural) ? 'NEURAL · EN-IN' : 'LIVE FEMALE TTS';
  updateBookmarkUI();

  if (state.mode === 'comic') renderComicGrid();
}

function renderComicGrid() {
  const ch = state.chapters[state.chIdx];
  if (!ch) return;
  const sc = CHAPTER_SCENES[ch.id] || CHAPTER_SCENES[4];
  $('#comic-part-kicker').textContent = getPartKicker(ch);
  $('#comic-chapter-title').textContent = ch.title.replace(/\n/g, ' — ');
  $('#btn-comic-prev').disabled = state.chIdx === 0;
  $('#btn-comic-next').disabled = state.chIdx === state.chapters.length - 1;

  const grid = $('#comic-page-grid');
  grid.replaceChildren();

  // Chunk chapter verbatim paragraphs into dynamic comic/manga panels (all paragraphs kept verbatim!)
  const chunkSize = ch.paragraphs.length <= 8 ? 1 : ch.paragraphs.length <= 24 ? 2 : 3;
  const altPlates = [
    sc.plate,
    ch.id >= 12 ? 'mirrorPos' : 'well',
    ch.id >= 13 ? 'storm' : 'kitchen',
    ch.id >= 16 ? 'wrathEnvy' : 'nickSleep',
    ch.id >= 18 ? 'slothGreed' : 'kitchen',
    ch.id >= 21 ? 'devil' : 'ending',
  ];

  let panelNo = 0;
  for (let i = 0; i < ch.paragraphs.length; i += chunkSize) {
    const startP = i;
    const slice = ch.paragraphs.slice(i, i + chunkSize);
    panelNo++;
    const card = document.createElement('article');
    const isWide = panelNo === 1 || (panelNo % 5 === 0 && slice.length >= 2);
    card.className = `comic-card${isWide ? ' is-wide' : ''}${startP <= state.activePIdx && state.activePIdx < i + chunkSize ? ' is-active' : ''}`;
    card.dataset.startP = String(startP);

    const art = document.createElement('div');
    art.className = 'comic-card-art';
    const img = document.createElement('img');
    // Alternate plates subtly across chapter to feel like a multi-angle comic issue
    const plateKey = panelNo === 1 ? sc.plate : altPlates[panelNo % altPlates.length];
    const plateUrl = panelNo === 1 ? getPlateUrl(ch.id) : `assets/panels/panel_${{
      prologue: 'prologue_hole', nickSleep: 'nick_sleep', well: 'varadan_well',
      mirrorPos: 'mirror_possession', storm: 'storm_house', kitchen: 'kitchen_geok2',
      wrathEnvy: 'sins_wrath_envy', slothGreed: 'sins_sloth_greed',
      devil: 'mirror_world_devil', ending: 'ending_hole',
    }[plateKey] || 'prologue_hole'}.webp`;
    img.src = plateUrl;
    img.alt = `${ch.title.replace(/\n/g, ' ')} storyboard panel ${panelNo}`;
    img.loading = panelNo <= 2 ? 'eager' : 'lazy';
    // Vary crop position for panel cinematography!
    const pos = ['center center', 'left center', 'right center', 'center top', 'center bottom'][panelNo % 5];
    img.style.objectPosition = pos;
    img.style.transform = panelNo % 2 === 0 ? 'scale(1.06)' : 'none';
    img.addEventListener('error', () => { img.style.opacity = '0'; });
    art.appendChild(img);

    const stamp = document.createElement('span');
    stamp.className = 'comic-card-stamp';
    stamp.textContent = `PANEL ${String(panelNo).padStart(2, '0')} · ${sc.time}`;
    art.appendChild(stamp);

    const joined = slice.map((segs) => segs.map((s) => s.t).join('')).join(' ');
    if (/7\.2|maxing/i.test(joined)) {
      const sfx = document.createElement('span');
      sfx.className = 'comic-card-sfx';
      sfx.textContent = '7.2+ mG!!';
      art.appendChild(sfx);
    } else if (/shattered|crack/i.test(joined)) {
      const sfx = document.createElement('span');
      sfx.className = 'comic-card-sfx';
      sfx.textContent = 'CRACK!!';
      art.appendChild(sfx);
    } else if (/scream/i.test(joined)) {
      const sfx = document.createElement('span');
      sfx.className = 'comic-card-sfx';
      sfx.textContent = 'KRRRRR—!';
      art.appendChild(sfx);
    }

    art.addEventListener('click', () => {
      state.activePIdx = startP;
      audio.playChapter(ch.id, ch.paragraphs, startP);
    });

    const body = document.createElement('div');
    body.className = 'comic-card-body';
    slice.forEach((segs) => {
      const p = document.createElement('p');
      p.appendChild(buildAnnotatedFragment(segs));
      body.appendChild(p);
    });

    const acts = document.createElement('div');
    acts.className = 'comic-card-actions';
    const bRead = document.createElement('button');
    bRead.type = 'button';
    bRead.className = 'mini-btn btn-accent-mini';
    bRead.textContent = '🎙 Voice This Panel';
    bRead.addEventListener('click', () => {
      state.activePIdx = startP;
      audio.playChapter(ch.id, ch.paragraphs, startP);
    });
    const bInsp = document.createElement('button');
    bInsp.type = 'button';
    bInsp.className = 'mini-btn';
    bInsp.textContent = 'Highlight / Note';
    bInsp.addEventListener('click', () => openParagraphInspector(ch.id, startP));
    acts.append(bRead, bInsp);

    card.append(art, body, acts);
    grid.appendChild(card);
  }
}

function highlightActiveParagraph(pIdx, shouldScroll = false) {
  state.activePIdx = pIdx;
  const ch = state.chapters[state.chIdx];
  if (!ch) return;
  annotations.setLastPosition(ch.id, pIdx);

  $$('.story-p.is-speaking').forEach((el) => el.classList.remove('is-speaking'));
  const el = $(`.story-p[data-p-idx="${pIdx}"]`);
  if (el) {
    el.classList.add('is-speaking');
    if (shouldScroll && state.autoScroll && state.mode === 'storybook') {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  const raw = ch.paragraphs[pIdx]?.map((s) => s.t).join('') || '';
  $('#nar-current-label').textContent = raw.replace(/\n+/g, ' ').trim().slice(0, 96) || ch.title;

  const sc = CHAPTER_SCENES[ch.id] || CHAPTER_SCENES[4];
  const beatIdx = Math.min(sc.beats.length - 1, Math.floor((pIdx / Math.max(1, ch.paragraphs.length)) * sc.beats.length));
  $$('#sb-beat-strip .beat-btn').forEach((x, xi) => x.classList.toggle('is-active', xi === beatIdx));

  storyboard.onParagraph(raw, pIdx, ch.paragraphs.length, state.activeFx || 'dread');

  // Reactive scene foley triggers during playback!
  if (audio?.playing) {
    if (/maxing out|7\.2/i.test(raw)) audio.playHorrorSfx('geok2');
    else if (/shattered/i.test(raw)) audio.playHorrorSfx('mirror');
    else if (/tamarind tree.*fell|the sound was enormous/i.test(raw)) audio.playHorrorSfx('thunder');
    else if (/heart hammering|barely\./i.test(raw)) audio.playHorrorSfx('heartbeat');
  }
}

function goToChapter(idx, pIdx = 0, opts = {}) {
  const clamped = Math.max(0, Math.min(state.chapters.length - 1, idx));
  const wasPlaying = Boolean(audio?.playing);
  state.chIdx = clamped;
  state.activePIdx = pIdx;
  if (opts.playTurn) audio?.playPageTurn();
  renderBookChapter();
  annotations.setLastPosition(state.chapters[clamped].id, pIdx);
  if (pIdx > 0) {
    setTimeout(() => highlightActiveParagraph(pIdx, true), 120);
  } else if (state.mode === 'storybook') {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  if (opts.autoPlay || wasPlaying) {
    const ch = state.chapters[clamped];
    audio.playChapter(ch.id, ch.paragraphs, pIdx);
  } else if (audio) {
    audio.currentChId = state.chapters[clamped].id;
    audio.activePIdx = pIdx;
    $('#nar-scrubber').value = '0';
    const dur = audio.manifest?.chapters?.[String(state.chapters[clamped].id)]?.duration || 0;
    $('#nar-timecode').textContent = `0:00 / ${fmtTime(dur)}`;
  }
}

function switchMode(newMode) {
  state.mode = newMode;
  $$('.mode-btn').forEach((b) => {
    const active = b.dataset.mode === newMode;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  $('#view-storybook').hidden = newMode !== 'storybook';
  $('#view-comic').hidden = newMode !== 'comic';
  $('#view-world').hidden = newMode !== 'world';
  window.scrollTo({ top: 0, behavior: 'instant' });

  if (newMode === 'comic') {
    renderComicGrid();
  }
  if (newMode === 'world') {
    world.start();
    const sc = CHAPTER_SCENES[state.chapters[state.chIdx]?.id] || CHAPTER_SCENES[4];
    if (optsShouldSyncMap) {
      optsShouldSyncMap = false;
      world.setPhase(sc.phase);
      $('#select-world-phase').value = sc.phase;
      world.loadMap(sc.map);
    }
    $('#world-canvas').focus({ preventScroll: true });
  } else {
    world.stop();
  }
  announce(`Switched to ${newMode} mode`);
}
let optsShouldSyncMap = false;

function openParagraphInspector(chId, pIdx) {
  const ch = state.chapters.find((c) => c.id === chId);
  if (!ch || !ch.paragraphs[pIdx]) return;
  state.inspectedPara = { chId, pIdx };
  const txt = ch.paragraphs[pIdx].map((s) => s.t).join('').replace(/\n+/g, ' ').trim();
  $('#para-action-quote').textContent = txt.length > 360 ? `${txt.slice(0, 357)}…` : txt;
  $('#para-note-input').value = annotations.getNote(chId, pIdx);
  const hl = annotations.isHighlighted(chId, pIdx);
  $('#btn-para-highlight').textContent = hl ? 'Remove Blood Highlight' : '🩸 Toggle Blood Highlight';
  $('#dlg-para-action').showModal();
}

function renderAnnotationsDrawer() {
  const list = $('#annotations-list');
  list.replaceChildren();
  const items = annotations.listAll(state.chapters);
  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'dlg-sub';
    empty.textContent = 'No blood highlights, notes, or bookmarks yet. Click any paragraph in the book or toggle the ribbon at the top right.';
    list.appendChild(empty);
    return;
  }
  items.forEach((it) => {
    const card = document.createElement('div');
    card.className = 'ann-card';
    const head = document.createElement('div');
    head.className = 'ann-card-head';
    const left = document.createElement('span');
    left.textContent = `${it.kind.toUpperCase()} · Page ${it.pageLabel}`;
    const right = document.createElement('span');
    right.textContent = it.chapterTitle.slice(0, 26);
    head.append(left, right);

    const ex = document.createElement('p');
    ex.className = 'ann-excerpt';
    ex.textContent = it.excerpt;
    card.append(head, ex);

    if (it.note) {
      const n = document.createElement('p');
      n.className = 'ann-note';
      n.textContent = `Note: ${it.note}`;
      card.appendChild(n);
    }

    const acts = document.createElement('div');
    acts.className = 'ann-actions';
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.className = 'mini-btn btn-accent-mini';
    jump.textContent = 'Precision Jump →';
    jump.addEventListener('click', () => {
      const idx = state.chapters.findIndex((c) => c.id === it.chId);
      if (idx >= 0) {
        switchMode('storybook');
        goToChapter(idx, it.pIdx, { playTurn: true });
      }
      $('#dlg-annotations').close();
    });
    acts.appendChild(jump);
    card.appendChild(acts);
    list.appendChild(card);
  });
}

function renderWorldSidebar({ map, phase, phaseMeta }) {
  $('#rpg-map-title').textContent = map.title;
  $('#rpg-map-desc').textContent = map.desc;
  $('#rpg-phase-label').textContent = phaseMeta.label;
  const pspMap = $('#psp-map-badge');
  const pspGeo = $('#psp-geok2-badge');
  if (pspMap) pspMap.textContent = `${map.title.split(' ')[0]} · ${phaseMeta.label.split('·')[0].trim()}`;
  if (pspGeo) pspGeo.textContent = phaseMeta.geok2;
  const gEl = $('#rpg-geok2');
  gEl.textContent = phaseMeta.geok2;
  gEl.className = 'geok2-tag';
  if (phaseMeta.level === 'danger') gEl.classList.add('is-danger');
  else if (phaseMeta.level === 'warn') gEl.classList.add('is-warn');

  $$('.map-tab').forEach((t) => {
    const active = t.dataset.map === map.id;
    t.classList.toggle('is-active', active);
    t.setAttribute('aria-selected', String(active));
  });

  const hl = $('#rpg-hotspot-list');
  hl.replaceChildren();
  map.hotspots.forEach((h) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hotspot-item-btn';
    const s1 = document.createElement('span');
    s1.textContent = h.label;
    const s2 = document.createElement('span');
    s2.textContent = h.time;
    b.append(s1, s2);
    b.addEventListener('click', () => world.walkToHotspot(h.id));
    li.appendChild(b);
    hl.appendChild(li);
  });

  const el = $('#rpg-exit-list');
  el.replaceChildren();
  map.exits.forEach((ex) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hotspot-item-btn';
    const s1 = document.createElement('span');
    s1.textContent = ex.label;
    const s2 = document.createElement('span');
    s2.textContent = 'GO';
    b.append(s1, s2);
    b.addEventListener('click', () => world.loadMap(ex.to, ex.spawnX, ex.spawnY));
    li.appendChild(b);
    el.appendChild(li);
  });
}

function enterApp(mode = 'storybook', chIdx = 4, pIdx = 0) {
  $('#cover-screen').hidden = true;
  $('#app-shell').hidden = false;
  audio.ensureAmbientScore();
  storyboard.start();
  goToChapter(chIdx, pIdx, { playTurn: false });
  optsShouldSyncMap = mode === 'world';
  switchMode(mode);
}

function installDialogLightDismissFallback() {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of $$('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    }
  }
}

async function init() {
  loadPrefs();
  installDialogLightDismissFallback();
  startCoverFx();

  // Load 100% verbatim story JSON
  const res = await fetch('data/story.json');
  state.story = await res.json();
  state.chapters = state.story.chapters;

  // Show resume button if saved progress exists
  const saved = annotations.getLastPosition();
  if (saved) {
    const idx = state.chapters.findIndex((c) => c.id === saved.chId);
    if (idx >= 0) {
      const btn = $('#btn-resume-reading');
      btn.hidden = false;
      btn.textContent = `Resume Page ${state.chapters[idx].pageLabel}`;
      btn.addEventListener('click', () => enterApp('storybook', idx, saved.pIdx || 0));
    }
  }

  storyboard = new StoryboardEngine($('#storyboard-canvas'), $('#sb-sfx-burst'), $('#sb-caption-box'));

  audio = new VesselsAudioEngine({
    onManifest: (m) => {
      const ch = state.chapters[state.chIdx];
      if (ch && m?.chapters?.[String(ch.id)]) {
        $('#nar-engine-badge').textContent = 'NEURAL · EN-IN';
      }
      renderToc();
    },
    onVoices: (voices, selName) => {
      const sel = $('#webspeech-voice-select');
      sel.replaceChildren();
      if (voices.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Browser default voice';
        sel.appendChild(opt);
      } else {
        voices.forEach((v) => {
          const opt = document.createElement('option');
          opt.value = v.name;
          opt.textContent = `${v.name} (${v.lang})`;
          if (v.name === selName) opt.selected = true;
          sel.appendChild(opt);
        });
      }
    },
    onState: (isPlaying, mode) => {
      $('#btn-nar-play').textContent = isPlaying ? '❚❚' : '▶';
      $('#btn-nar-play').setAttribute('aria-label', isPlaying ? 'Pause narration' : 'Play female voice narration');
      $('#nar-engine-badge').textContent = mode === 'neural' ? 'NEURAL · EN-IN' : 'LIVE FEMALE TTS';
      $('#btn-play-chapter-inline').textContent = isPlaying ? '❚❚ Pause Narration' : '▶ Narrate Chapter';
    },
    onParagraphChange: (pIdx, moodLabel, fx, speaker) => {
      $('#nar-mood-badge').textContent = moodLabel;
      state.activeFx = fx || 'narrator';
      updateSpeakerBadge(speaker || 'narrator', moodLabel);
      highlightActiveParagraph(pIdx, true);
    },
    onSpeakerChange: (speaker, label, fx) => {
      $('#nar-mood-badge').textContent = label;
      state.activeFx = fx || 'narrator';
      updateSpeakerBadge(speaker || 'narrator', label);
    },
    onProgress: (cur, total) => {
      if (total > 0) {
        $('#nar-scrubber').value = String(Math.round((cur / total) * 1000));
        if (audio.modeActive === 'neural') {
          $('#nar-timecode').textContent = `${fmtTime(cur)} / ${fmtTime(total)}`;
        } else {
          $('#nar-timecode').textContent = `¶ ${Math.floor(cur) + 1} / ${Math.floor(total) + 1}`;
        }
      }
    },
    onChapterEnd: () => {
      if (state.autoAdvance && state.chIdx < state.chapters.length - 1) {
        goToChapter(state.chIdx + 1, 0, { playTurn: true, autoPlay: true });
      }
    },
  });

  world = new WorldEngine($('#world-canvas'), {
    onMapChange: renderWorldSidebar,
    onAutoPhase: (ph) => { $('#select-world-phase').value = ph; },
    onUnlockAudio: () => audio.unlockWorldAudio(),
    onAmbience: (st) => audio.updateWorldAmbience(st),
    onFootstep: (surf) => audio.playFootstep(surf),
    onLightning: () => audio.playHorrorSfx('thunder', 0.65),
    onDrip: () => audio.playDrip(),
    onHotspot: (h) => {
      state.activeHotspot = h;
      const dlg = $('#rpg-dialogue');
      dlg.hidden = false;
      $('.world-viewport')?.classList.add('has-dialogue');
      $('#rpg-speaker').textContent = CHARACTERS[h.speaker]?.name || h.label;
      $('#rpg-dialogue-time').textContent = h.time;
      $('#rpg-dialogue-text').textContent = h.text;
      drawPortrait($('#rpg-portrait-canvas'), h.speaker || 'nick', h.expr || 'normal');
      audio.playHorrorSfx(h.id === 'well' || h.id === 'geok2' ? 'geok2' : h.id === 'mirror' ? 'mirror' : 'heartbeat');
    },
  });

  updateSpeakerBadge('narrator', 'NARRATOR');

  applyVisualPrefs();
  renderToc();

  // Wire Cover buttons
  $('#btn-enter-prologue').addEventListener('click', () => enterApp('storybook', 4, 0));
  $('#btn-enter-world').addEventListener('click', () => enterApp('world', 13, 0));
  $('#btn-back-cover').addEventListener('click', () => {
    audio.pause();
    world.stop();
    $('#app-shell').hidden = true;
    $('#cover-screen').hidden = false;
    startCoverFx();
  });

  // Top bar & mode switching
  $$('.mode-btn').forEach((btn) => btn.addEventListener('click', () => switchMode(btn.dataset.mode)));
  $('#btn-open-toc').addEventListener('click', () => { renderToc(); $('#dlg-toc').showModal(); });
  $('#btn-open-voice').addEventListener('click', () => $('#dlg-voice').showModal());
  $('#btn-open-settings').addEventListener('click', () => $('#dlg-settings').showModal());
  $('#btn-open-annotations').addEventListener('click', () => { renderAnnotationsDrawer(); $('#dlg-annotations').showModal(); });

  $('#btn-toggle-bookmark').addEventListener('click', () => {
    const ch = state.chapters[state.chIdx];
    const marked = annotations.toggleBookmark(ch.id);
    updateBookmarkUI();
    audio.playPageTurn();
    announce(marked ? 'Chapter bookmarked' : 'Bookmark removed');
  });

  $('#btn-jump-to-world-scene').addEventListener('click', () => {
    optsShouldSyncMap = true;
    switchMode('world');
  });

  // Chapter pagers
  $('#btn-prev-chapter').addEventListener('click', () => goToChapter(state.chIdx - 1, 0, { playTurn: true }));
  $('#btn-next-chapter').addEventListener('click', () => goToChapter(state.chIdx + 1, 0, { playTurn: true }));
  $('#btn-comic-prev').addEventListener('click', () => goToChapter(state.chIdx - 1, 0, { playTurn: true }));
  $('#btn-comic-next').addEventListener('click', () => goToChapter(state.chIdx + 1, 0, { playTurn: true }));
  $('#btn-comic-play').addEventListener('click', () => {
    const ch = state.chapters[state.chIdx];
    audio.togglePlayPause(ch.id, ch.paragraphs);
  });
  $('#btn-play-chapter-inline').addEventListener('click', () => {
    const ch = state.chapters[state.chIdx];
    audio.togglePlayPause(ch.id, ch.paragraphs);
  });

  // Persistent Narration Bar
  $('#btn-nar-play').addEventListener('click', () => {
    const ch = state.chapters[state.chIdx];
    audio.togglePlayPause(ch.id, ch.paragraphs);
  });
  $('#btn-nar-prev').addEventListener('click', () => {
    const ch = state.chapters[state.chIdx];
    const np = Math.max(0, state.activePIdx - 1);
    audio.playChapter(ch.id, ch.paragraphs, np);
  });
  $('#btn-nar-next').addEventListener('click', () => {
    const ch = state.chapters[state.chIdx];
    const np = Math.min(ch.paragraphs.length - 1, state.activePIdx + 1);
    audio.playChapter(ch.id, ch.paragraphs, np);
  });
  $('#nar-scrubber').addEventListener('input', (e) => audio.seekRatio(Number(e.target.value) / 1000));
  $('#btn-toggle-music').addEventListener('click', (e) => {
    const on = !audio.musicEnabled;
    audio.setMusicEnabled(on);
    e.currentTarget.setAttribute('aria-pressed', String(on));
    e.currentTarget.classList.toggle('is-active', on);
  });
  $('#btn-toggle-sfx').addEventListener('click', (e) => {
    audio.sfxEnabled = !audio.sfxEnabled;
    e.currentTarget.setAttribute('aria-pressed', String(audio.sfxEnabled));
    e.currentTarget.classList.toggle('is-active', audio.sfxEnabled);
  });
  $('#btn-toggle-auto').addEventListener('click', (e) => {
    state.autoAdvance = !state.autoAdvance;
    e.currentTarget.setAttribute('aria-pressed', String(state.autoAdvance));
    e.currentTarget.classList.toggle('is-active', state.autoAdvance);
    savePrefs();
  });

  // Voice Studio dialog controls
  $('#voice-engine-select').addEventListener('change', (e) => audio.setEnginePref(e.target.value));
  $('#webspeech-voice-select').addEventListener('change', (e) => { audio.selectedVoiceName = e.target.value; });
  $('#voice-preset-select').addEventListener('change', (e) => audio.setPreset(e.target.value));
  $('#slider-voice-rate').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('#val-voice-rate').textContent = `${v.toFixed(2)}×`;
    audio.setRate(v);
  });
  $('#slider-voice-vol').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('#val-voice-vol').textContent = `${Math.round(v * 100)}%`;
    audio.setVoiceVolume(v);
  });
  $('#slider-music-vol').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('#val-music-vol').textContent = `${Math.round(v * 100)}%`;
    audio.setMusicVolume(v);
  });
  $('#slider-sfx-vol').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('#val-sfx-vol').textContent = `${Math.round(v * 100)}%`;
    audio.sfxVol = v;
  });
  $('#chk-ducking').addEventListener('change', (e) => { audio.ducking = e.target.checked; audio._updateMusicDucking(); });
  $('#chk-entity-fx').addEventListener('change', (e) => { audio.entityFx = e.target.checked; });
  $$('[data-sfx-test]').forEach((b) => b.addEventListener('click', () => audio.playHorrorSfx(b.dataset.sfxTest)));

  // Settings dialog controls
  $('#pref-theme').addEventListener('change', (e) => { state.prefs.theme = e.target.value; applyVisualPrefs(); savePrefs(); });
  $('#pref-font').addEventListener('change', (e) => { state.prefs.font = e.target.value; applyVisualPrefs(); savePrefs(); });
  $('#pref-fontsize').addEventListener('input', (e) => { state.prefs.fontSize = Number(e.target.value); applyVisualPrefs(); savePrefs(); });
  $('#pref-linespace').addEventListener('input', (e) => { state.prefs.lineSpace = Number(e.target.value); applyVisualPrefs(); savePrefs(); });
  $('#pref-align').addEventListener('change', (e) => { state.prefs.align = e.target.value; applyVisualPrefs(); savePrefs(); });
  $('#pref-scanlines').addEventListener('change', (e) => { state.scanlines = e.target.checked; applyVisualPrefs(); savePrefs(); });
  $('#pref-auto-scroll').addEventListener('change', (e) => { state.autoScroll = e.target.checked; savePrefs(); });

  // Paragraph Inspector Dialog actions
  $('#btn-para-speak').addEventListener('click', () => {
    const ip = state.inspectedPara;
    if (!ip) return;
    const ch = state.chapters.find((c) => c.id === ip.chId);
    if (ch) audio.playChapter(ch.id, ch.paragraphs, ip.pIdx);
    $('#dlg-para-action').close();
  });
  $('#btn-para-highlight').addEventListener('click', () => {
    const ip = state.inspectedPara;
    if (!ip) return;
    const hl = annotations.toggleHighlight(ip.chId, ip.pIdx);
    $('#btn-para-highlight').textContent = hl ? 'Remove Blood Highlight' : '🩸 Toggle Blood Highlight';
    renderBookChapter();
  });
  $('#btn-para-save-note').addEventListener('click', () => {
    const ip = state.inspectedPara;
    if (!ip) return;
    annotations.setNote(ip.chId, ip.pIdx, $('#para-note-input').value);
    renderBookChapter();
    $('#dlg-para-action').close();
  });
  $('#btn-para-delete-note').addEventListener('click', () => {
    const ip = state.inspectedPara;
    if (!ip) return;
    annotations.setNote(ip.chId, ip.pIdx, '');
    renderBookChapter();
    $('#dlg-para-action').close();
  });

  // Open World controls
  $$('.map-tab').forEach((t) => t.addEventListener('click', () => world.loadMap(t.dataset.map)));
  $('#select-player-char').addEventListener('change', (e) => world.setPlayerChar(e.target.value));
  $('#select-world-phase').addEventListener('change', (e) => world.setPhase(e.target.value));
  const closeRpgDialogue = () => {
    $('#rpg-dialogue').hidden = true;
    $('.world-viewport')?.classList.remove('has-dialogue');
  };
  $('#btn-rpg-close-dialogue').addEventListener('click', closeRpgDialogue);
  $('#btn-rpg-speak').addEventListener('click', () => {
    if (state.activeHotspot) audio.speakSnippet(state.activeHotspot.text, state.activeHotspot.speaker);
  });
  $('#btn-rpg-open-chapter').addEventListener('click', () => {
    if (!state.activeHotspot) return;
    const idx = state.chapters.findIndex((c) => c.id === state.activeHotspot.chId);
    closeRpgDialogue();
    if (idx >= 0) {
      switchMode('storybook');
      goToChapter(idx, 0, { playTurn: true, autoPlay: true });
    }
  });

  // Explicit close-button guarantee for all native <dialog> modals
  $$('.dlg-head button').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      b.closest('dialog')?.close();
    });
  });

  // Touch / Mouse Handheld D-Pad (shared by Game Boy portrait & PPSSPP landscape)
  $$('[data-dir]').forEach((b) => {
    const dir = b.dataset.dir;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); world.setDirInput(dir, true); });
    const stop = () => world.setDirInput(dir, false);
    b.addEventListener('pointerup', stop);
    b.addEventListener('pointerleave', stop);
    b.addEventListener('pointercancel', stop);
  });
  $$('[data-handheld]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      audio.unlockWorldAudio();
      const act = b.dataset.handheld;
      if (act === 'act') world.interactNearest();
      else if (act === 'back') {
        if (!$('#rpg-dialogue').hidden) closeRpgDialogue();
        else switchMode('storybook');
      } else if (act === 'map') world.cycleMap(1);
      else if (act === 'hour') world.cyclePhase(1);
    });
  });
  $('#btn-ppsspp-book')?.addEventListener('click', () => switchMode('storybook'));

  // Mobile collapsible storyboard art toggle
  $('#btn-toggle-sb-art')?.addEventListener('click', (e) => {
    const pane = $('.storyboard-pane');
    if (!pane) return;
    const collapsed = pane.classList.toggle('is-collapsed');
    e.currentTarget.setAttribute('aria-expanded', String(!collapsed));
    e.currentTarget.textContent = collapsed ? 'Show Art' : 'Hide Art';
  });

  // Global keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Escape' && !$('#rpg-dialogue').hidden) {
      closeRpgDialogue();
    } else if (e.key === '1' && $('#cover-screen').hidden) {
      switchMode('storybook');
    } else if (e.key === '2' && $('#cover-screen').hidden) {
      switchMode('comic');
    } else if (e.key === '3' && $('#cover-screen').hidden) {
      switchMode('world');
    }
  });
}

function updateSpeakerBadge(speaker, label) {
  const c = $('#nar-speaker-portrait');
  if (!c) return;
  const isCast = Boolean(CHARACTERS[speaker]);
  const portraitId = isCast ? speaker : 'shiny';
  const expr = speaker === 'demon' || speaker === 'devil' ? speaker : (state.chapters[state.chIdx]?.id >= 12 && state.chapters[state.chIdx]?.id <= 20 && speaker === 'shiny') ? 'possessed' : 'normal';
  drawPortrait(c, portraitId, expr);
  const badge = $('#nar-mood-badge');
  if (badge && label) badge.textContent = label;
}

init().catch((err) => {
  console.error('VESSELS boot error:', err);
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !location.hostname.startsWith('127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

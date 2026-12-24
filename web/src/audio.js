// VESSELS — Multi-Voice Full-Cast Audio Engine & Spatial Open-World Soundscape
//   • Pre-synthesized Multi-Cast Neural MP3s (Narrator: en-IN-NeerjaExpressiveNeural +
//     8 distinct character voices: Nick, Shiny, Jane, Max, Kevin, Ethan, Cath, Devil/Demon)
//     with exact sub-paragraph speaker spans driving live UI badges & character portraits!
//   • Live Web Audio API haunted FX (cathedral reverb + low-pass for Devil/Demon/Vessel/Whisper)
//   • Living Open-World Spatial Ambience: interior/exterior cyclone rain & wind gusts,
//     Mirror World hollow sub-bass hum, distant Hole weeping wind, proximity Geo-K2 clicks,
//     proximity heartbeat near Possessed Shiny/Demon, dripping leaks, lightning thunder,
//     and surface-specific footsteps (wood, tile, stone, grass/mud, floodwater, mirror)!
//   • Original bg_music.ogg atmospheric drone (auto-ducked) + page_turn.mp3.

const MOOD_LABELS = {
  narrator: 'NARRATOR',
  timestamp: 'DOSSIER TIMESTAMP',
  thought: 'WHISPERED THOUGHT',
  rhyme: 'FOLK WARNING',
  reveal: 'DEAD STILL',
  ending: 'FINAL ECHO',
  dread: 'COLD DREAD',
  dialogue: 'DIALOGUE',
  shiny: 'SHINY MAGDELENE',
  jane: 'JANE HARRINGTON',
  nick: 'NICK MERCER',
  ethan: 'ETHAN GOODMAN',
  kevin: 'KEVIN SHELBY',
  cath: 'CATH VALENTINE',
  max: 'MAX HARRINGTON',
  vessel: 'HOLLOW VESSEL',
  demon: 'THE DEMON',
  devil: 'THE DEVIL',
  child: 'EVP · CHILD VOICE',
};

const PRESETS = {
  cinematic: { rateMul: 1.0,  pitchShift: 0.0,   pauseMul: 1.0  },
  whisper:   { rateMul: 0.88, pitchShift: -0.08, pauseMul: 1.25 },
  dossier:   { rateMul: 0.96, pitchShift: -0.03, pauseMul: 0.85 },
  natural:   { rateMul: 1.04, pitchShift: 0.02,  pauseMul: 0.72 },
};

function makeImpulseBuffer(ctx, duration = 2.2, decay = 2.6) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

function makeNoiseBuffer(ctx, seconds = 3) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink/brown blend for natural rain & wind texture
    last = (last + 0.06 * white) / 1.06;
    d[i] = last * 2.2 + white * 0.18;
  }
  return buf;
}

export class VesselsAudioEngine {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.manifest = null;
    this.manifestLoaded = false;

    this.enginePref = 'auto'; // 'auto' | 'webspeech'
    this.preset = 'cinematic';
    this.userRate = 1.0;
    this.voiceVol = 0.95;
    this.musicVol = 0.35;
    this.sfxVol = 0.65;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.ducking = true;
    this.entityFx = true;

    this.playing = false;
    this.modeActive = 'neural';
    this.currentChId = null;
    this.currentParagraphs = [];
    this.currentCues = [];
    this.activePIdx = 0;
    this.activeSpeaker = 'narrator';
    this.selectedVoiceName = '';
    this.voices = [];

    // Audio elements
    this.narAudio = new Audio();
    this.narAudio.preload = 'auto';
    this.narAudio.crossOrigin = 'anonymous';

    this.bgMusic = new Audio('assets/audio/bg_music.ogg');
    this.bgMusic.loop = true;
    this.bgMusic.preload = 'none';
    this.bgMusic.volume = 0;

    this.pageTurn = new Audio('assets/audio/page_turn.mp3');
    this.pageTurn.volume = 0.32;

    // Web Audio Graph + World Ambience nodes
    this.ctx = null;
    this.narSource = null;
    this.narGain = null;
    this.fxFilter = null;
    this.dryGain = null;
    this.wetGain = null;
    this.convolver = null;

    this.ambStarted = false;
    this.rainGain = null;
    this.rainFilter = null;
    this.windGain = null;
    this.windFilter = null;
    this.mirrorGain = null;
    this.holeGain = null;
    this.ambState = { active: false, mapId: 'harrington', phase: 'storm', rain: 0, geoProx: 0, dangerProx: 0, holeProx: 0, mirrorMode: false };
    this.nextGeoClick = 0;
    this.nextHeartbeat = 0;
    this.ambTimer = null;

    this.wsPauseTimer = null;
    this.wsToken = 0;

    this._wireAudioEvents();
    this._initVoices();
    this.loadManifest();
  }

  async loadManifest() {
    try {
      const res = await fetch('assets/audio/narration/manifest.json', { cache: 'no-store' });
      if (res.ok) {
        this.manifest = await res.json();
        this.manifestLoaded = true;
        this.cb.onManifest?.(this.manifest);
      }
    } catch {
      this.manifestLoaded = false;
    }
  }

  _ensureWebAudio() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();

    // Narration processing chain
    this.narSource = this.ctx.createMediaElementSource(this.narAudio);
    this.fxFilter = this.ctx.createBiquadFilter();
    this.fxFilter.type = 'lowpass';
    this.fxFilter.frequency.value = 16000;

    this.narGain = this.ctx.createGain();
    this.narGain.gain.value = this.voiceVol;

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 1.0;

    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = makeImpulseBuffer(this.ctx, 2.2, 2.6);

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = 0.0;

    this.narSource.connect(this.fxFilter);
    this.fxFilter.connect(this.dryGain);
    this.fxFilter.connect(this.convolver);
    this.convolver.connect(this.wetGain);
    this.dryGain.connect(this.narGain);
    this.wetGain.connect(this.narGain);
    this.narGain.connect(this.ctx.destination);
  }

  _ensureAmbienceNodes() {
    if (this.ambStarted) return;
    this._ensureWebAudio();
    const ctx = this.ctx;
    if (!ctx) return;
    this.ambStarted = true;

    const noiseBuf = makeNoiseBuffer(ctx, 4);

    // 1. Continuous Rain Bed (band/lowpass switches outdoors vs muffled house roof)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    this.rainFilter = ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 900;
    this.rainFilter.Q.value = 0.45;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(ctx.destination);
    rainSrc.start();

    // 2. Cyclone Wind Howl (slow LFO modulating lowpass resonance)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 260;
    this.windFilter.Q.value = 3.2;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(this.windFilter.frequency);
    lfo.start();
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(ctx.destination);
    windSrc.start();

    // 3. Mirror World Sub-Bass Hollow Drone
    const mOsc1 = ctx.createOscillator();
    const mOsc2 = ctx.createOscillator();
    mOsc1.type = 'triangle';
    mOsc2.type = 'sine';
    mOsc1.frequency.value = 51.9;
    mOsc2.frequency.value = 78.2;
    this.mirrorGain = ctx.createGain();
    this.mirrorGain.gain.value = 0;
    const mFilt = ctx.createBiquadFilter();
    mFilt.type = 'lowpass';
    mFilt.frequency.value = 240;
    mOsc1.connect(mFilt); mOsc2.connect(mFilt);
    mFilt.connect(this.mirrorGain);
    this.mirrorGain.connect(ctx.destination);
    mOsc1.start(); mOsc2.start();

    // 4. Distant Hole Soft Weeping / Exhausted Breath Formant Resonance
    const hSrc = ctx.createBufferSource();
    hSrc.buffer = noiseBuf;
    hSrc.loop = true;
    const hFilt = ctx.createBiquadFilter();
    hFilt.type = 'bandpass';
    hFilt.frequency.value = 520;
    hFilt.Q.value = 6.5;
    const hLfo = ctx.createOscillator();
    hLfo.frequency.value = 0.22;
    const hLfoG = ctx.createGain();
    hLfoG.gain.value = 140;
    hLfo.connect(hLfoG); hLfoG.connect(hFilt.frequency);
    hLfo.start();
    this.holeGain = ctx.createGain();
    this.holeGain.gain.value = 0;
    hSrc.connect(hFilt); hFilt.connect(this.holeGain);
    this.holeGain.connect(ctx.destination);
    hSrc.start();

    // Proximity ticker for Geo-K2 EMF ticks & Possessed/Danger heartbeat
    this.ambTimer = setInterval(() => this._tickProximityAudio(), 140);
  }

  _tickProximityAudio() {
    if (!this.ambState.active || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Geo-K2 proximity ticks
    if (this.ambState.geoProx > 0.2 && now >= this.nextGeoClick) {
      const p = this.ambState.geoProx;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1100 + p * 1150, now);
      g.gain.setValueAtTime(0.03 * p * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.05);
      this.nextGeoClick = now + Math.max(0.14, 1.15 - p * 0.95);
    }

    // Heartbeat pulse when near Possessed Shiny, Demon, or tragic bodies
    if (this.ambState.dangerProx > 0.25 && now >= this.nextHeartbeat) {
      const p = this.ambState.dangerProx;
      this.playHorrorSfx('heartbeat', 0.25 + p * 0.55);
      this.nextHeartbeat = now + Math.max(0.68, 1.65 - p * 0.85);
    }
  }

  updateWorldAmbience(st) {
    this.ambState = { ...this.ambState, ...st };
    if (!this.ambStarted) {
      if (!st.active) return;
      // Wait for user interaction to unlock AudioContext gracefully
      if (!this.ctx) return;
      this._ensureAmbienceNodes();
    }
    if (!this.ctx || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const on = st.active && this.sfxEnabled;
    const vol = this.sfxVol;
    const outdoor = st.mapId === 'garden' || st.mapId === 'varadan';
    const rainTarget = on ? st.rain * vol * (outdoor ? 0.22 : 0.09) : 0;
    const windTarget = on ? st.rain * vol * (outdoor ? 0.14 : 0.045) : 0;
    const mirrorTarget = on && st.mirrorMode ? 0.14 * vol : 0;
    const holeTarget = on ? st.holeProx * 0.16 * vol : 0;

    this.rainFilter.frequency.setTargetAtTime(outdoor ? 1200 : 440, now, 0.35);
    this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.35);
    this.windGain.gain.setTargetAtTime(windTarget, now, 0.4);
    this.mirrorGain.gain.setTargetAtTime(mirrorTarget, now, 0.45);
    this.holeGain.gain.setTargetAtTime(holeTarget, now, 0.35);
  }

  unlockWorldAudio() {
    this._ensureAmbienceNodes();
    this.updateWorldAmbience(this.ambState);
  }

  playFootstep(surface = 'wood') {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const g = this.ctx.createGain();
    const vol = 0.22 * this.sfxVol;

    if (surface === 'water' || surface === 'mud') {
      const len = Math.floor(this.ctx.sampleRate * 0.09);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = surface === 'water' ? 1400 : 520;
      g.gain.setValueAtTime(vol * 0.7, now);
      src.connect(f); f.connect(g); g.connect(this.ctx.destination);
      src.start(now);
      return;
    }

    // Hollow wood creak / tile click / stone crunch / mirror echo
    const osc = this.ctx.createOscillator();
    osc.type = surface === 'tile' ? 'triangle' : 'sine';
    const baseF = surface === 'tile' ? 320 : surface === 'stone' ? 160 : surface === 'mirror' ? 95 : 112;
    osc.frequency.setValueAtTime(baseF + Math.random() * 18, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.065);
    g.gain.setValueAtTime(surface === 'mirror' ? vol * 0.35 : vol * 0.65, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (surface === 'mirror' ? 0.16 : 0.075));
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + 0.18);
  }

  playDrip() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1080 + Math.random() * 260, now);
    osc.frequency.exponentialRampToValueAtTime(1650, now + 0.055);
    g.gain.setValueAtTime(0.06 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + 0.09);
  }

  _applyEntityFx(fx = 'narrator') {
    if (!this.ctx || !this.fxFilter || !this.wetGain) return;
    const now = this.ctx.currentTime;
    if (!this.entityFx) {
      this.fxFilter.frequency.setTargetAtTime(16000, now, 0.12);
      this.wetGain.gain.setTargetAtTime(0.0, now, 0.12);
      return;
    }
    if (fx === 'devil') {
      this.fxFilter.frequency.setTargetAtTime(2800, now, 0.22);
      this.wetGain.gain.setTargetAtTime(0.50, now, 0.22);
    } else if (fx === 'demon' || fx === 'vessel') {
      this.fxFilter.frequency.setTargetAtTime(4200, now, 0.18);
      this.wetGain.gain.setTargetAtTime(0.30, now, 0.18);
    } else if (fx === 'whisper' || fx === 'thought') {
      this.fxFilter.frequency.setTargetAtTime(6800, now, 0.18);
      this.wetGain.gain.setTargetAtTime(0.14, now, 0.18);
    } else {
      this.fxFilter.frequency.setTargetAtTime(16000, now, 0.14);
      this.wetGain.gain.setTargetAtTime(0.03, now, 0.14);
    }
  }

  _initVoices() {
    if (!('speechSynthesis' in window)) return;
    const refresh = () => {
      const all = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
      const score = (v) => {
        const n = v.name.toLowerCase();
        let s = 0;
        if (/natural|neural|online|enhanced|premium/.test(n)) s += 50;
        if (/neerja|aria|sonia|ava|libby|emily|samantha|moira|karen|serena|female|zira|heera/.test(n)) s += 35;
        if (v.lang === 'en-IN') s += 22;
        if (v.lang === 'en-GB') s += 16;
        return s;
      };
      this.voices = all.sort((a, b) => score(b) - score(a));
      if (!this.selectedVoiceName && this.voices.length > 0) this.selectedVoiceName = this.voices[0].name;
      this.cb.onVoices?.(this.voices, this.selectedVoiceName);
    };
    refresh();
    window.speechSynthesis.onvoiceschanged = refresh;
  }

  _wireAudioEvents() {
    this.narAudio.addEventListener('timeupdate', () => {
      if (this.modeActive !== 'neural') return;
      const t = this.narAudio.currentTime;
      const dur = this.narAudio.duration || 0;

      // Match active paragraph + exact sub-paragraph speaking character!
      for (let i = 0; i < this.currentCues.length; i++) {
        const c = this.currentCues[i];
        if (t >= c.start - 0.08 && t <= c.end + 0.85) {
          let spk = c.speaker || 'narrator';
          let lbl = MOOD_LABELS[c.mood] || 'NARRATOR';
          let fx = c.fx || 'narrator';

          // Sub-paragraph voice turns (Narrator -> Character -> Narrator!)
          if (Array.isArray(c.spans)) {
            for (const sp of c.spans) {
              if (t >= sp.start - 0.06 && t <= sp.end + 0.14) {
                spk = sp.speaker || spk;
                lbl = sp.label || MOOD_LABELS[sp.mood] || lbl;
                fx = sp.fx || fx;
                break;
              }
            }
          }

          if (c.p !== this.activePIdx) {
            this.activePIdx = c.p;
            this.activeSpeaker = spk;
            this._applyEntityFx(fx);
            this.cb.onParagraphChange?.(c.p, lbl, fx, spk);
          } else if (spk !== this.activeSpeaker) {
            this.activeSpeaker = spk;
            this._applyEntityFx(fx);
            this.cb.onSpeakerChange?.(spk, lbl, fx);
          }
          break;
        }
      }
      this.cb.onProgress?.(t, dur);
    });

    this.narAudio.addEventListener('ended', () => {
      if (this.modeActive !== 'neural') return;
      this.playing = false;
      this._updateMusicDucking();
      this.cb.onState?.(false, this.modeActive);
      this.cb.onChapterEnd?.();
    });

    this.narAudio.addEventListener('error', () => {
      if (this.modeActive === 'neural' && this.playing) {
        this._startWebSpeech(this.activePIdx);
      }
    });
  }

  _updateMusicDucking() {
    if (!this.musicEnabled) {
      this.bgMusic.volume = 0;
      this.bgMusic.pause();
      return;
    }
    const target = this.playing && this.ducking ? this.musicVol * 0.28 : this.musicVol * 0.65;
    this.bgMusic.volume = Math.max(0, Math.min(1, target));
  }

  ensureAmbientScore() {
    if (!this.musicEnabled) return;
    this._updateMusicDucking();
    if (this.bgMusic.paused) this.bgMusic.play().catch(() => {});
  }

  setMusicEnabled(on) {
    this.musicEnabled = on;
    if (on) this.ensureAmbientScore();
    else this.bgMusic.pause();
  }

  setMusicVolume(v) { this.musicVol = v; this._updateMusicDucking(); }
  setVoiceVolume(v) {
    this.voiceVol = v;
    this.narAudio.volume = v;
    if (this.narGain) this.narGain.gain.value = v;
  }
  setRate(r) {
    this.userRate = r;
    const pm = PRESETS[this.preset]?.rateMul || 1.0;
    this.narAudio.playbackRate = Math.max(0.65, Math.min(1.5, r * pm));
  }
  setPreset(p) { this.preset = p; this.setRate(this.userRate); }
  setEnginePref(pref) {
    this.enginePref = pref;
    if (this.playing) {
      const ch = this.currentChId;
      const ps = this.currentParagraphs;
      const pIdx = this.activePIdx;
      this.stop();
      this.playChapter(ch, ps, pIdx);
    }
  }

  playPageTurn() {
    if (!this.sfxEnabled) return;
    this.pageTurn.volume = 0.28 * this.sfxVol;
    this.pageTurn.currentTime = 0;
    this.pageTurn.play().catch(() => {});
  }

  playHorrorSfx(type, gainMul = 1.0) {
    if (!this.sfxEnabled) return;
    this._ensureWebAudio();
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.55 * this.sfxVol * gainMul;
    master.connect(ctx.destination);

    if (type === 'page') { this.playPageTurn(); return; }
    if (type === 'geok2') {
      [0, 0.14, 0.26, 0.36].forEach((off, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1400 + idx * 320, now + off);
        g.gain.setValueAtTime(0.08, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.08);
        osc.connect(g); g.connect(master);
        osc.start(now + off); osc.stop(now + off + 0.09);
      });
    } else if (type === 'heartbeat') {
      [0, 0.23].forEach((off, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + off);
        osc.frequency.exponentialRampToValueAtTime(28, now + off + 0.18);
        g.gain.setValueAtTime(idx === 0 ? 0.55 : 0.35, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.2);
        osc.connect(g); g.connect(master);
        osc.start(now + off); osc.stop(now + off + 0.22);
      });
    } else if (type === 'thunder' || type === 'mirror') {
      const len = Math.floor(ctx.sampleRate * (type === 'thunder' ? 1.85 : 0.5));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (type === 'thunder' ? 0.58 : 0.1)));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = type === 'thunder' ? 'lowpass' : 'highpass';
      filt.frequency.value = type === 'thunder' ? 320 : 2800;
      src.connect(filt); filt.connect(master);
      src.start(now);
    }
  }

  hasNeuralFor(chId) {
    return Boolean(this.manifest?.chapters?.[String(chId)]);
  }

  async playChapter(chId, paragraphs, startPIdx = 0) {
    this._ensureWebAudio();
    this.ensureAmbientScore();
    this.currentChId = chId;
    this.currentParagraphs = paragraphs;
    this.activePIdx = startPIdx;

    this.wsToken++;
    clearTimeout(this.wsPauseTimer);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    if (this.enginePref !== 'webspeech') {
      if (!this.manifestLoaded) await this.loadManifest();
      const entry = this.manifest?.chapters?.[String(chId)];
      if (entry) {
        try {
          const cueRes = await fetch(entry.cues);
          const cueJson = await cueRes.json();
          this.currentCues = cueJson.cues || [];
          this.modeActive = 'neural';
          if (this.narAudio.getAttribute('data-src') !== entry.audio) {
            this.narAudio.src = entry.audio;
            this.narAudio.setAttribute('data-src', entry.audio);
          }
          const cue = this.currentCues.find((c) => c.p === startPIdx);
          const targetT = cue ? cue.start : 0;
          const go = () => {
            try { this.narAudio.currentTime = targetT; } catch {}
            this.setRate(this.userRate);
            this.narAudio.volume = this.voiceVol;
            this._applyEntityFx(cue?.fx || 'narrator');
            this.narAudio.play().then(() => {
              this.playing = true;
              this._updateMusicDucking();
              this.cb.onState?.(true, 'neural');
              const firstSpan = cue?.spans?.[0];
              this.activeSpeaker = firstSpan?.speaker || 'narrator';
              this.cb.onParagraphChange?.(startPIdx, firstSpan?.label || MOOD_LABELS[cue?.mood] || 'NARRATOR', firstSpan?.fx || cue?.fx || 'narrator', this.activeSpeaker);
            }).catch(() => this._startWebSpeech(startPIdx));
          };
          if (this.narAudio.readyState >= 1) go();
          else this.narAudio.addEventListener('loadedmetadata', go, { once: true });
          return;
        } catch { /* fallback */ }
      }
    }
    this._startWebSpeech(startPIdx);
  }

  _startWebSpeech(startPIdx = 0) {
    this.narAudio.pause();
    if (!('speechSynthesis' in window)) return;
    this.modeActive = 'webspeech';
    this.playing = true;
    this._updateMusicDucking();
    this.cb.onState?.(true, 'webspeech');
    const token = ++this.wsToken;

    const speakIdx = (idx) => {
      if (token !== this.wsToken || !this.playing) return;
      if (idx >= this.currentParagraphs.length) {
        this.playing = false;
        this._updateMusicDucking();
        this.cb.onState?.(false, 'webspeech');
        this.cb.onChapterEnd?.();
        return;
      }
      this.activePIdx = idx;
      const raw = this.currentParagraphs[idx].map((s) => s.t).join('').replace(/\n+/g, ' ').trim();
      if (!raw) { speakIdx(idx + 1); return; }

      const utt = new SpeechSynthesisUtterance(raw);
      const voice = this.voices.find((v) => v.name === this.selectedVoiceName) || this.voices[0];
      if (voice) utt.voice = voice;
      const p = PRESETS[this.preset] || PRESETS.cinematic;
      utt.rate = Math.max(0.65, Math.min(1.4, 0.92 * this.userRate * p.rateMul));
      utt.pitch = Math.max(0.55, Math.min(1.4, 0.96 + p.pitchShift));
      utt.volume = this.voiceVol;
      this.cb.onParagraphChange?.(idx, 'LIVE MULTI-VOICE TTS', 'narrator', 'narrator');
      this.cb.onProgress?.(idx, Math.max(1, this.currentParagraphs.length - 1));
      utt.onend = () => {
        if (token !== this.wsToken || !this.playing) return;
        this.wsPauseTimer = setTimeout(() => speakIdx(idx + 1), 380 * p.pauseMul);
      };
      utt.onerror = () => {
        if (token !== this.wsToken) return;
        this.wsPauseTimer = setTimeout(() => speakIdx(idx + 1), 250);
      };
      window.speechSynthesis.speak(utt);
    };
    speakIdx(startPIdx);
  }

  speakSnippet(text, speaker = 'narrator') {
    this._ensureWebAudio();
    this.ensureAmbientScore();
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const voice = this.voices.find((v) => v.name === this.selectedVoiceName) || this.voices[0];
    if (voice) utt.voice = voice;
    utt.rate = speaker === 'devil' ? 0.78 : speaker === 'max' ? 0.88 : speaker === 'ethan' ? 1.04 : 0.92;
    utt.pitch = speaker === 'devil' ? 0.68 : speaker === 'max' ? 0.78 : speaker === 'nick' ? 0.82 : speaker === 'shiny' ? 1.04 : 0.95;
    utt.volume = this.voiceVol;
    window.speechSynthesis.speak(utt);
  }

  togglePlayPause(chId, paragraphs) {
    if (this.playing) this.pause();
    else if (this.modeActive === 'neural' && this.currentChId === chId && this.narAudio.currentTime > 0 && !this.narAudio.ended) {
      this._ensureWebAudio();
      this.narAudio.play().then(() => {
        this.playing = true;
        this._updateMusicDucking();
        this.cb.onState?.(true, 'neural');
      }).catch(() => {});
    } else {
      this.playChapter(chId, paragraphs, this.activePIdx || 0);
    }
  }

  pause() {
    this.playing = false;
    this.narAudio.pause();
    this.wsToken++;
    clearTimeout(this.wsPauseTimer);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    this._updateMusicDucking();
    this.cb.onState?.(false, this.modeActive);
  }

  stop() {
    this.pause();
    try { this.narAudio.currentTime = 0; } catch {}
    this.activePIdx = 0;
  }

  seekRatio(ratio) {
    if (this.modeActive === 'neural' && this.narAudio.duration) {
      this.narAudio.currentTime = Math.max(0, Math.min(this.narAudio.duration - 0.1, ratio * this.narAudio.duration));
    } else if (this.currentParagraphs.length > 0) {
      const idx = Math.min(this.currentParagraphs.length - 1, Math.floor(ratio * this.currentParagraphs.length));
      this._startWebSpeech(idx);
    }
  }
}

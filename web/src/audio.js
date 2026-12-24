// VESSELS — Dual-Engine Expressive Female Voice Narration & Horror Foley Audio Studio
//   Engine 1 (Primary): Pre-synthesized Neural Female Voice MP3s (en-IN-NeerjaExpressiveNeural)
//                       with paragraph cue sync + live Web Audio API haunted FX (reverb / low-pass
//                       for Devil, Demon, Vessel, and Whisper lines!)
//   Engine 2 (Live):    Browser Web Speech API multi-accent female voice engine with sentence-by-
//                       sentence expressive prosody modulation (pitch/rate/pause per mood & character)
//   Score & Foley:      Original bg_music.ogg drone (auto-ducked during narration) + page_turn.mp3
//                       + synthesized Web Audio API Geo-K2, thunder, mirror crack, heartbeat, rain.

const MOOD_LABELS = {
  narrator: 'CHILLING STORYTELLER',
  timestamp: 'DOSSIER TIMESTAMP',
  thought: 'WHISPERED THOUGHT',
  rhyme: 'FOLK WARNING',
  reveal: 'DEAD STILL',
  ending: 'FINAL ECHO',
  dread: 'COLD DREAD',
  dialogue: 'CHARACTER VOICE',
  shiny: 'SHINY',
  jane: 'JANE HARRINGTON',
  nick: 'NICK MERCER',
  ethan: 'ETHAN GOODMAN',
  kevin: 'KEVIN SHELBY',
  cath: 'CATH VALENTINE',
  max: 'MAX HARRINGTON',
  vessel: 'HOLLOW VESSEL',
  demon: 'THE DEMON',
  devil: 'THE DEVIL',
};

const PRESETS = {
  cinematic: { rateMul: 1.0,  pitchShift: 0.0,  pauseMul: 1.0  },
  whisper:   { rateMul: 0.88, pitchShift: -0.08,pauseMul: 1.25 },
  dossier:   { rateMul: 0.96, pitchShift: -0.03,pauseMul: 0.85 },
  natural:   { rateMul: 1.04, pitchShift: 0.02, pauseMul: 0.72 },
};

function makeImpulseBuffer(ctx, duration = 2.0, decay = 2.8) {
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
    this.sfxVol = 0.60;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.ducking = true;
    this.entityFx = true;

    this.playing = false;
    this.modeActive = 'neural'; // 'neural' | 'webspeech'
    this.currentChId = null;
    this.currentParagraphs = [];
    this.currentCues = [];
    this.activePIdx = 0;
    this.selectedVoiceName = '';
    this.voices = [];

    // Audio elements
    this.narAudio = new Audio();
    this.narAudio.preload = 'auto';
    this.narAudio.crossOrigin = 'anonymous';

    this.bgMusic = new Audio('assets/audio/bg_music.ogg');
    this.bgMusic.loop = true;
    this.bgMusic.volume = 0;

    this.pageTurn = new Audio('assets/audio/page_turn.mp3');
    this.pageTurn.volume = 0.32;

    // Web Audio FX graph (lazily initialized on first gesture)
    this.ctx = null;
    this.narSource = null;
    this.narGain = null;
    this.fxFilter = null;
    this.dryGain = null;
    this.wetGain = null;
    this.convolver = null;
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

  _applyEntityFx(fx = 'narrator') {
    if (!this.ctx || !this.fxFilter || !this.wetGain) return;
    const now = this.ctx.currentTime;
    if (!this.entityFx) {
      this.fxFilter.frequency.setTargetAtTime(16000, now, 0.12);
      this.wetGain.gain.setTargetAtTime(0.0, now, 0.12);
      return;
    }
    if (fx === 'devil') {
      this.fxFilter.frequency.setTargetAtTime(3000, now, 0.25);
      this.wetGain.gain.setTargetAtTime(0.45, now, 0.25);
    } else if (fx === 'demon' || fx === 'vessel') {
      this.fxFilter.frequency.setTargetAtTime(4200, now, 0.2);
      this.wetGain.gain.setTargetAtTime(0.28, now, 0.2);
    } else if (fx === 'whisper' || fx === 'thought') {
      this.fxFilter.frequency.setTargetAtTime(6500, now, 0.2);
      this.wetGain.gain.setTargetAtTime(0.14, now, 0.2);
    } else {
      this.fxFilter.frequency.setTargetAtTime(16000, now, 0.18);
      this.wetGain.gain.setTargetAtTime(0.03, now, 0.18);
    }
  }

  _initVoices() {
    if (!('speechSynthesis' in window)) return;
    const refresh = () => {
      const all = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
      // Score female natural voices highest (prefer Indian, British, Irish, Natural/Neural/Google Female)
      const score = (v) => {
        const n = v.name.toLowerCase();
        let s = 0;
        if (/natural|neural|online|enhanced|premium/.test(n)) s += 50;
        if (/neerja|aria|sonia|ava|libby|emily|samantha|moira|karen|serena|female|zira|heera|priya|kavya/.test(n)) s += 35;
        if (/male|david|mark|george|daniel|ryan|guy|rishi|prabhat/.test(n) && !/female/.test(n)) s -= 40;
        if (v.lang === 'en-IN') s += 22; // South Indian setting match!
        if (v.lang === 'en-GB') s += 16;
        if (v.lang === 'en-IE') s += 12;
        if (v.lang === 'en-US') s += 8;
        return s;
      };
      this.voices = all.sort((a, b) => score(b) - score(a));
      if (!this.selectedVoiceName && this.voices.length > 0) {
        this.selectedVoiceName = this.voices[0].name;
      }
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
      // Find active cue
      let found = this.activePIdx;
      for (let i = 0; i < this.currentCues.length; i++) {
        const c = this.currentCues[i];
        if (t >= c.start - 0.08 && t <= c.end + 0.85) {
          found = c.p;
          if (found !== this.activePIdx || i === 0) {
            this._applyEntityFx(c.fx);
          }
          break;
        }
      }
      if (found !== this.activePIdx) {
        this.activePIdx = found;
        const cue = this.currentCues.find((c) => c.p === found);
        this.cb.onParagraphChange?.(found, MOOD_LABELS[cue?.mood] || 'CHILLING STORYTELLER', cue?.fx || 'narrator');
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
        // Fallback seamlessly to live browser female TTS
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
    const target = this.playing && this.ducking ? this.musicVol * 0.32 : this.musicVol * 0.72;
    this.bgMusic.volume = Math.max(0, Math.min(1, target));
  }

  ensureAmbientScore() {
    if (!this.musicEnabled) return;
    this._updateMusicDucking();
    if (this.bgMusic.paused) {
      this.bgMusic.play().catch(() => {});
    }
  }

  setMusicEnabled(on) {
    this.musicEnabled = on;
    if (on) this.ensureAmbientScore();
    else this.bgMusic.pause();
  }

  setMusicVolume(v) {
    this.musicVol = v;
    this._updateMusicDucking();
  }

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

  setPreset(p) {
    this.preset = p;
    this.setRate(this.userRate);
  }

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

  playHorrorSfx(type) {
    if (!this.sfxEnabled) return;
    this._ensureWebAudio();
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.55 * this.sfxVol;
    master.connect(ctx.destination);

    if (type === 'page') {
      this.playPageTurn();
      return;
    }

    if (type === 'geok2') {
      // Rising eerie EMF chirp -> 7.2+ tone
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
      [0, 0.24].forEach((off, idx) => {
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
      const len = Math.floor(ctx.sampleRate * (type === 'thunder' ? 1.8 : 0.5));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (type === 'thunder' ? 0.55 : 0.1)));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = type === 'thunder' ? 'lowpass' : 'highpass';
      filt.frequency.value = type === 'thunder' ? 360 : 2800;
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

    // Stop any previous WebSpeech
    this.wsToken++;
    clearTimeout(this.wsPauseTimer);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    // Try pre-rendered Neural Female Voice MP3 first!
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
              this.cb.onParagraphChange?.(startPIdx, MOOD_LABELS[cue?.mood] || 'NEURAL · EN-IN', cue?.fx || 'narrator');
            }).catch(() => {
              this._startWebSpeech(startPIdx);
            });
          };
          if (this.narAudio.readyState >= 1) go();
          else this.narAudio.addEventListener('loadedmetadata', go, { once: true });
          return;
        } catch { /* fall back gracefully */ }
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

      const mod = this._expressiveParams(raw, this.currentParagraphs[idx]);
      this.cb.onParagraphChange?.(idx, MOOD_LABELS[mod.mood] || 'LIVE FEMALE TTS', mod.fx);
      this.cb.onProgress?.(idx, Math.max(1, this.currentParagraphs.length - 1));

      const utt = new SpeechSynthesisUtterance(raw);
      const voice = this.voices.find((v) => v.name === this.selectedVoiceName) || this.voices[0];
      if (voice) utt.voice = voice;
      const p = PRESETS[this.preset] || PRESETS.cinematic;
      utt.rate = Math.max(0.6, Math.min(1.5, mod.rate * this.userRate * p.rateMul));
      utt.pitch = Math.max(0.5, Math.min(1.45, mod.pitch + p.pitchShift));
      utt.volume = this.voiceVol;
      utt.onend = () => {
        if (token !== this.wsToken || !this.playing) return;
        this.wsPauseTimer = setTimeout(() => speakIdx(idx + 1), mod.pauseMs * p.pauseMul);
      };
      utt.onerror = () => {
        if (token !== this.wsToken) return;
        this.wsPauseTimer = setTimeout(() => speakIdx(idx + 1), 250);
      };
      window.speechSynthesis.speak(utt);
    };
    speakIdx(startPIdx);
  }

  _expressiveParams(text, segs) {
    const low = text.toLowerCase();
    const isItalic = segs.every((s) => s.i || !s.t.trim());
    if (this.currentChId === 21 && (low.includes('the devil said') || low.includes('you are offering') || low.includes('most honest thing'))) {
      return { rate: 0.78, pitch: 0.72, pauseMs: 850, mood: 'devil', fx: 'devil' };
    }
    if (low.includes('through shiny') || low.includes('the demon thought') || low.includes('two to go')) {
      return { rate: 0.84, pitch: 0.80, pauseMs: 780, mood: 'demon', fx: 'demon' };
    }
    if (/^\d{1,2}:\d{2}\s*(AM|PM)/i.test(text)) {
      return { rate: 0.86, pitch: 0.94, pauseMs: 700, mood: 'timestamp', fx: 'timestamp' };
    }
    if (isItalic) return { rate: 0.88, pitch: 0.96, pauseMs: 580, mood: 'thought', fx: 'thought' };
    if (text.includes('"')) {
      if (low.includes('ethan')) return { rate: 1.03, pitch: 1.02, pauseMs: 420, mood: 'ethan', fx: 'dialogue' };
      if (low.includes('max')) return { rate: 0.89, pitch: 0.88, pauseMs: 480, mood: 'max', fx: 'dialogue' };
      if (low.includes('jane')) return { rate: 0.88, pitch: 0.93, pauseMs: 520, mood: 'jane', fx: 'dialogue' };
      return { rate: 0.94, pitch: 1.04, pauseMs: 420, mood: 'dialogue', fx: 'dialogue' };
    }
    if (text.length <= 44) return { rate: 0.86, pitch: 0.92, pauseMs: 650, mood: 'reveal', fx: 'narrator' };
    return { rate: 0.92, pitch: 0.98, pauseMs: 380, mood: 'narrator', fx: 'narrator' };
  }

  speakSnippet(text, speaker = 'narrator') {
    this._ensureWebAudio();
    this.ensureAmbientScore();
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const voice = this.voices.find((v) => v.name === this.selectedVoiceName) || this.voices[0];
    if (voice) utt.voice = voice;
    utt.rate = speaker === 'devil' ? 0.78 : speaker === 'max' ? 0.88 : 0.93;
    utt.pitch = speaker === 'devil' ? 0.72 : speaker === 'shiny' ? 1.05 : 0.96;
    utt.volume = this.voiceVol;
    window.speechSynthesis.speak(utt);
  }

  togglePlayPause(chId, paragraphs) {
    if (this.playing) {
      this.pause();
    } else if (this.modeActive === 'neural' && this.currentChId === chId && this.narAudio.currentTime > 0 && !this.narAudio.ended) {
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

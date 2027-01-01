(function (root) {
  'use strict';

  var NPB = (root.NPB = root.NPB || {});

  function safeStorageGet(storage, key, fallback) {
    try {
      var s = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (!s) return fallback;
      var v = s.getItem(key);
      return v === null || v === undefined ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function safeStorageSet(storage, key, val) {
    try {
      var s = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (!s) return;
      s.setItem(key, String(val));
    } catch (e) {
      // Ignore storage errors (private browsing / file:// restrictions)
    }
  }

  // Upbeat SNES-style 32-step chiptune loop (MIDI note numbers, 0 = rest)
  var LEAD_SEQ = [
    72, 0, 76, 79,  84, 0, 79, 0,  76, 79, 76, 72,  74, 0, 71, 0,
    72, 0, 76, 79,  84, 0, 86, 0,  83, 79, 76, 74,  72, 0, 0, 0,
    77, 0, 81, 84,  81, 0, 77, 0,  79, 0, 83, 86,  83, 0, 79, 0,
    84, 0, 79, 76,  74, 0, 79, 74, 72, 0, 76, 72,  79, 0, 0, 0
  ].slice(0, 32);

  var BASS_SEQ = [
    48, 0, 48, 0,  55, 0, 48, 0,  53, 0, 53, 0,  55, 0, 50, 0,
    48, 0, 48, 0,  55, 0, 52, 0,  50, 0, 55, 0,  48, 0, 55, 0
  ];

  function midiToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  function SoundEngine(storage) {
    this.storage = storage || null;
    this.sfxEnabled = safeStorageGet(this.storage, 'npb_sfx', '1') !== '0';
    this.bgmEnabled = safeStorageGet(this.storage, 'npb_bgm', '1') !== '0';
    this.ctx = null;
    this.noiseBuffer = null;
    this.lastWarningTime = -999;

    this.bgmRunning = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.nextNoteTime = 0;
    this.bpm = 132;
  }

  SoundEngine.prototype._getContext = function () {
    if (this.ctx) return this.ctx;
    var AudioCtx =
      (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) ||
      (typeof globalThis !== 'undefined' && (globalThis.AudioContext || globalThis.webkitAudioContext));
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  };

  SoundEngine.prototype._createNoiseBuffer = function () {
    if (!this.ctx) return;
    var len = Math.floor(this.ctx.sampleRate * 0.5);
    var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  };

  SoundEngine.prototype.unlock = function () {
    var ctx = this._getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(function () {});
    }
    if (this.bgmRunning && !this.bgmTimer && this.bgmEnabled) {
      this._startScheduler();
    }
  };

  SoundEngine.prototype.suspend = function () {
    this._stopScheduler();
    if (this.ctx && this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
      this.ctx.suspend().catch(function () {});
    }
  };

  SoundEngine.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(function () {});
    }
    if (this.bgmRunning && this.bgmEnabled && !this.bgmTimer) {
      this._startScheduler();
    }
  };

  SoundEngine.prototype.toggleSfx = function () {
    this.sfxEnabled = !this.sfxEnabled;
    safeStorageSet(this.storage, 'npb_sfx', this.sfxEnabled ? '1' : '0');
    if (this.sfxEnabled) this.playUiClick();
    return this.sfxEnabled;
  };

  SoundEngine.prototype.toggleBgm = function () {
    this.bgmEnabled = !this.bgmEnabled;
    safeStorageSet(this.storage, 'npb_bgm', this.bgmEnabled ? '1' : '0');
    if (this.bgmEnabled && this.bgmRunning) {
      this._startScheduler();
    } else {
      this._stopScheduler();
    }
    return this.bgmEnabled;
  };

  SoundEngine.prototype.setWaveTempo = function (wave) {
    this.bpm = Math.min(148, 132 + Math.max(0, (wave || 1) - 1) * 2.5);
  };

  SoundEngine.prototype._tone = function (type, freqStart, freqEnd, duration, gainPeak, startTime) {
    var ctx = this._getContext();
    if (!ctx) return;
    var t0 = startTime !== undefined ? startTime : ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  };

  SoundEngine.prototype._noise = function (duration, filterType, filterFreq, gainPeak, startTime) {
    var ctx = this._getContext();
    if (!ctx || !this.noiseBuffer) return;
    var t0 = startTime !== undefined ? startTime : ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    var filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.setValueAtTime(filterFreq || 900, t0);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  };

  SoundEngine.prototype.playPop = function (combo) {
    if (!this.sfxEnabled) return;
    var c = Math.min(5, Math.max(1, combo || 1));
    this._tone('square', 400 + c * 55, 110, 0.11, 0.13);
    this._noise(0.09, 'bandpass', 700 + c * 180, 0.14);
  };

  SoundEngine.prototype.playArmorHit = function () {
    if (!this.sfxEnabled) return;
    this._tone('square', 780, 520, 0.11, 0.11);
    this._tone('triangle', 1190, 900, 0.09, 0.09);
    this._noise(0.05, 'highpass', 1800, 0.08);
  };

  SoundEngine.prototype.playSplit = function () {
    if (!this.sfxEnabled) return;
    var ctx = this._getContext();
    if (!ctx) return;
    var t = ctx.currentTime;
    this._tone('triangle', 260, 520, 0.08, 0.14, t);
    this._tone('square', 520, 210, 0.09, 0.10, t + 0.06);
    this._noise(0.11, 'bandpass', 1100, 0.10, t);
  };

  SoundEngine.prototype.playMiss = function () {
    if (!this.sfxEnabled) return;
    this._tone('triangle', 160, 105, 0.05, 0.06);
  };

  SoundEngine.prototype.playWarning = function () {
    if (!this.sfxEnabled) return;
    var ctx = this._getContext();
    if (!ctx) return;
    if (ctx.currentTime - this.lastWarningTime < 0.45) return;
    this.lastWarningTime = ctx.currentTime;
    this._tone('square', 880, 880, 0.055, 0.065);
  };

  SoundEngine.prototype.playWaveUp = function () {
    if (!this.sfxEnabled) return;
    var ctx = this._getContext();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone('square', notes[i], notes[i], 0.1, 0.08, t + i * 0.075);
      this._tone('triangle', notes[i] * 0.5, notes[i] * 0.5, 0.1, 0.06, t + i * 0.075);
    }
  };

  SoundEngine.prototype.playUiClick = function () {
    if (!this.sfxEnabled) return;
    this._tone('square', 660, 990, 0.045, 0.08);
  };

  SoundEngine.prototype.playButtonPress = function () {
    if (!this.sfxEnabled) return;
    var ctx = this._getContext();
    if (!ctx) return;
    var t = ctx.currentTime;
    // Heavy switch clunk
    this._tone('triangle', 140, 52, 0.12, 0.25, t);
    this._noise(0.05, 'lowpass', 600, 0.2, t);
    // Retro klaxon alarm
    this._tone('square', 740, 740, 0.16, 0.11, t + 0.06);
    this._tone('square', 520, 520, 0.16, 0.11, t + 0.22);
    this._tone('square', 740, 740, 0.16, 0.11, t + 0.38);
    this._tone('square', 520, 440, 0.22, 0.11, t + 0.54);
    // Explosion boom
    this._noise(0.75, 'lowpass', 420, 0.28, t + 0.08);
  };

  SoundEngine.prototype.startBgm = function () {
    this.bgmRunning = true;
    if (this.bgmEnabled && this._getContext()) {
      this._startScheduler();
    }
  };

  SoundEngine.prototype.stopBgm = function () {
    this.bgmRunning = false;
    this._stopScheduler();
  };

  SoundEngine.prototype._startScheduler = function () {
    var ctx = this._getContext();
    if (!ctx || this.bgmTimer) return;
    this.nextNoteTime = ctx.currentTime + 0.05;
    var self = this;
    this.bgmTimer = setInterval(function () {
      self._scheduleBgm();
    }, 50);
  };

  SoundEngine.prototype._stopScheduler = function () {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  };

  SoundEngine.prototype._scheduleBgm = function () {
    var ctx = this._getContext();
    if (!ctx || !this.bgmEnabled || !this.bgmRunning) return;
    if (ctx.state !== 'running') return;

    var stepDur = 60 / this.bpm / 2; // eighth-note steps
    while (this.nextNoteTime < ctx.currentTime + 0.14) {
      var step = this.bgmStep % 32;
      var leadNote = LEAD_SEQ[step];
      var bassNote = BASS_SEQ[step];

      if (leadNote > 0) {
        this._tone('square', midiToFreq(leadNote), midiToFreq(leadNote), stepDur * 0.72, 0.028, this.nextNoteTime);
      }
      if (bassNote > 0) {
        this._tone('triangle', midiToFreq(bassNote), midiToFreq(bassNote), stepDur * 0.85, 0.05, this.nextNoteTime);
      }
      if (step % 4 === 2) {
        this._noise(0.04, 'highpass', 3200, 0.022, this.nextNoteTime);
      } else if (step % 2 === 1) {
        this._noise(0.02, 'highpass', 5500, 0.01, this.nextNoteTime);
      }

      this.nextNoteTime += stepDur;
      this.bgmStep = (this.bgmStep + 1) % 32;
    }
  };

  var api = {
    SoundEngine: SoundEngine
  };

  NPB.audio = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);

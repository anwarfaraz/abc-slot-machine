/*
 * Synthesised slot-machine sounds (Web Audio API) - no audio files needed, works offline.
 * Browsers only allow audio after a user gesture, so the AudioContext is created lazily.
 */
window.ABC = window.ABC || {};

ABC.sound = (function () {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;
  let lastTick = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.6;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function canPlay() {
    return !muted && ensureContext();
  }

  function getNoise() {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  function tone(freq, start, duration, opts) {
    opts = opts || {};
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, start + duration);
    const peak = opts.volume || 0.3;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + (opts.attack || 0.005));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noise(start, duration, opts) {
    opts = opts || {};
    const src = ctx.createBufferSource();
    src.buffer = getNoise();
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filter || 'bandpass';
    filter.frequency.value = opts.freq || 1500;
    filter.Q.value = opts.q || 1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(opts.volume || 0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter).connect(gain).connect(master);
    src.start(start);
    src.stop(start + duration + 0.05);
  }

  return {
    unlock: ensureContext,

    isMuted: function () { return muted; },

    setMuted: function (value) {
      muted = !!value;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.6, ctx.currentTime, 0.02);
    },

    click: function () {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      tone(900, t, 0.06, { type: 'square', volume: 0.08 });
    },

    lever: function () {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      for (let i = 0; i < 6; i++) noise(t + i * 0.035, 0.03, { freq: 2500 + i * 200, q: 4, volume: 0.25 });
      tone(140, t + 0.22, 0.25, { type: 'triangle', slideTo: 60, volume: 0.5 });
      noise(t + 0.22, 0.12, { filter: 'lowpass', freq: 500, volume: 0.4 });
    },

    tick: function () {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      if (t - lastTick < 0.035) return;
      lastTick = t;
      noise(t, 0.025, { freq: 3200, q: 6, volume: 0.35 });
      tone(1800, t, 0.02, { type: 'square', volume: 0.03 });
    },

    reelStop: function (index) {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      tone(220 - index * 25, t, 0.18, { type: 'triangle', slideTo: 70, volume: 0.55 });
      noise(t, 0.08, { filter: 'lowpass', freq: 800, volume: 0.45 });
      tone(1200 + index * 200, t, 0.08, { type: 'sine', volume: 0.08 });
    },

    win: function () {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone(f, t + i * 0.11, 0.35, { type: 'triangle', volume: 0.25 });
      });
    },

    jackpot: function () {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      melody.forEach(function (f, i) {
        tone(f, t + i * 0.12, 0.4, { type: 'square', volume: 0.09 });
        tone(f / 2, t + i * 0.12, 0.4, { type: 'triangle', volume: 0.18 });
      });
      for (let i = 0; i < 14; i++) {
        tone(2000 + Math.random() * 2000, t + 0.9 + i * 0.07, 0.25, { type: 'sine', volume: 0.06 });
      }
    },

    learn: function () {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      tone(659.25, t, 0.35, { type: 'sine', volume: 0.22 });
      tone(880, t + 0.16, 0.5, { type: 'sine', volume: 0.22 });
    },

    warn: function () {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      tone(440, t, 0.25, { type: 'triangle', volume: 0.22 });
      tone(349.23, t + 0.2, 0.45, { type: 'triangle', volume: 0.22 });
    }
  };
})();

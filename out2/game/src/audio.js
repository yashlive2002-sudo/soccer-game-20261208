// Every sound is made here with Web Audio, no files: the thump of a kick, the referee's
// whistle, the crowd's bed of noise that swells with the play, a roar for a goal and a groan
// for a miss. Audio starts on the first key or click, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let crowdGain = null;
  let noise = null;

  function start() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const bed = ctx.createBufferSource();
    bed.buffer = noise;
    bed.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.05;
    bed.connect(filter).connect(crowdGain).connect(master);
    bed.start();
  }

  function burst(freq, q, gain, seconds, attack = 0.02) {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(gain, now + attack);
    g.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    src.connect(filter).connect(g).connect(master);
    src.start(now, Math.random());
    src.stop(now + seconds + 0.05);
  }

  function tone(type, from, to, gain, seconds) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + seconds);
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(g).connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    start,
    kick(power) {
      tone('sine', 150 + power * 60, 50, 0.35 + power * 0.3, 0.12);
      burst(2200, 1.5, 0.12 * power, 0.05, 0.003);
    },
    whistle(long) {
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      const g = ctx.createGain();
      const now = ctx.currentTime;
      const length = long ? 0.9 : 0.35;
      osc.frequency.value = 2650;
      lfo.frequency.value = 28;
      depth.gain.value = 90;
      lfo.connect(depth).connect(osc.frequency);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.02);
      g.gain.setValueAtTime(0.12, now + length - 0.05);
      g.gain.linearRampToValueAtTime(0.0001, now + length);
      osc.connect(g).connect(master);
      osc.start(now); lfo.start(now);
      osc.stop(now + length); lfo.stop(now + length);
    },
    roar() { burst(900, 0.4, 0.9, 3.2, 0.15); burst(1600, 0.5, 0.4, 2.4, 0.1); },
    groan() { burst(420, 0.8, 0.45, 1.3, 0.1); },
    cheer() { burst(1200, 0.5, 0.35, 1.0, 0.05); },
    net() { burst(500, 2, 0.3, 0.25, 0.005); },
    /** The crowd bed follows how dangerous the play is, 0..1. */
    setExcitement(level) {
      if (crowdGain) crowdGain.gain.setTargetAtTime(0.04 + level * 0.12, ctx.currentTime, 0.4);
    },
  };
}

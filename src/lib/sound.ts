// Match sounds, synthesised with the Web Audio API: there are no audio files to download.
// Browsers only allow sound after a tap, click or key press, so call unlock() from one.

export type SoundName = "kick" | "shot" | "bounce" | "land" | "net" | "goal" | "tick";

export type Sound = {
  unlock: () => boolean;
  setEnabled: (on: boolean) => void;
  play: (name: SoundName, strength?: number) => void;
  dispose: () => void;
};

const VOLUME = 0.85;

export function createSound(): Sound {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let enabled = true;
  const lastPlayed: Partial<Record<SoundName, number>> = {};

  const ensure = () => {
    if (ctx) return ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = enabled ? VOLUME : 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    master.connect(limiter).connect(ctx.destination);

    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1;

    // a quiet stadium murmur underneath everything
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 520;
    const crowd = ctx.createGain();
    crowd.gain.value = 0.045;
    source.connect(low).connect(crowd).connect(master);
    source.start();
    return ctx;
  };

  /** A pitched blip that glides from f0 to f1 and dies away. */
  const tone = (type: OscillatorType, f0: number, f1: number, dur: number, gain: number, delay = 0) => {
    if (!ctx || !master) return;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(env).connect(master);
    osc.start(at);
    osc.stop(at + dur + 0.03);
  };

  /** Filtered noise: slaps, swishes, whooshes and the crowd. */
  const burst = (
    filter: BiquadFilterType,
    f0: number,
    f1: number,
    q: number,
    dur: number,
    gain: number,
    delay = 0,
    attack = 0.005,
  ) => {
    if (!ctx || !master || !noise) return;
    const at = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.Q.value = q;
    biquad.frequency.setValueAtTime(f0, at);
    biquad.frequency.exponentialRampToValueAtTime(f1, at + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    source.connect(biquad).connect(env).connect(master);
    source.start(at, Math.random());
    source.stop(at + dur + 0.05);
  };

  const kick = (s: number) => {
    tone("sine", 175, 42, 0.24, 0.9 * s); // the thump
    tone("triangle", 340, 90, 0.06, 0.34 * s); // boot on leather
    burst("bandpass", 2300, 900, 0.8, 0.07, 0.5 * s);
    if (s > 0.8) burst("bandpass", 480, 2400, 1.2, 0.6, 0.17, 0.02, 0.16); // ball through the air
  };

  const sounds: Record<SoundName, (s: number) => void> = {
    kick,
    shot: () => kick(1.15),
    bounce: (s) => {
      tone("sine", 125, 55, 0.11, 0.5 * s);
      burst("lowpass", 900, 500, 0.7, 0.045, 0.16 * s);
    },
    land: () => {
      tone("triangle", 880, 880, 0.12, 0.12);
      tone("triangle", 1320, 1320, 0.22, 0.1, 0.075);
    },
    net: () => {
      burst("highpass", 1700, 3600, 0.6, 0.65, 0.34, 0, 0.012);
      tone("sine", 95, 48, 0.26, 0.32);
    },
    goal: () => {
      burst("bandpass", 650, 1050, 0.5, 4.4, 0.46, 0, 0.55); // the roar
      burst("bandpass", 1500, 2100, 0.8, 3.2, 0.14, 0.1, 0.7);
      tone("sine", 2350, 2330, 0.6, 0.06, 0.12); // referee's whistle
      tone("sine", 2392, 2372, 0.6, 0.05, 0.12);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, n) => tone("triangle", f, f, n === 3 ? 1.1 : 0.45, 0.13, 0.4 + n * 0.1));
    },
    tick: () => tone("triangle", 1500, 950, 0.035, 0.07),
  };

  return {
    unlock() {
      const context = ensure();
      if (!context) return false;
      if (context.state === "suspended") void context.resume();
      return true;
    },
    setEnabled(on) {
      enabled = on;
      if (ctx && master) master.gain.setTargetAtTime(on ? VOLUME : 0, ctx.currentTime, 0.05);
    },
    play(name, strength = 1) {
      if (!ctx || !enabled || ctx.state !== "running") return;
      const now = ctx.currentTime;
      if (now - (lastPlayed[name] ?? -1) < 0.05) return;
      lastPlayed[name] = now;
      sounds[name](strength);
    },
    dispose() {
      void ctx?.close();
      ctx = null;
    },
  };
}

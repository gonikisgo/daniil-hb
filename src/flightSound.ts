// Layer propeller harmonics over filtered wind. Start on the closing gesture for iOS.
export function engine() {
  try {
    const ctx = new AudioContext();
    const main = ctx.createGain(),
      low = ctx.createBiquadFilter();
    const now = ctx.currentTime;
    low.frequency.value = 660;
    low.Q.value = 0.4;
    low.connect(main).connect(ctx.destination);
    main.gain.setValueAtTime(0.001, now);
    main.gain.exponentialRampToValueAtTime(0.11, now + 1.6);
    main.gain.linearRampToValueAtTime(0.47, now + 2.42);
    main.gain.exponentialRampToValueAtTime(0.095, now + 4.9);
    for (const [factor, level] of [
      [1, 0.45],
      [2, 0.29],
      [3, 0.12],
      [4.02, 0.08],
      [6, 0.055],
      [8, 0.052],
      [2.013, 0.19],
    ]) {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.type = "triangle";
      tone.frequency.setValueAtTime(41 * factor, now);
      tone.frequency.linearRampToValueAtTime(72 * factor, now + 2.46);
      tone.frequency.exponentialRampToValueAtTime(48 * factor, now + 3.33);
      gain.gain.value = level;
      tone.connect(gain).connect(low);
      tone.start();
    }
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    noise.connect(low);
    noise.start();
    const snap = ctx.createGain();
    snap.gain.setValueAtTime(0, now);
    snap.gain.setValueAtTime(0.19, now + 2.13);
    snap.gain.exponentialRampToValueAtTime(0.0001, now + 2.63);
    noise.connect(snap).connect(ctx.destination);
    void ctx.resume().catch(() => {});
    return {
      ctx,
      /** A short tyre chirp as the wheels meet the ground. */
      touch() {
        const hit = ctx.createGain();
        const at = ctx.currentTime;
        hit.gain.setValueAtTime(0.1, at);
        hit.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
        noise.connect(hit).connect(ctx.destination);
      },
      /** Let the engine wind down after the aircraft has parked. */
      stop() {
        const at = ctx.currentTime;
        main.gain.cancelScheduledValues(at);
        main.gain.setValueAtTime(0.095, at);
        main.gain.exponentialRampToValueAtTime(0.0001, at + 2.4);
      },
    };
  } catch {
    return null;
  }
}

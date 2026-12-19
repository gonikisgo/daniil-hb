// Short, inharmonic transients for the tip and the cluster of ball impacts.
export function clack(ctx: AudioContext | null, power: number, rack: boolean) {
  if (!ctx) return;
  for (const [i, delay] of (rack
    ? [0, 0.012, 0.029, 0.054, 0.096, 0.17, 0.26]
    : [0]
  ).entries()) {
    const at = ctx.currentTime + delay;
    const base = (rack ? 1080 : 480) * (1 + 0.12 * Math.sin(i * 12));
    for (const ratio of [1, 2.38, 4.1]) {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.frequency.value = base * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(
        (0.11 + 0.17 * power) / ratio / (1 + i * 0.36),
        at + 0.001,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        at + 0.054 / Math.sqrt(ratio),
      );
      tone.connect(gain).connect(ctx.destination);
      tone.start(at);
      tone.stop(at + 0.06);
    }
  }
}

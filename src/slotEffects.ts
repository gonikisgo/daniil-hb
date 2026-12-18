export function playMachine(ctx: AudioContext, win: boolean) {
  const now = ctx.currentTime;
  function note(
    hz: number,
    t: number,
    len: number,
    level: number,
    type: OscillatorType = "sine",
    end = hz,
  ) {
    const source = ctx.createOscillator(),
      gain = ctx.createGain();
    const at = now + t;
    source.type = type;
    source.frequency.setValueAtTime(hz, at);
    source.frequency.exponentialRampToValueAtTime(end, at + len);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + len);
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(at);
    source.stop(at + len);
  }
  const stop = win ? 3.9 : 2.55;
  for (let t = 0; t < stop; t += 0.055 + 0.16 * (t / stop) ** 5)
    note(760, t, 0.05, 0.043, "triangle", 145);
  for (const t of [0, 1.15, 1.95, stop]) {
    note(270, t, 0.22, 0.21, "sine", 49);
    note(1300, t, 0.08, 0.08, "triangle", 320);
  }
  if (!win) return;
  for (const [i, hz] of [392, 392, 392, 523, 659, 784, 1046].entries()) {
    const at = 4 + i * 0.18;
    for (const pitch of [hz, hz * 0.75, hz * 0.5])
      note(pitch, at, i === 6 ? 1.38 : 0.32, 0.048, "sawtooth");
  }
  for (let i = 0; i < 4; i++) {
    note(160, 4 + i * 0.48, 0.6, 0.26, "triangle", 32);
    for (let j = 0; j < 5; j++)
      note(1200 + Math.random() * 800, 4 + i * 0.48 + j * 0.065, 0.18, 0.028);
  }
  note(720, 6.35, 0.38, 0.07, "sawtooth", 38);
}

export function celebrate(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  canvas.width = w * 2;
  canvas.height = h * 2;
  ctx.scale(2, 2);
  const start = performance.now();
  const sparks = Array.from({ length: 220 }, (_, i) => {
    const side = i % 2;
    return {
      x: w * (side ? 0.94 : 0.06),
      y: h * (0.45 + Math.random() * 0.38),
      dx: (side ? -1 : 1) * Math.random() * w * 1.35,
      dy: -h * (0.4 + Math.random()),
      delay: Math.random() * 1.7,
      color: ["#ffd04c", "#fff8d8", "#ff8543", "#dbab50"][i % 4],
      kind: i % 9,
    };
  });
  let frame = 0;
  function draw(now: number) {
    if (!ctx) return;
    const elapsed = (now - start) / 1000;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const t = (elapsed - 0.48 * i) / 0.8;
      if (t < 0 || t > 1) continue;
      ctx.save();
      ctx.translate(w * (i % 2 ? 0.86 : 0.14), h * (i < 2 ? 0.37 : 0.69));
      ctx.globalAlpha = (1 - t) ** 2;
      ctx.globalCompositeOperation = "lighter";
      const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 100);
      light.addColorStop(0, "#ffeb9e");
      light.addColorStop(1, "#e1730000");
      ctx.fillStyle = light;
      ctx.fillRect(-100, -100, 200, 200);
      ctx.strokeStyle = "#ffe7a0";
      ctx.lineWidth = 2;
      for (let j = 0; j < 28; j++) {
        ctx.rotate(Math.PI / 14);
        const travel = (80 + 45 * Math.cos(j * 11)) * Math.sqrt(t);
        ctx.beginPath();
        ctx.moveTo(0, travel * 0.7);
        ctx.lineTo(0, travel);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const p of sparks) {
      const t = elapsed - p.delay;
      if (t < 0) continue;
      ctx.save();
      ctx.translate(p.x + t * p.dx, p.y + t * p.dy + t * t * h * 0.84);
      ctx.rotate(t * 7);
      ctx.scale(Math.cos(t * 11), 1);
      ctx.fillStyle = p.color;
      if (p.kind === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#9f6323";
        ctx.stroke();
        ctx.fillStyle = "#a76929";
        ctx.fillText("₽", -3, 4);
      } else if (p.kind === 1) {
        ctx.fillStyle = "#7ca477";
        ctx.fillRect(-18, -8, 36, 16);
        ctx.strokeStyle = "#dbedbe";
        ctx.strokeRect(-16, -6, 32, 12);
        ctx.fillStyle = "#f2edbd";
        ctx.fillText("₽", -3, 4);
      } else ctx.fillRect(-2, -6, 4, 12);
      ctx.restore();
    }
    if (elapsed < 3) frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}

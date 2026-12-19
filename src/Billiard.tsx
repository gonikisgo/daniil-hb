import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import styles from "./Billiard.module.css";
import {
  type Ball,
  breakRack,
  createBalls,
  deflectCue,
  type Geometry,
  rack,
  simulate,
} from "./billiards";
import { mediaUrl } from "./mediaUrl";
import type { useNavigation } from "./navigation";
import { play } from "./sounds";

const entries = [
  { id: 2, date: "22.11.2024" },
  { id: 3, date: "29.11.2024" },
  { id: 4, date: "01.01.2025" },
  { id: 5, date: "01.01.2025" },
  { id: 6, date: "17.01.2025" },
  { id: 7, date: "20.01.2025" },
  { id: 8, date: "16.02.2025" },
  { id: 9, date: "22.02.2025" },
  { id: 11, date: "23.02.2025" },
  { id: 10, date: "23.02.2025" },
  { id: 12, date: "27.02.2025" },
  { id: 13, date: "02.03.2025" },
  { id: 15, date: "15.01.2026" },
  { id: 14, date: "03.04.2026" },
  { id: 0, date: "23.07.2026" },
  { id: 1, date: "29.07.2026" },
].map(({ id, date }) => ({
  id,
  date,
  poster: `sleep/${id}.jpg`,
  video: `sleep/${id}.mp4`,
}));

type Phase = "idle" | "flight" | "settled";

// Real russian-billiard (пузы) colours: the fifteen object balls are white
// with printed numbers, and the only coloured ball is the dark wine-red cue
// (биток). The videos stay hidden inside until the break reveals them.
const FACES = {
  object:
    "radial-gradient(circle at 32% 28%, #ffffff, #f4eede 55%, #c8bda4 92%)",
  cue: "radial-gradient(circle at 32% 28%, #c25a63, #8e2434 52%, #4e1220 92%)",
};

export function Billiard({ nav }: { nav: ReturnType<typeof useNavigation> }) {
  const { push, page, back } = nav;
  const [phase, setPhase] = useState<Phase>("idle");
  const [revealed, setRevealed] = useState(false);
  const [aim, setAim] = useState({ rot: 0, pull: 0 });
  const [striking, setStriking] = useState(false);
  const [shake, setShake] = useState(false);
  const [geom, setGeom] = useState<Geometry | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const felt = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const geomRef = useRef<Geometry | null>(null);
  const ballsRef = useRef<Ball[]>([]);
  const ballEls = useRef<(HTMLButtonElement | null)[]>([]);
  const dropEls = useRef<(HTMLSpanElement | null)[]>([]);
  const shadowEls = useRef<(HTMLSpanElement | null)[]>([]);
  const videoEls = useRef<(HTMLVideoElement | null)[]>([]);
  const raf = useRef(0);
  const last = useRef(0);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const flight = useRef({
    t: 0,
    power: 0,
    impacted: false,
    launched: false,
    dx: 0,
    dy: -1,
  });
  const polish = useRef(0);
  const phaseRef = useRef<Phase>("idle");
  const drawn = useRef<{ x: number; y: number; z: number }[]>([]);
  const videoWaves = useRef<number[]>([]);
  const selected =
    page === "note" ? "note" : entries.find((item) => item.id === page);

  // Only refs inside — stable identities the effects can depend on.
  const measure = useCallback(() => {
    const box = felt.current?.getBoundingClientRect();
    if (!box || box.width < 60 || box.height < 60) return null;
    const next: Geometry = {
      w: box.width,
      h: box.height,
      r: Math.max(14, Math.min(Math.min(box.width / 11, box.height / 15), 40)),
      cx: box.width / 2,
      apexY: box.height * 0.56,
      cueY: box.height * 0.82,
    };
    geomRef.current = next;
    return next;
  }, []);

  const draw = useCallback(() => {
    ballsRef.current.forEach((b, i) => {
      const el = ballEls.current[i];
      if (!el) return;
      const prev = drawn.current[i];
      // A ball that has not moved needs no style writes at all — the
      // settled table costs the main thread nothing.
      if (prev && prev.x === b.x && prev.y === b.y && prev.z === b.z) return;
      drawn.current[i] = { x: b.x, y: b.y, z: b.z };
      el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px, 0)`;
      el.style.zIndex = String(20 + Math.round(b.z / 8));
      const drop = dropEls.current[i];
      if (drop)
        drop.style.transform = `translateY(${(-b.z * 0.55).toFixed(1)}px) scale(${(1 + b.z / 1500).toFixed(3)})`;
      const shadow = shadowEls.current[i];
      if (shadow) {
        shadow.style.transform = `scale(${(1 + b.z / 1300).toFixed(3)})`;
        shadow.style.opacity = String(Math.max(0.16, 0.75 - b.z / 900));
      }
    });
  }, []);

  const stopVideoWaves = useCallback(() => {
    for (const id of videoWaves.current) window.clearTimeout(id);
    videoWaves.current = [];
  }, []);

  useLayoutEffect(() => {
    const next = measure();
    if (!next) return;
    ballsRef.current = createBalls(entries.map((entry) => entry.id));
    rack(ballsRef.current, next);
    drawn.current = [];
    setGeom(next);
    setBalls(ballsRef.current);
    const onResize = () => {
      const updated = measure();
      if (!updated) return;
      setGeom(updated);
      if (phaseRef.current === "idle") rack(ballsRef.current, updated);
      else
        for (const b of ballsRef.current) {
          b.x = Math.min(Math.max(b.x, b.r), updated.w - b.r);
          b.y = Math.min(Math.max(b.y, b.r), updated.h - b.r);
        }
      draw();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure, draw]);

  // Park the balls where the rack left them as soon as their elements mount.
  useLayoutEffect(() => {
    if (balls.length) draw();
  }, [balls, draw]);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      stopVideoWaves();
    },
    [stopVideoWaves],
  );

  useLayoutEffect(() => {
    if (selected) dialog.current?.showModal();
    else dialog.current?.close();
  }, [selected]);

  // One voice at a time: the table hushes while a кружок plays in the dialog.
  useLayoutEffect(() => {
    if (selected) {
      for (const video of videoEls.current) video?.pause();
    } else if (phaseRef.current !== "idle") {
      for (const video of videoEls.current) void video?.play().catch(() => {});
    }
  }, [selected]);

  function startVideos() {
    // Sixteen decoders, network fetches and audio streams launching on the
    // very same frame is what froze the break; start them in small waves.
    const videos = videoEls.current.filter(
      (video): video is HTMLVideoElement => video !== null,
    );
    stopVideoWaves();
    let wave = 0;
    const launch = () => {
      const batch = videos.slice(wave * 4, wave * 4 + 4);
      wave += 1;
      for (const video of batch) {
        video.play().catch(() => {
          // A browser may refuse unsimulated autoplay for the whole swarm;
          // keep the break visible and retry silently.
          video.muted = true;
          void video.play().catch(() => {});
        });
      }
      if (wave * 4 < videos.length)
        videoWaves.current.push(window.setTimeout(launch, 90));
    };
    launch();
  }

  function frame(now: number) {
    const g = geomRef.current;
    if (!g) return;
    const dt = Math.min((now - last.current) / 1000, 0.034);
    last.current = now;
    const f = flight.current;
    f.t += dt;
    const cue = ballsRef.current[ballsRef.current.length - 1];
    if (!f.impacted) {
      if (!f.launched) {
        // The stick tip must land first (the lunge animation peaks around
        // this moment); only then does the ball fly. Its speed is derived
        // from the distance to the rack so the run always takes a readable
        // ~0.2–0.4 s instead of teleporting in two frames.
        if (f.t >= 0.13) {
          f.launched = true;
          const dist = Math.hypot(cue.x - g.cx, cue.y - g.apexY);
          // Slow enough that the run across the felt is always readable:
          // roughly half a second of visible travel before the smash.
          const speed = Math.min(
            1200,
            Math.max(200, dist / (0.55 - f.power * 0.25)),
          );
          cue.vx = f.dx * speed;
          cue.vy = f.dy * speed;
          cue.asleep = false;
          cue.rest = 0;
        }
      } else {
        // Contact with the apex ends the stroke in a smash; a cue that rolls
        // to rest without finding the rack wakes Данил anyway.
        const near = Math.hypot(cue.x - g.cx, cue.y - g.apexY) <= g.r * 2.15;
        const arriving =
          Math.hypot(
            cue.x + cue.vx * dt - g.cx,
            cue.y + cue.vy * dt - g.apexY,
          ) <=
          g.r * 2.15;
        if (near || arriving || cue.asleep || f.t > 6) {
          f.impacted = true;
          const contact = near || arriving;
          const ix = contact ? cue.vx : 0;
          const iy = contact ? cue.vy : -1;
          const il = Math.hypot(ix, iy) || 1;
          breakRack(
            ballsRef.current,
            contact ? { x: cue.x, y: cue.y } : { x: g.cx, y: g.apexY },
            f.power,
          );
          deflectCue(cue, ix / il, iy / il);
          startVideos();
          // The smash is what turns solid billiard balls into Данил-кружки.
          setRevealed(true);
          setShake(true);
          window.setTimeout(() => setShake(false), 340);
        }
      }
    }
    simulate(ballsRef.current, g, dt);
    if (f.t > 7.5)
      for (const b of ballsRef.current)
        if (b.z === 0) {
          b.asleep = true;
          b.vx = 0;
          b.vy = 0;
        }
    draw();
    if (ballsRef.current.every((b) => b.asleep)) {
      // Keep simulating a few extra frames so the quiet separation pass can
      // un-overlap the resting pile before we declare it settled.
      if (++polish.current > 24) {
        phaseRef.current = "settled";
        setPhase("settled");
        return;
      }
    } else {
      polish.current = 0;
    }
    raf.current = requestAnimationFrame(frame);
  }

  function strike(dx: number, dy: number, power: number) {
    if (phaseRef.current !== "idle" || !geomRef.current) return;
    play("click");
    setStriking(true);
    window.setTimeout(() => setStriking(false), 320);
    // The launch itself waits for the stick lunge inside the frame loop.
    flight.current = { t: 0, power, impacted: false, launched: false, dx, dy };
    polish.current = 0;
    phaseRef.current = "flight";
    setPhase("flight");
    dragStart.current = null;
    setAim({ rot: 0, pull: 0 });
    cancelAnimationFrame(raf.current);
    last.current = performance.now();
    raf.current = requestAnimationFrame(frame);
  }

  // Slingshot stroke: pull anywhere around the cue ball; the strike flies the
  // opposite way with power from the pull length.
  function cueDown(event: PointerEvent<HTMLButtonElement>) {
    if (phaseRef.current !== "idle" || !event.isPrimary) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { x: event.clientX, y: event.clientY };
  }
  function cueMove(event: PointerEvent<HTMLButtonElement>) {
    if (!dragStart.current) return;
    const dx = event.clientX - dragStart.current.x;
    const dy = event.clientY - dragStart.current.y;
    const len = Math.hypot(dx, dy);
    setAim({
      rot: len > 4 ? (Math.atan2(dy, dx) * 180) / Math.PI - 90 : 0,
      pull: Math.min(len, 80) / 80,
    });
  }
  function cueUp(event: PointerEvent<HTMLButtonElement>) {
    if (!dragStart.current || !event.isPrimary) return;
    const dx = event.clientX - dragStart.current.x;
    const dy = event.clientY - dragStart.current.y;
    const len = Math.hypot(dx, dy);
    dragStart.current = null;
    const g = geomRef.current;
    if (!g) return;
    setAim({ rot: 0, pull: 0 });
    if (len < 8) {
      // A plain tap is a quick shot straight at the rack.
      const cue = ballsRef.current[ballsRef.current.length - 1];
      const tx = g.cx - cue.x;
      const ty = g.apexY - cue.y;
      const tl = Math.hypot(tx, ty) || 1;
      strike(tx / tl, ty / tl, 0.8);
      return;
    }
    strike(-dx / len, -dy / len, Math.max(0.15, Math.min(len, 80) / 80));
  }
  function cueCancel() {
    dragStart.current = null;
    setAim({ rot: 0, pull: 0 });
  }

  // Direction from the cue ball to the rack apex, for taps and keyboard.
  function rackAim(): [number, number, number] {
    const g = geomRef.current;
    const cue = ballsRef.current[ballsRef.current.length - 1];
    if (!g || !cue) return [0, -1, 0.85];
    const tx = g.cx - cue.x;
    const ty = g.apexY - cue.y;
    const tl = Math.hypot(tx, ty) || 1;
    return [tx / tl, ty / tl, 0.85];
  }

  function rerack() {
    cancelAnimationFrame(raf.current);
    stopVideoWaves();
    const g = geomRef.current;
    if (g) rack(ballsRef.current, g);
    for (const video of videoEls.current) {
      if (!video) continue;
      video.pause();
      video.muted = false;
      video.currentTime = 0;
    }
    phaseRef.current = "idle";
    setPhase("idle");
    setRevealed(false);
    cueCancel();
    drawn.current = [];
    draw();
  }

  function startClip(video: HTMLVideoElement | null) {
    if (video) void video.play().catch(() => {});
  }

  return (
    <section
      className={styles.page}
      aria-label="Бильярдный стол"
      data-phase={phase}
      data-revealed={revealed}
    >
      <header>
        <button type="button" onClick={back} aria-label="Назад">
          ‹
        </button>
        <h1>Спи спокойно</h1>
        <button
          type="button"
          className={styles.noteButton}
          onClick={() => push("note")}
          aria-label="Прочитать записку"
        >
          <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
            <path fill="#ffe2aa" d="M5 3H31V24L22 33H5Z" />
            <path fill="#c59859" d="M22 33V24H31Z" />
            <path
              d="M10 10H26M10 15H24M10 20H19"
              stroke="#71503b"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </header>
      <div className={styles.stage}>
        <div className={styles.frame} data-shake={shake}>
          <div className={styles.felt} ref={felt}>
            {geom && (
              <div className={styles.balls} data-phase={phase}>
                {balls.map((ball, i) => (
                  <button
                    type="button"
                    key={ball.id}
                    ref={(el) => {
                      ballEls.current[i] = el;
                    }}
                    className={styles.ball}
                    data-cue={ball.cue}
                    disabled={phase !== "settled"}
                    style={
                      {
                        "--ring": ball.cue ? "#9c2f40" : "#f4eedd",
                        "--face": ball.cue ? FACES.cue : FACES.object,
                        width: geom.r * 2,
                        height: geom.r * 2,
                        fontSize: geom.r * 0.62,
                      } as CSSProperties
                    }
                    aria-label={`Кружок ${ball.num} от ${entries[i].date}`}
                    onClick={() => {
                      play("click");
                      push(ball.id);
                    }}
                  >
                    <span
                      className={styles.shadow}
                      ref={(el) => {
                        shadowEls.current[i] = el;
                      }}
                      aria-hidden="true"
                    />
                    <span
                      className={styles.drop}
                      ref={(el) => {
                        dropEls.current[i] = el;
                      }}
                      aria-hidden="true"
                    >
                      <video
                        ref={(el) => {
                          videoEls.current[i] = el;
                        }}
                        src={mediaUrl(entries[i].video)}
                        poster={mediaUrl(entries[i].poster)}
                        loop
                        playsInline
                        preload="metadata"
                      >
                        <track kind="captions" />
                      </video>
                      <span className={styles.num}>{ball.num}</span>
                      <span className={styles.gloss} />
                    </span>
                  </button>
                ))}
              </div>
            )}
            {geom && (phase === "idle" || phase === "flight") && (
              <button
                type="button"
                className={`${styles.cue} ${striking ? styles.striking : ""}`}
                aria-label="Ударить по кию — разбудить Данила"
                style={{
                  left: geom.cx,
                  top: geom.cueY,
                  width: geom.r * 4.4,
                  height: geom.r * 4.4,
                }}
                onPointerDown={cueDown}
                onPointerMove={cueMove}
                onPointerUp={cueUp}
                onPointerCancel={cueCancel}
                onLostPointerCapture={cueCancel}
                onKeyDown={(event) => {
                  if (
                    !event.repeat &&
                    (event.key === " " || event.key === "Enter")
                  ) {
                    event.preventDefault();
                    const [dx, dy, power] = rackAim();
                    strike(dx, dy, power);
                  }
                }}
              >
                <span
                  className={styles.stickWrap}
                  aria-hidden="true"
                  style={{
                    height: Math.min(geom.h * 0.22, 140),
                    transform: `rotate(${aim.rot}deg) translateY(${aim.pull * 46}px)`,
                    transition: dragStart.current
                      ? "none"
                      : "transform 90ms ease-out",
                  }}
                >
                  <span className={styles.lunge}>
                    <span className={styles.stick} />
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
      <div className={styles.bar}>
        {phase === "idle" && (
          <p className={styles.hint}>
            Тяни кий в любую сторону и отпускай — разбуди Данила
          </p>
        )}
        {phase === "flight" && <p className={styles.hint}>Шары летят…</p>}
        {phase === "settled" && (
          <>
            <p className={styles.hint}>Нажми на шар — посмотришь сон Данила</p>
            <button type="button" className={styles.again} onClick={rerack}>
              Ещё раз
            </button>
          </>
        )}
      </div>
      <dialog
        ref={dialog}
        onCancel={(event) => {
          event.preventDefault();
          back();
        }}
        className={selected === "note" ? styles.note : styles.clip}
        aria-label={selected === "note" ? "Записка" : "Воспоминание"}
      >
        {selected === "note" ? (
          <article>
            <p>
              Дань, мы перерыли все переписки, чтобы собрать твои лучшие фотки.
            </p>
            <p>
              Оказалось, что 90% нашего архива — это кружки, в которых ты лежишь
              в кровати.
            </p>
          </article>
        ) : (
          selected && (
            <>
              <button
                type="button"
                className={styles.dismiss}
                aria-label="Закрыть кружок"
                onClick={back}
              />
              <div
                className={styles.play}
                style={{
                  backgroundImage: `url(${mediaUrl(selected.poster)})`,
                }}
              >
                <video
                  key={selected.id}
                  ref={startClip}
                  src={mediaUrl(selected.video)}
                  poster={mediaUrl(selected.poster)}
                  loop
                  playsInline
                >
                  <track kind="captions" />
                </video>
              </div>
            </>
          )
        )}
        {selected === "note" && (
          <button type="button" onClick={back}>
            Закрыть
          </button>
        )}
      </dialog>
    </section>
  );
}

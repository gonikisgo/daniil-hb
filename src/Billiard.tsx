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
import { clack } from "./billiardSound";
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

export function Billiard({ nav }: { nav: ReturnType<typeof useNavigation> }) {
  const { push, page, back } = nav;
  const [phase, setPhase] = useState<Phase>("idle");
  const [revealed, setRevealed] = useState(false);
  const [pull, setPull] = useState(0);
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
  const audio = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const last = useRef(0);
  const dragStart = useRef<{ id: number; y: number } | null>(null);
  const flight = useRef({
    t: 0,
    power: 0,
    impacted: false,
    launched: false,
    after: 0,
  });

  const phaseRef = useRef<Phase>("idle");
  const drawn = useRef<{ x: number; y: number; z: number }[]>([]);
  const selected =
    page === "note" ? "note" : entries.find((item) => item.id === page);

  // Only refs inside — stable identities the effects can depend on.
  const measure = useCallback(() => {
    const box = felt.current?.getBoundingClientRect();
    if (!box || box.width < 60 || box.height < 60) return null;
    const next: Geometry = {
      w: box.width,
      h: box.height,
      r: Math.max(
        14,
        Math.min(Math.min(box.width / 11.6, box.height / 17.8), 40),
      ),
      cx: box.width / 2,
      apexY: box.height * 0.55,
      cueY: box.height * 0.75,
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
      el.style.setProperty(
        "--position",
        `translate3d(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px, 0)`,
      );
      el.style.zIndex = String(20 + Math.round(b.z / 8));
      const drop = dropEls.current[i];
      if (drop)
        drop.style.setProperty(
          "--lift",
          `translateY(${(-b.z * 0.55).toFixed(1)}px) scale(${(1 + b.z / 1500).toFixed(3)})`,
        );
      const shadow = shadowEls.current[i];
      if (shadow) {
        shadow.style.transform = `scale(${(1 + b.z / 1300).toFixed(3)})`;
        shadow.style.opacity = String(Math.max(0.16, 0.75 - b.z / 900));
      }
    });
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
      drawn.current = [];
      if (phaseRef.current === "idle") rack(ballsRef.current, updated);
      else
        for (const b of ballsRef.current) {
          b.x = Math.min(Math.max(b.x, b.r), updated.w - b.r);
          b.y = Math.min(Math.max(b.y, b.r), updated.h - b.r);
        }
      draw();
    };
    const observer = new ResizeObserver(onResize);
    if (felt.current) observer.observe(felt.current);
    return () => observer.disconnect();
  }, [measure, draw]);

  // Park the balls where the rack left them as soon as their elements mount.
  useLayoutEffect(() => {
    if (balls.length) draw();
  }, [balls, draw]);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      void audio.current?.close();
    },
    [],
  );

  useLayoutEffect(() => {
    if (selected) dialog.current?.showModal();
    else dialog.current?.close();
  }, [selected]);

  function step(g: Geometry, dt: number) {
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
          cue.vx = 0;
          cue.vy = -speed;
          clack(audio.current, f.power, false);
          cue.asleep = false;
          cue.rest = 0;
        }
      } else {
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

          clack(audio.current, f.power, true);
          setRevealed(true);
          setShake(true);
          window.setTimeout(() => setShake(false), 340);
        }
      }
    }
    simulate(ballsRef.current, g, dt);
    if (f.impacted) {
      f.after += dt;
      if (f.after >= 1.85) {
        phaseRef.current = "settled";
        setPhase("settled");
      }
    }
  }

  function frame(now: number) {
    const g = geomRef.current;
    if (!g || phaseRef.current !== "flight") return;
    // Catch up on slow frames without taking a large physics step. Limit
    // catch-up after a background tab resumes to one shot.
    const elapsed = Math.max(0, Math.min(10, (now - last.current) / 1000));
    last.current = now;
    for (
      let left = elapsed;
      left > 1e-8 && phaseRef.current === "flight";
      left -= 1 / 60
    ) {
      step(g, Math.min(1 / 60, left));
    }
    draw();
    if (phaseRef.current === "flight")
      raf.current = requestAnimationFrame(frame);
  }

  function strike(power: number) {
    if (phaseRef.current !== "idle" || !geomRef.current) return;
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume().catch(() => {});
    } catch {
      /* Audio may be unavailable in an embedded browser. */
    }
    setStriking(true);
    window.setTimeout(() => setStriking(false), 320);
    flight.current = {
      t: 0,
      power,
      impacted: false,
      launched: false,
      after: 0,
    };
    phaseRef.current = "flight";
    setPhase("flight");
    last.current = performance.now();
    raf.current = requestAnimationFrame(frame);
  }

  function cueDown(event: PointerEvent<HTMLButtonElement>) {
    if (phaseRef.current !== "idle" || !event.isPrimary || event.button !== 0)
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { id: event.pointerId, y: event.clientY };
  }
  function strength(y: number) {
    const distance = Math.max(0, y - (dragStart.current?.y ?? y));
    return Math.min(
      1,
      distance / Math.min(76, (geomRef.current?.h ?? 500) * 0.14),
    );
  }
  function cueMove(event: PointerEvent<HTMLButtonElement>) {
    if (dragStart.current?.id === event.pointerId)
      setPull(strength(event.clientY));
  }
  function cueUp(event: PointerEvent<HTMLButtonElement>) {
    if (dragStart.current?.id !== event.pointerId) return;
    const power = strength(event.clientY);
    cueCancel();
    if (power >= 0.25) strike(power);
  }
  function cueCancel() {
    dragStart.current = null;
    setPull(0);
  }

  function rerack() {
    cancelAnimationFrame(raf.current);

    const g = geomRef.current;
    if (g) rack(ballsRef.current, g);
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
      data-pulling={pull > 0}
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
            <div className={styles.pockets} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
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
                        "--col": i % 4,
                        "--row": Math.floor(i / 4),
                        "--diameter":
                          Math.min(
                            (geom.w - 20) / 4 - 10,
                            (geom.h - 28) / 4 - 26,
                            88,
                          ) + "px",
                        "--size": geom.r * 2 + "px",
                      } as CSSProperties
                    }
                    aria-label={`Кружок ${ball.num} от ${entries[i].date}`}
                    onClick={() => push(ball.id)}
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
                      <img
                        data-dim={[1, 5, 8, 14].includes(ball.id)}
                        src={mediaUrl(entries[i].poster)}
                        alt=""
                        draggable={false}
                      />
                      <span className={styles.gloss} />
                    </span>
                    <span className={styles.date}>{entries[i].date}</span>
                  </button>
                ))}
              </div>
            )}
            {geom && (phase === "idle" || phase === "flight") && (
              <button
                type="button"
                className={`${styles.cue} ${striking ? styles.striking : ""}`}
                aria-label="Ударить по кию — потяни вниз и отпусти"
                style={
                  {
                    left: geom.cx,
                    top: geom.cueY - geom.r * 1.35,
                    width: Math.max(108, geom.r * 4.4),
                    height: geom.h - geom.cueY + geom.r * 1.35,
                    "--tip": geom.r * 2.35 + 6 + "px",
                    "--pull": pull * geom.h * 0.095 + "px",
                  } as CSSProperties
                }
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
                    strike(0.85);
                  }
                }}
              >
                <span className={styles.stickWrap} aria-hidden="true">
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
          <>
            <div className={styles.meter} aria-hidden="true">
              <i style={{ transform: `scaleX(${pull})` }} />
            </div>
            <p className={styles.hint}>
              {pull >= 0.25 ? "Отпускай!" : "Потяни кий вниз и отпусти"}
            </p>
          </>
        )}
        {phase === "flight" && <p className={styles.hint}>Даня, подъём!</p>}
        {phase === "settled" && (
          <button type="button" className={styles.again} onClick={rerack}>
            Ещё раз
          </button>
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

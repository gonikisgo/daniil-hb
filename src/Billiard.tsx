import {
  type CSSProperties,
  type PointerEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import styles from "./Billiard.module.css";
import { clack } from "./billiardSound";
import { guide, rack, shoot, step, width } from "./billiards";
import type { world } from "./billiardWorld";
import { mediaUrl } from "./mediaUrl";
import { markCompleted, type useNavigation } from "./navigation";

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

type Phase = "idle" | "flight" | "blackout" | "settled";
const photos = entries.map((e) => mediaUrl(e.poster));
function startClip(video: HTMLVideoElement | null) {
  if (video) void video.play().catch(() => {});
}

export function Billiard({ nav }: { nav: ReturnType<typeof useNavigation> }) {
  const { push, page, back } = nav;
  const selected =
    page === "note" ? "note" : entries.find((e) => e.id === page);
  const dialog = useRef<HTMLDialogElement>(null);
  const felt = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const preview = useRef<SVGPolylineElement>(null);
  const stick = useRef<HTMLSpanElement>(null);
  const faces = useRef<(HTMLButtonElement | null)[]>([]);
  const table = useRef(rack(560));
  const [height, setHeight] = useState(560);
  const [phase, setPhase] = useState<Phase>("idle");
  const [impacted, setImpacted] = useState(false);
  const [ready, setReady] = useState(false);
  const [pull, setPull] = useState(0);
  const [drinks, setDrinks] = useState(0);
  const [smoke, setSmoke] = useState(false);
  const [line, setLine] = useState("");
  const [fallen, setFallen] = useState(false);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    at: number;
    angle: number;
  } | null>(null);
  const sound = useRef<AudioContext | null>(null);
  const redraw = useRef<() => void>(() => {});
  const launch = useRef<() => void>(() => {});
  const reset = useRef<() => void>(() => {});
  const mode = useRef<Phase>("idle");
  const beer = useRef(0);
  useLayoutEffect(() => {
    if (selected) dialog.current?.showModal();
    else dialog.current?.close();
  }, [selected]);
  useLayoutEffect(() => {
    const node = felt.current;
    if (!node || phase === "flight" || phase === "blackout") return;
    function measure() {
      if (
        !node?.clientWidth ||
        !node.clientHeight ||
        mode.current === "flight" ||
        mode.current === "blackout"
      )
        return;
      setHeight(Math.round((width * node.clientHeight) / node.clientWidth));
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, [phase]);
  useLayoutEffect(
    () => () => {
      void sound.current?.close();
    },
    [],
  );
  useLayoutEffect(() => {
    const screen = canvas.current;
    if (!screen) return;
    const h = height;
    setReady(false);
    drag.current = null;
    setPull(0);
    let t = rack(h);
    table.current = t;
    let view: ReturnType<typeof world> = null;
    let stopped = false,
      frame = 0,
      last = 0,
      shot = 0,
      dark = 0,
      noise = 0,
      launched = false;
    function change(p: Phase) {
      mode.current = p;
      setPhase(p);
    }
    function paint(now: number) {
      const current = mode.current;
      const idle = current === "idle",
        grid = current === "settled";
      const aim = drag.current;
      if (aim && idle) {
        const wobble =
          beer.current * 0.048 +
          Math.min(0.055, Math.max(0, now - aim.at - 3000) * 0.000015);
        t.angle = aim.angle + wobble * Math.sin(now * 0.006);
      }
      if (preview.current && idle)
        preview.current.setAttribute(
          "points",
          guide(t)
            .map((p) => p.x + "," + p.y)
            .join(" "),
        );
      if (stick.current)
        stick.current.style.transform =
          "rotate(" +
          t.angle +
          "rad) translateY(" +
          (t.r + 4 + t.power * 44) +
          "px)";
      if (!view && !grid) {
        t.balls.forEach((b, i) => {
          const el = faces.current[i];
          if (!el) return;
          el.style.setProperty("--x", (b.x / width) * 100 + "%");
          el.style.setProperty("--y", (b.y / h) * 100 + "%");
          el.style.setProperty("--roll", b.spin + "rad");
          el.style.setProperty("--visible", b.sunk ? "0" : "1");
        });
      }
      const elapsed = (now - shot) / 1000;
      const swing =
        shot && t.power > 0.9
          ? Math.sin(elapsed * 8) * 170 * Math.exp(-elapsed * 0.95)
          : 0;
      view?.draw(
        t,
        idle || (current === "flight" && elapsed < 0.15),
        grid,
        idle ? t.power : Math.max(0, 1 - elapsed / 0.105) * t.power,
        swing,
        grid ? Math.min(1, (now - dark - 580) / 620) : 0,
      );
    }
    function queue() {
      if (!frame && !stopped) frame = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      frame = 0;
      const time = mode.current;
      if (time === "flight") {
        if (!launched && now - shot >= 105) {
          launched = true;
          shoot(t);
          clack(sound.current, t.power, false);
          last = now;
        }
        if (launched) {
          const hit = t.hit;
          const sunk = t.balls.filter((b) => b.sunk).length;
          let impact = 0;
          for (let dt = Math.min(2, (now - last) / 1000); dt > 0; dt -= 1 / 180)
            impact = Math.max(impact, step(t, Math.min(dt, 1 / 180)));
          last = now;
          if (impact > 40 && now - noise > 65) {
            clack(sound.current, Math.min(1, impact / 1300), !hit && t.hit);
            noise = now;
          }
          if (!hit && t.hit) {
            markCompleted("sleep");
            setImpacted(true);
            setLine(
              t.power < 0.33 ? "Ты его даже не разбудил" : "Даня, подъём!",
            );
          }
          if (t.balls.filter((b) => b.sunk).length > sunk)
            setLine(t.balls[15].sunk ? "Сам лёг" : "Одного потеряли");
          if (t.balls.every((b) => !b.vx && !b.vy)) {
            if (t.hit) {
              dark = now;
              change("blackout");
            } else {
              setLine(
                t.balls[15].sunk
                  ? "Сам лёг. Ещё раз?"
                  : "Мимо. Попробуй ещё раз",
              );
              t = rack(h);
              table.current = t;
              change("idle");
            }
          }
        }
      } else if (time === "blackout" && now - dark >= 580) change("settled");
      paint(now);
      if (
        mode.current === "flight" ||
        mode.current === "blackout" ||
        (time === "flight" && mode.current === "idle") ||
        (mode.current === "idle" && drag.current) ||
        (mode.current === "settled" && now - dark < 1250)
      )
        queue();
    }
    redraw.current = queue;
    launch.current = () => {
      if (mode.current !== "idle") return;
      try {
        sound.current ??= new AudioContext();
        void sound.current.resume().catch(() => {});
      } catch {}
      shot = performance.now();
      launched = false;
      if (t.power > 0.9) setFallen(true);
      setLine("");
      change("flight");
      queue();
    };
    reset.current = () => {
      t = rack(h);
      table.current = t;
      shot = 0;
      setFallen(false);
      setImpacted(false);
      setLine("");
      change("idle");
      queue();
    };
    void import("./billiardWorld")
      .then(({ world }) => {
        if (stopped) return;
        view = world(screen, t, photos, queue);
        if (view) {
          paint(performance.now());
          setReady(true);
        }
      })
      .catch(() => {
        if (!stopped) {
          view?.dispose();
          view = null;
          setReady(false);
          queue();
        }
      });
    queue();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      view?.dispose();
    };
  }, [height]);
  function move(e: PointerEvent<HTMLButtonElement>) {
    const a = drag.current;
    if (!a || a.id !== e.pointerId) return;
    const t = table.current;
    a.angle = Math.max(-1.28, Math.min(1.28, (a.x - e.clientX) / 92));
    t.angle =
      a.angle + beer.current * 0.048 * Math.sin(performance.now() * 0.006);
    t.power = Math.min(
      1,
      Math.max(
        0,
        (e.clientY - a.y) /
          Math.min(76, (felt.current?.clientHeight ?? 500) * 0.15),
      ),
    );
    setPull(t.power);
  }
  function cancel() {
    if (!drag.current) return;
    drag.current = null;
    table.current.power = 0;
    table.current.angle = 0;
    redraw.current();
    setPull(0);
  }
  function release(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.id !== e.pointerId) return;
    if (table.current.power < 0.2) {
      cancel();
      return;
    }
    drag.current = null;
    setPull(0);
    launch.current();
  }
  return (
    <section
      className={styles.page}
      aria-label="Бильярдный стол"
      data-phase={phase}
      data-pulling={pull > 0}
      data-revealed={impacted}
      data-ready={ready}
    >
      <header>
        <button
          type="button"
          className={styles.back}
          onClick={back}
          aria-label="Назад"
        >
          ‹
        </button>
        <h1>Спи спокойно</h1>
        <button
          type="button"
          className={styles.noteButton}
          onClick={() => push("note")}
          aria-label="Прочитать записку"
        >
          <i>Дане</i>
        </button>
      </header>
      <div className={styles.frame}>
        <div
          className={styles.felt}
          ref={felt}
          style={
            { "--size": (table.current.r * 200) / width + "%" } as CSSProperties
          }
        >
          <canvas ref={canvas} />
          <div className={styles.pockets} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          {entries.map((item, i) => (
            <button
              type="button"
              key={item.id}
              ref={(el) => {
                faces.current[i] = el;
              }}
              className={styles.ball}
              data-cue={i === 15}
              disabled={phase !== "settled"}
              style={
                { "--col": i % 4, "--row": Math.floor(i / 4) } as CSSProperties
              }
              aria-label={`Кружок ${i + 1} от ${item.date}`}
              onClick={() => push(item.id)}
            >
              <img
                src={photos[i]}
                data-dim={[1, 5, 8, 14].includes(item.id)}
                alt=""
                draggable={false}
              />
              <span>{item.date}</span>
            </button>
          ))}
          {phase === "idle" && (
            <>
              <svg
                className={styles.guide}
                viewBox={`0 0 340 ${height}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polyline
                  ref={preview}
                  fill="none"
                  stroke="#fff3cd"
                  strokeWidth="2"
                  strokeDasharray="4 6"
                />
              </svg>
              <button
                type="button"
                className={styles.cue}
                aria-label="Ударить по кию — тяни вниз и в стороны"
                onPointerDown={(e) => {
                  if (!e.isPrimary || e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  redraw.current();
                  drag.current = {
                    id: e.pointerId,
                    x: e.clientX,
                    y: e.clientY,
                    angle: 0,
                    at: performance.now(),
                  };
                }}
                onPointerMove={move}
                onPointerUp={release}
                onPointerCancel={cancel}
                onLostPointerCapture={cancel}
                onKeyDown={(e) => {
                  if (!e.repeat && (e.key === " " || e.key === "Enter")) {
                    e.preventDefault();
                    table.current.power = 0.8;
                    launch.current();
                  }
                }}
              >
                <span ref={stick} />
              </button>
              {pull > 0 && (
                <div className={styles.meter}>
                  <i style={{ transform: `scaleY(${pull})` }} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <footer>
        <button
          type="button"
          className={styles.beer}
          aria-label="Отпить пива"
          data-fallen={fallen}
          disabled={phase !== "idle"}
          onClick={() => {
            beer.current = (drinks + 1) % 4;
            setDrinks(beer.current);
            setFallen(false);
            setLine(
              [
                "Водичка. Руки снова слушаются",
                "За здоровье Дани!",
                "Стол слегка плывёт",
                "Кто двигает стол?",
              ][beer.current],
            );
          }}
        >
          <i>24</i>
        </button>
        {phase === "settled" ? (
          <button
            type="button"
            className={styles.again}
            onClick={() => reset.current()}
          >
            Ещё раз
          </button>
        ) : (
          <p>
            {pull > 0
              ? pull < 0.2
                ? "Потяни сильнее"
                : "Отпусти для удара"
              : line || (phase === "idle" ? "Тяни вниз, целься в стороны" : "")}
          </p>
        )}
        <button
          type="button"
          aria-label="Пачка сигарет"
          className={styles.pack}
          aria-pressed={smoke}
          onClick={() => {
            setSmoke(!smoke);
            setLine(smoke ? "Перекур окончен" : "Даня вышел на перекур");
          }}
        >
          <i>ПЕРЕКУР</i>
        </button>
      </footer>
      <div className={styles.shade} />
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

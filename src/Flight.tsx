import { type CSSProperties, useEffect, useRef, useState } from "react";
import { paintBars } from "./bars";
import styles from "./Flight.module.css";
import { engine } from "./flightSound";
import { mediaUrl } from "./mediaUrl";
import type { useNavigation } from "./navigation";
import xp from "./SpamAds.module.css";
import { play } from "./sounds";

const boundary = [
  [0, 0],
  [24, 0],
  [44, 0],
  [70, 0],
  [100, 0],
  [100, 29],
  [100, 52],
  [100, 79],
  [100, 100],
  [73, 100],
  [42, 100],
  [18, 100],
  [0, 100],
  [0, 67],
  [0, 36],
];
const shards = boundary.map(([x, y], i) => {
  const [u, v] = boundary[(i + 1) % boundary.length];
  return {
    clipPath: `polygon(50% 55%,${x}% ${y}%,${u}% ${v}%)`,
    "--dx": `${(x + u - 100) * 1.13}vw`,
    "--dy": `${(y + v - 110) * 0.87}dvh`,
    "--turn": `${(i % 2 ? 1 : -1) * (110 + i * 11)}deg`,
  } as CSSProperties;
});

const VOUCHER =
  "Подарочный ваучер «Pilotem na zkoušku 45 min» для Daniil Klimenko";

function Reply() {
  return (
    <>
      <div className={xp.titlebar}>
        Уведомление<span className={styles.fake}>×</span>
      </div>
      <div className={styles.answer}>
        <b>i</b>
        <strong>Даня, это уже реально</strong>
      </div>
    </>
  );
}

export function Flight({ nav }: { nav: ReturnType<typeof useNavigation> }) {
  const flying = nav.page === "flight";
  const [visible, setVisible] = useState(false);
  const [tools, setTools] = useState(false);
  const [muted, setMuted] = useState(false);
  const [fallback, setFallback] = useState(false);
  const audio = useRef<ReturnType<typeof engine>>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const [landed, setLanded] = useState(false);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    if (flying) return;
    void import("./flightWorld").catch(() => {});
    const id = setTimeout(
      () => {
        setVisible(true);
        play("open");
      },
      nav.progress.giftReceived ? 0 : 2000,
    );
    return () => clearTimeout(id);
  }, [flying, nav.progress.giftReceived]);
  useEffect(() => {
    if (!flying) return;
    let closed = false;
    let frame = 0;
    let view: ReturnType<typeof import("./flightWorld").flightWorld> | null =
      null;
    const start = performance.now();
    const el = canvas.current;
    void import("./flightWorld")
      .then(({ flightWorld, CUT, TOUCHDOWN, PARKED, LANDED }) => {
        if (closed || !el) return;
        view = flightWorld(el, mediaUrl("voucher/voucher.webp"));
        const scene = view;
        let last = -1;
        function render(now: number) {
          if (closed) return;
          const time = (now - start) / 1000 - 2.13;
          // Reduced motion gets two stills: the flight, then the voucher.
          const shown = reduced ? (time < 5 ? 7 : LANDED) : time;
          if (time >= 0) {
            scene.draw(shown);
            sky.current?.style.setProperty("--dive", `${scene.dive(shown)}`);
            if (last < 0) paintBars(["#07458a", "#d7e2ee"]);
            if (last < CUT && shown >= CUT) paintBars(["#b9d2ec", "#e3edf6"]);
            if (last < TOUCHDOWN && shown >= TOUCHDOWN) audio.current?.touch();
            if (last < PARKED && shown >= PARKED) audio.current?.stop();
            if (last < LANDED && shown >= LANDED) setLanded(true);
            last = shown;
          }
          frame = requestAnimationFrame(render);
        }
        frame = requestAnimationFrame(render);
      })
      .catch(() => {
        if (!closed) setFallback(true);
      });
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      view?.dispose();
    };
  }, [flying, reduced]);
  useEffect(() => {
    if (!flying) return;
    if (!audio.current) setMuted(true);
    const visibility = () => {
      const ctx = audio.current?.ctx;
      if (!ctx) return;
      if (document.hidden) void ctx.suspend().catch(() => {});
      else if (!muted) void ctx.resume().catch(() => {});
    };
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [flying, muted]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      void audio.current?.ctx.close();
      audio.current = null;
    },
    [],
  );
  function reveal() {
    if (flying) return;
    if (audio.current) return;
    play("ding");
    audio.current = engine();
    nav.push("flight");
  }
  function controls() {
    clearTimeout(timer.current);
    setTools(true);
    timer.current = window.setTimeout(() => setTools(false), 3500);
  }
  return (
    <div className={styles.layer} data-flying={flying} data-visible={visible}>
      {flying && (
        <>
          <div ref={sky} className={styles.sky} aria-hidden="true">
            <div className={styles.clouds} />
            <div className={styles.clouds} />
            <div className={styles.clouds} />
          </div>
          <div className={styles.pieces} aria-hidden="true">
            {shards.map((style) => (
              <div key={style.clipPath} style={style} className={styles.window}>
                <Reply />
              </div>
            ))}
          </div>
        </>
      )}
      {flying && fallback && (
        <>
          <img
            className={styles.fallback}
            src={mediaUrl("flight-plane.webp")}
            alt="Бело-красный самолёт"
          />
          <img
            className={styles.voucher}
            src={mediaUrl("voucher/voucher.webp")}
            alt={VOUCHER}
          />
        </>
      )}
      <canvas
        ref={canvas}
        role="img"
        aria-label={landed ? VOUCHER : "Полёт над облаками"}
      />
      {flying ? (
        <>
          <div className={styles.breaking} aria-hidden="true">
            <div className={styles.window}>
              <Reply />
            </div>
          </div>
          <button
            type="button"
            className={styles.touch}
            onClick={controls}
            aria-label="Показать управление полётом"
          />
          {tools && (
            <div className={styles.tools}>
              <button type="button" onClick={nav.back} aria-label="Назад">
                ‹
              </button>
              <button
                type="button"
                onClick={() => {
                  controls();
                  if (muted) {
                    if (!landed) audio.current ??= engine();
                    void audio.current?.ctx.resume().catch(() => {});
                  } else void audio.current?.ctx.suspend().catch(() => {});
                  setMuted(!muted);
                }}
                aria-label={muted ? "Включить звук" : "Выключить звук"}
              >
                {muted ? "🔇" : "🔊"}
              </button>
            </div>
          )}
        </>
      ) : (
        visible && (
          <div
            className={styles.window}
            role="dialog"
            aria-label="Призовая реклама"
          >
            <div className={xp.titlebar}>
              <span className={xp.title}>Ваш_выигрыш.exe</span>
              <div className={xp.winbtns}>
                <button
                  type="button"
                  className={xp.winbtn}
                  aria-label="Свернуть"
                  onClick={reveal}
                >
                  <span className={xp.minimize} />
                </button>
                <button
                  type="button"
                  className={xp.winbtn}
                  aria-label="Развернуть"
                  onClick={reveal}
                >
                  <span className={xp.maximize} />
                </button>
                <button
                  type="button"
                  className={xp.winbtn}
                  aria-label="Закрыть рекламу"
                  data-ad="flight"
                  onClick={reveal}
                >
                  <span className={xp.cross} />
                </button>
              </div>
            </div>
            <button type="button" className={styles.banner} onClick={reveal}>
              <strong>
                ВЫ ВЫИГРАЛИ
                <br />
                ПОЛЁТ НА САМОЛЁТЕ!
              </strong>
              <img src={mediaUrl("flight-plane.webp")} alt="" />
              <b>ЗАБРАТЬ ПРИЗ</b>
            </button>
          </div>
        )
      )}
    </div>
  );
}

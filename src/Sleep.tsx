import { useEffect, useRef, useState } from "react";
import { mediaUrl } from "./mediaUrl";
import styles from "./Sleep.module.css";

type Memory = { date: string; poster: string; video: string };
// Paths are relative to public/. Replace the demo by adding clips here.
const clips: Memory[] = [];
const demoDates = [
  "03.01",
  "19.01",
  "02.02",
  "14.02",
  "08.03",
  "21.03",
  "01.04",
  "15.04",
  "01.05",
  "09.05",
  "12.06",
  "30.06",
];
const entries = clips.length
  ? clips
  : demoDates.map((date) => ({ date: `${date}.2026`, poster: "", video: "" }));

export function Sleeper({
  awake = false,
  index = 0,
}: {
  awake?: boolean;
  index?: number;
}) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={styles.face}>
      <g
        transform={`rotate(${[-14, 9, -5, 18, -22, 5][index % 6]} 50 55)`}
        stroke="#261d24"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          fill="#d9c9b9"
          d="M10 45Q1 33 16 32L83 32Q99 32 91 47L91 79Q99 95 82 90Q50 96 17 90Q1 96 9 79Z"
        />
        <path
          fill="#edb58e"
          d="M21 54C6 45 12 70 23 67Q25 86 48 87Q73 87 76 67C90 68 90 44 78 54V31H21Z"
        />
        <path
          fill="#34272a"
          d="M21 60Q8 38 22 28Q16 18 34 21Q45 11 63 21Q83 19 82 41L77 57L70 38Q53 49 34 42Q22 43 21 60Z"
        />
        {awake ? (
          <>
            <circle cx="36" cy="58" r="8" fill="white" />
            <circle cx="64" cy="58" r="8" fill="white" />
            <circle cx="36" cy="58" r="2" />
            <circle cx="64" cy="58" r="2" />
          </>
        ) : (
          <path d="M29 57q6 7 13 0m15 0q6 7 13 0" fill="none" />
        )}
        <path d="M25 67h6m38 0h6" stroke="#d77d6e" strokeWidth="4" />
        <ellipse
          cx="50"
          cy="73"
          rx={awake ? 7 : 4}
          ry={awake ? 9 : 4}
          fill="#542e35"
        />
      </g>
    </svg>
  );
}

function Preview({
  item,
  index,
  awake,
}: {
  item: Memory;
  index: number;
  awake: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || !awake) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [awake]);
  if (!item.video) return <Sleeper index={index} awake={awake} />;
  return awake ? (
    <video
      ref={ref}
      muted
      playsInline
      loop
      preload="none"
      poster={mediaUrl(item.poster)}
      src={mediaUrl(item.video)}
    />
  ) : (
    <img src={mediaUrl(item.poster)} alt="" />
  );
}

export function Sleep({ back }: { back: () => void }) {
  const [awake, setAwake] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = selected === null ? null : entries[selected];
  return (
    <section className={styles.gallery} aria-label="Галерея воспоминаний">
      <header>
        <button type="button" onClick={back} aria-label="Назад">
          ‹
        </button>
        <h1>Спи спокойно</h1>
        {!clips.length && <small>Демо</small>}
      </header>
      <div className={styles.grid}>
        {entries.map((item, index) => (
          <button
            type="button"
            key={item.video || item.date}
            onClick={() => {
              setSelected(index);
              dialog.current?.showModal();
            }}
          >
            <span
              className={styles.tile}
              data-awake={awake && current === null}
            >
              <Preview
                item={item}
                index={index}
                awake={awake && current === null}
              />
            </span>
            {item.date}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={styles.wake}
        aria-pressed={awake}
        onClick={() => setAwake(!awake)}
      >
        {awake ? "Уложить обратно" : "Разбудить всех"}
      </button>
      <dialog
        ref={dialog}
        onClose={() => setSelected(null)}
        aria-label="Воспоминание"
      >
        {current && (
          <>
            {current.video ? (
              <video
                ref={(video) => {
                  if (video) void video.play().catch(() => {});
                }}
                src={mediaUrl(current.video)}
                poster={mediaUrl(current.poster)}
                playsInline
                controls
              >
                <track kind="captions" />
              </video>
            ) : (
              <span className={styles.tile} data-awake="true">
                <Sleeper index={selected ?? 0} awake />
              </span>
            )}
            <p>{current.date}</p>
          </>
        )}
        <button type="button" onClick={() => dialog.current?.close()}>
          Закрыть
        </button>
      </dialog>
    </section>
  );
}

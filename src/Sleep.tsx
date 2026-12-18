import { useLayoutEffect, useRef, useState } from "react";
import { mediaUrl } from "./mediaUrl";
import { saveScroll, type useNavigation } from "./navigation";
import styles from "./Sleep.module.css";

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
  preview: `sleep/${id}.webp`,
  poster: `sleep/${id}.jpg`,
  video: `sleep/${id}.mp4`,
}));
export function Sleep({ nav }: { nav: ReturnType<typeof useNavigation> }) {
  const { push, page, back, progress } = nav;
  const [awake, setAwake] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const selected =
    page === "note" ? "note" : entries.find((item) => item.id === page);
  const initialScroll = useRef(progress.scroll);
  useLayoutEffect(() => {
    if (grid.current) grid.current.scrollTop = initialScroll.current;
  }, []);
  useLayoutEffect(() => {
    if (selected) dialog.current?.showModal();
    else dialog.current?.close();
  }, [selected]);
  return (
    <section className={styles.gallery} aria-label="Галерея воспоминаний">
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
      <div
        ref={grid}
        className={styles.grid}
        onScroll={(event) => saveScroll(event.currentTarget.scrollTop)}
      >
        {entries.map((item) => (
          <button type="button" key={item.video} onClick={() => push(item.id)}>
            <span className={styles.tile}>
              <img
                src={mediaUrl(awake && !selected ? item.preview : item.poster)}
                alt=""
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
              <button
                type="button"
                style={{
                  backgroundImage: `url(${mediaUrl(selected.poster)})`,
                  backgroundSize: "cover",
                }}
                className={styles.play}
                aria-label="Воспроизвести или приостановить"
                onClick={(event) => {
                  const video = event.currentTarget.querySelector("video");
                  if (!video) return;
                  if (video.paused) playVideo(video);
                  else video.pause();
                }}
              >
                <video
                  key={selected.id}
                  ref={playVideo}
                  src={mediaUrl(selected.video)}
                  poster={mediaUrl(selected.poster)}
                  playsInline
                >
                  <track kind="captions" />
                </video>
              </button>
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

function playVideo(video: HTMLVideoElement | null) {
  if (video) void video.play().catch(() => {});
}

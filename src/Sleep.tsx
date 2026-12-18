import { useRef, useState } from "react";
import { mediaUrl } from "./mediaUrl";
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
  date,
  preview: `sleep/${id}.webp`,
  poster: `sleep/${id}.jpg`,
  video: `sleep/${id}.mp4`,
}));
type Memory = (typeof entries)[number];
export function Sleep({ back }: { back: () => void }) {
  const [awake, setAwake] = useState(false);
  const [selected, setSelected] = useState<Memory | "note" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  function show(value: Memory | "note") {
    setSelected(value);
    dialog.current?.showModal();
  }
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
          onClick={() => show("note")}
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
      <div className={styles.grid}>
        {entries.map((item) => (
          <button type="button" key={item.video} onClick={() => show(item)}>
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
        onClose={() => setSelected(null)}
        className={selected === "note" ? styles.note : undefined}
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
            <p>В общем, вот ты во всей красе. И почти всегда лёжа.</p>
            <footer>Назар и Никита</footer>
          </article>
        ) : (
          selected && (
            <>
              <video
                ref={(video) => {
                  if (video) void video.play().catch(() => {});
                }}
                src={mediaUrl(selected.video)}
                poster={mediaUrl(selected.poster)}
                playsInline
                controls
              >
                <track kind="captions" />
              </video>
              <p>{selected.date}</p>
            </>
          )
        )}
        <button type="button" onClick={() => dialog.current?.close()}>
          Закрыть
        </button>
      </dialog>
    </section>
  );
}

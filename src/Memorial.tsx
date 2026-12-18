import { useState } from "react";
import styles from "./Memorial.module.css";
import { mediaUrl } from "./mediaUrl";
import { Sleep } from "./Sleep";

export function Memorial() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <section inert={open} className={styles.scene} aria-label="На память">
        <div className={styles.frame}>
          <img
            src={mediaUrl("wallpaper.jpg")}
            alt="Портрет Даниила с чёрной лентой, свечами и гвоздиками"
            draggable={false}
          />
          <i className={styles.glow} />
          <i className={styles.glow} />
        </div>
        <div className={styles.menu}>
          <button
            type="button"
            aria-label="Спи спокойно"
            className={styles.sleep}
            onClick={() => setOpen(true)}
          >
            <img src={mediaUrl("sleep/icon.jpg")} alt="" />
            <i aria-hidden="true">Zzz</i>
            <span>Спи спокойно</span>
          </button>
          {[2, 3, 4, 5, 6].map((number) => (
            <button
              type="button"
              disabled
              key={number}
              className={styles.bubble}
            >
              {number}
            </button>
          ))}
        </div>
      </section>
      {open && <Sleep back={() => setOpen(false)} />}
    </>
  );
}

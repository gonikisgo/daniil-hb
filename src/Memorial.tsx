import styles from "./Memorial.module.css";
import { mediaUrl } from "./mediaUrl";

export function Memorial() {
  return (
    <section className={styles.scene} aria-label="На память">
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
        {[1, 2, 3, 4, 5, 6].map((number) => (
          <button type="button" disabled key={number} className={styles.bubble}>
            {number}
          </button>
        ))}
      </div>
    </section>
  );
}

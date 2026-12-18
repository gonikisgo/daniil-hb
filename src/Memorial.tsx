import {
  Beer,
  BookOpen,
  Flame,
  Flower2,
  Ribbon,
  ScrollText,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import styles from "./Memorial.module.css";
import { mediaUrl } from "./mediaUrl";

const stories = [
  {
    name: "Некролог",
    icon: BookOpen,
    spot: styles.book,
    text: "От нас ушёл Даня. Сказал, что на одну кружку. Прошло уже трое суток.",
  },
  {
    name: "Завещание",
    icon: ScrollText,
    spot: styles.will,
    text: "Сноуборд оставляю тому, кто спустится на нём до самого бара. Долги в баре тоже ему.",
  },
  {
    name: "Помянуть",
    icon: Beer,
    spot: styles.beer,
    text: "Бармен, два светлых. Одно мне, второе в память о Дане. Он своё уже допил.",
  },
  {
    name: "Лента",
    icon: Ribbon,
    spot: styles.ribbon,
    text: "«Ты навсегда в наших сердцах». Ниже мелким шрифтом — «И в чёрном списке таксистов».",
  },
  {
    name: "Гвоздики",
    icon: Flower2,
    spot: styles.flowers,
    text: "Назар принёс две. Никита принёс две. Даня открыл дверь и спросил, какого хуя все с цветами.",
  },
  {
    name: "Свечи",
    icon: Flame,
    spot: styles.candles,
    text: "Просили 24 свечки. В магазине спросили, на торт ли. Никита зачем-то сказал, что мы пока не решили.",
  },
];

export function Memorial() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [story, setStory] = useState(stories[0]);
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
        {stories.map(({ name, icon: Icon, spot }, index) => (
          <button
            key={name}
            type="button"
            className={`${styles.bubble} ${spot}`}
            onClick={() => {
              setStory(stories[index]);
              dialog.current?.showModal();
            }}
          >
            <span className={styles.target} aria-hidden="true" />{" "}
            <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className={styles.note}
        aria-labelledby="story-title"
      >
        <button
          className={styles.close}
          type="button"
          aria-label="Закрыть"
          onClick={() => dialog.current?.close()}
        >
          <X size={21} />
        </button>
        <story.icon size={32} strokeWidth={1.3} aria-hidden="true" />
        <h2 id="story-title">{story.name}</h2>
        <p>{story.text}</p>
      </dialog>
    </section>
  );
}

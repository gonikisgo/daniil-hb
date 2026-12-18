import { useEffect, useState } from "react";
import { mediaUrl } from "./mediaUrl";
import styles from "./SpamAds.module.css";

// Generated spam-ad photos (thumbnails under public/images/spam).
const SPAM_PHOTOS = [
  "images/spam/anna.jpg",
  "images/spam/larisa.jpg",
  "images/spam/money.jpg",
  "images/spam/car.jpg",
  "images/spam/gift.jpg",
  "images/spam/watch.jpg",
  "images/spam/roses.jpg",
  "images/spam/cocktail.jpg",
];

const AD_TEXTS = [
  "анна 3 км от вас желает поразвлечься 😏",
  "Лариса из Одессы ищет мужика с тачкой и баблом! 💰",
  "СРОЧНО! Твоя бывшая всё ещё здесь. Вернись — у неё кот и пельмени 🥟",
  "Горячие шлюхи твоего района! 200 метров от тебя, прямо сейчас 🥵",
  "Ёбать-колоть, РАСПРОДАЖА! Пивко, чипсы и wife — всё по 100 ₽!!",
  "ВНИМАНИЕ! Ты 1 000 000-й посетитель. Забери халяву: 5000 ₽ на карту 💸",
  "Твоя посылка из Китая застряла на таможне. Оплати 300 ₽ или отдашь ключи от квартиры 📦",
  "Тётя Валя зовёт в баню. Обещала веник и пивка. Приходи один 🍺",
  "ЖМИ, если хочешь трахнуть гендиректора. Бесплатно и без СМС 🔥",
  "Твоя жена узнаёт про эту вкладку. Закрой скорее, она уже идёт! 🙈",
  "Аноним звонит тебе в 3 часа ночи. Возьми трубку — это судьба 💔",
  "Фото Петьки из тренажёрки — 99 ₽/мес. Отмена, как его обещания 🏋️",
  "Твоя мама онлайн и листает эту страницу. Веди себя прилично!",
  "ТРАХАЙ-КАЗНО: госпрограмма поддержки рождаемости. Успей до конца года!",
  "Сосед сверху стучит по трубе. Он тоже хочет поразвлечься 🥁",
  "Бесплатный сыр только в мышеловке, а ты — в моей постели 🧀",
  "Твой вайфай взломан! Смотрит, как ты порномотришь. Смени пароль, пцос",
  "Подписка на фото Вована из качалки — 300 ₽/мес. Оплата картой мамы 💳",
  "СРОЧНО! Твоя очередь в ЖЭКе. Возьми талон, пока не отшибли 🔢",
  "Аноним дарит тебе пивка и два места в бане. Забери до полуночи! 🍺",
  "Жена ставит лайки подруге Петьки. Проверь её телефон, пока не поздно 📱",
  "Халява только для халявщиц: 100 ₽ за то, что покричишь в микрофон 🎤",
];

const TITLE_TEXTS = [
  "AnnA_3км.exe",
  "твоя_бывшая.exe",
  "халява_1млн.exe",
  "посылка_из_Китая.exe",
  "баня_тёти_Вали.exe",
  "жена_не_узнает.exe",
  "только_для_своих.exe",
  "бесплатный_сыр.exe",
  "Петька_из_качалки.exe",
  "Аноним_3часа.exe",
  "ЖЭК_талон.exe",
  "вайфай_взломан.exe",
  "мама_онлайн.exe",
  "госпрограмма.exe",
];

// First cross click: pleading, second one: offended, third one: finally closed.
const BEG_TEXTS = [
  "Эй, не уходи!! 😭",
  "Зачем?! Ты же мой единственный клиент 😢",
  "Останься, я дам тебе скидку! 🙏",
  "Ну пожалуйста, ну один разик! 🥺",
];

const ANGRY_TEXTS = [
  "Сколько можно?! Два клика не сделал?! 😤",
  "Ты вообще умеешь нажимать?! 🖱️",
  "Лада, закрывай, я всё равно надоеду! 😏",
];

export const INITIAL_COUNT = 8;
const RECURRING_EVERY_MS = 30_000;

type Shape = "small" | "medium" | "wide" | "tall";

const SHAPES: Shape[] = ["small", "medium", "wide", "tall"];

type Ad = {
  id: number;
  kind: "initial" | "recurring";
  shape: Shape;
  title: string;
  photo: string;
  text: string;
  drift: number;
  x: number;
  y?: number;
  bottom?: string;
  winW: number;
  winH: number;
  tone: number;
  clicks: number;
  stubborn: boolean;
  delay?: number;
};

let nextId = 1;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const pick = <T,>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)];

let deck = shuffled(AD_TEXTS);
let deckIndex = 0;

function nextText(): string {
  if (deckIndex >= deck.length) {
    deck = shuffled(AD_TEXTS);
    deckIndex = 0;
  }
  return deck[deckIndex++];
}

let titleDeck = shuffled(TITLE_TEXTS);
let titleIndex = 0;

function nextTitle(): string {
  if (titleIndex >= titleDeck.length) {
    titleDeck = shuffled(TITLE_TEXTS);
    titleIndex = 0;
  }
  return titleDeck[titleIndex++];
}

// Muted title-bar hues; tone 0 is the blue in the stylesheet base rule.
let toneDeck = shuffled([0, 1, 2, 3]);
let toneIndex = 0;

function nextTone(): number {
  if (toneIndex >= toneDeck.length) {
    toneDeck = shuffled([0, 1, 2, 3]);
    toneIndex = 0;
  }
  return toneDeck[toneIndex++];
}

function shapesFor(count: number): Shape[] {
  const out: Shape[] = [];
  while (out.length < count) out.push(...shuffled(SHAPES));
  return shuffled(out).slice(0, count);
}

// The ad layer is min(100vw, 55.78dvh) wide and full height; windows may sit
// anywhere inside it without sticking out.
function frameBounds() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  return {
    column: Math.min(width, 0.5578 * height),
    maxTop: Math.max(0, height - 260),
  };
}

// Mirrors the clamp() widths of the shapes in the stylesheet.
function shapeWidth(shape: Shape): number {
  const width = window.innerWidth;
  if (shape === "small") return Math.min(Math.max(190, 0.56 * width), 250);
  if (shape === "tall") return Math.min(Math.max(170, 0.5 * width), 220);
  if (shape === "medium") return Math.min(Math.max(225, 0.68 * width), 295);
  return Math.min(Math.max(265, 0.82 * width), 360);
}

// Rough rendered height, used only to keep windows inside the frame.
function shapeHeight(shape: Shape, width: number, text: string): number {
  if (shape === "tall") {
    const chars = Math.max(8, (width - 24) / 6.6);
    const lines = Math.max(2, Math.ceil(text.length / chars));
    return 195 + lines * 16;
  }
  const photo = shape === "small" ? 40 : 44;
  const line = shape === "small" ? 14 : 16;
  const chars = Math.max(
    8,
    (width - photo - 30) / (shape === "small" ? 5.8 : 6.6),
  );
  const lines = Math.max(2, Math.ceil(text.length / chars));
  return 85 + Math.max(photo, lines * line);
}

// Uniformly random spot of the frame for a window of width w: the size does
// the covering, not the placement density.
function uniformPlace(w: number): { x: number; y: number } {
  const { column, maxTop } = frameBounds();
  return {
    x: Math.round(rand(0, Math.max(0, column - w))),
    y: Math.round(rand(0, maxTop)),
  };
}

function makeRecurring(text: string): Ad {
  const shape = pick(SHAPES);
  const winW = shapeWidth(shape);
  const { column } = frameBounds();
  return {
    id: nextId++,
    kind: "recurring",
    shape,
    title: nextTitle(),
    photo: pick(SPAM_PHOTOS),
    text,
    drift: rand(6.5, 11),
    winW,
    winH: shapeHeight(shape, winW, text),
    tone: nextTone(),
    clicks: 0,
    stubborn: false,
    x: Math.round(rand(0, Math.max(0, column - winW))),
    bottom: `calc(env(safe-area-inset-bottom) + ${rand(1, 11).toFixed(1)}%)`,
  };
}

export function SpamAds() {
  const [ads, setAds] = useState<Ad[]>(() => {
    const shapes = shapesFor(INITIAL_COUNT);
    const texts = shuffled(AD_TEXTS).slice(0, INITIAL_COUNT);
    // Only a couple of windows play hard to close; the friend must not rage
    // quit after the fifth dodge.
    const stubborn = new Set(
      shuffled(texts.map((_, index) => index)).slice(0, 2),
    );
    return texts.map((text, index) => {
      const shape = shapes[index];
      const winW = shapeWidth(shape);
      const winH = shapeHeight(shape, winW, text);
      const { x, y } = uniformPlace(winW);
      return {
        id: nextId++,
        kind: "initial" as const,
        shape,
        title: nextTitle(),
        photo: pick(SPAM_PHOTOS),
        text,
        drift: rand(6.5, 11),
        delay: 1.7 + index * 0.22,
        winW,
        winH,
        tone: nextTone(),
        clicks: 0,
        stubborn: stubborn.has(index),
        x: Math.round(x),
        y: Math.round(y),
      };
    });
  });

  const allInitialClosed = ads.every((ad) => ad.kind !== "initial");
  const recurringOpen = ads.some((ad) => ad.kind === "recurring");
  const [everSpawned, setEverSpawned] = useState(false);

  // One popup at the bottom at a time: the first appears the moment the
  // swarm is cleared (see onCross), every next one 30 seconds after the
  // previous was closed.
  useEffect(() => {
    if (!allInitialClosed || recurringOpen) return;
    const timer = setTimeout(() => {
      setAds((current) =>
        current.some((ad) => ad.kind === "recurring")
          ? current
          : [...current, makeRecurring(nextText())],
      );
    }, RECURRING_EVERY_MS);
    return () => clearTimeout(timer);
  }, [allInitialClosed, recurringOpen]);

  // Like real ads: a stubborn window dodges the first two cross clicks — it
  // wobbles, jumps to another spot, first begs then gets offended — and only
  // the third closes it. Easy windows die on the first click.
  function onCross(id: number) {
    const target = ads.find((ad) => ad.id === id);
    if (!target) return;
    if (target.stubborn && target.clicks < 2) {
      const { x, y } = uniformPlace(target.winW);
      const stage = target.clicks + 1;
      setAds((current) =>
        current.map((ad) =>
          ad.id === id
            ? {
                ...ad,
                clicks: stage,
                x: Math.round(x),
                y: Math.round(y),
                bottom: undefined,
                text: stage === 1 ? pick(BEG_TEXTS) : pick(ANGRY_TEXTS),
              }
            : ad,
        ),
      );
      return;
    }
    const next = ads.filter((ad) => ad.id !== id);
    const cleared = next.every((ad) => ad.kind !== "initial");
    const waiting = next.some((ad) => ad.kind === "recurring");
    if (cleared && !waiting && !everSpawned) {
      setEverSpawned(true);
      setAds([...next, makeRecurring(nextText())]);
      return;
    }
    setAds(next);
  }

  return (
    <div className={styles.layer}>
      {ads.map((ad) => (
        <div
          key={ad.id}
          data-spam=""
          data-kind={ad.kind}
          data-shape={ad.shape}
          data-defied={ad.clicks === 0 ? undefined : String(ad.clicks)}
          className={styles.ad}
          style={{
            left: `${ad.x}px`,
            ...(ad.bottom === undefined
              ? { top: `${ad.y ?? 0}px` }
              : { bottom: ad.bottom }),
            animationDelay: ad.delay === undefined ? undefined : `${ad.delay}s`,
          }}
        >
          <div
            className={styles.win}
            style={{ animationDuration: `${ad.drift}s` }}
            data-tone={ad.tone}
          >
            <div className={styles.titlebar}>
              <span className={styles.title}>{ad.title}</span>
              <span className={styles.winbtns}>
                <button
                  type="button"
                  className={styles.winbtn}
                  aria-label="Свернуть"
                >
                  _
                </button>
                <button
                  type="button"
                  className={styles.winbtn}
                  aria-label="Развернуть"
                >
                  □
                </button>
                <button
                  type="button"
                  className={styles.winbtn}
                  aria-label="Закрыть рекламу"
                  onClick={() => onCross(ad.id)}
                >
                  ✕
                </button>
              </span>
            </div>
            <div className={styles.body}>
              <div className={styles.row}>
                <img
                  className={styles.photo}
                  src={mediaUrl(ad.photo)}
                  alt=""
                  draggable={false}
                />
                <p className={styles.text}>{ad.text}</p>
              </div>
              <div className={styles.cta}>ЖМИ СЮДА — БЕСПЛАТНО 🆓</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

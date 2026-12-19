import { useEffect, useState } from "react";
import styles from "./Phone.module.css";

const HEIGHT = 844;
const MARGIN = 32;

/** Decided once per load: laptops and tablets preview the page as an iPhone. */
export function needsPhone() {
  return (
    window.self === window.top &&
    window.innerWidth >= 600 &&
    window.innerHeight >= 500
  );
}

// An iframe gives the page a real 390 x 844 viewport, so every vw, dvh and
// fixed layer behaves as it does on the phone.
export function Phone() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const resize = () =>
      setScale(Math.min(1, (window.innerHeight - MARGIN) / HEIGHT));
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  return (
    <div className={styles.desk}>
      <iframe
        className={styles.phone}
        style={{ scale }}
        src={window.location.href}
        title="Открытка на экране телефона"
        allow="autoplay; fullscreen; accelerometer; gyroscope"
        onLoad={(event) => event.currentTarget.focus()}
      />
    </div>
  );
}

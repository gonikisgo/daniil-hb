import styles from "./App.module.css";
import { mediaUrl } from "./mediaUrl";
export function App() {
  return (
    <main className={styles.card}>
      <img src={mediaUrl("certificate.png")} alt="Сертификат с QR-кодом" />
    </main>
  );
}

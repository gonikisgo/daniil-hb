# Daniil HB

Мобильная открытка на React, TypeScript и Vite. Для анимаций используем GSAP, для стилей CSS Modules.

## Первый запуск

Установи Git и [Node.js 24](https://nodejs.org/). Если используешь nvm, версия указана в .nvmrc.

```sh
git clone https://github.com/gonikisgo/daniil-hb.git
cd daniil-hb
npm install --global pnpm@10.34.10
pnpm install --frozen-lockfile
pnpm dev
```

Открой http://localhost:5173/daniil-hb/ или адрес из терминала.
Для проверки с iPhone в одной доверенной сети Wi-Fi запусти `pnpm dev --host` и открой адрес Network на телефоне. Для остановки нажми Ctrl+C.

## Совместная работа

Работаем вдвоём прямо в main. Перед началом работы забери последние изменения.

```sh
git pull --ff-only
```

После правок запусти `pnpm format` и `pnpm check`. Проверь список файлов через `git status`, добавь нужные через `git add`, сделай коммит, выполни `git pull --rebase origin main` и затем `git push origin main`. При конфликтах согласуй правки с напарником. Для отправки нужен доступ на запись.

После обновления зависимостей коммить package.json вместе с pnpm-lock.yaml. После получения чужих изменений повтори `pnpm install --frozen-lockfile`.

## Проверки

- `pnpm check` запускает Biome, Vitest, проверку типов и сборку.
- `pnpm exec playwright install webkit` скачивает браузер для тестов. На Linux используй `pnpm exec playwright install --with-deps webkit`.
- `pnpm build`, затем `pnpm test:e2e` проверяют сборку в WebKit с профилем iPhone 13.
- `pnpm preview` запускает последнюю сборку локально.

## Файлы и публикация

- src/App.tsx содержит стартовый экран. Сертификат лежит в public/certificate.png.
- src/bars.ts задаёт цвет краёв каждого экрана, чтобы панели Safari продолжали страницу. Совсем без панелей сайт открывается с экрана «Домой» (public/manifest.webmanifest).
- На экранах шире телефона src/Phone.tsx показывает сайт в рамке iPhone 390 × 844, на самом телефоне рамки нет.
- public/voucher содержит обезличенный ваучер: voucher.pdf и отрендеренную из него текстуру voucher.webp для посадки в src/flightWorld.ts. При замене PDF обнови и webp.
- Подготовленные файлы клади в public/images, public/videos и public/audio. Используй `mediaUrl("images/photo.webp")` из src/mediaUrl.ts для учёта пути проекта.
- Оригиналы храни в игнорируемой папке media-originals. Sharp установлен для обработки изображений. FFmpeg для подготовки видео устанавливается отдельно и для запуска сайта не требуется.
- Репозиторий и сайт публичные. Не добавляй приватные материалы и секреты. noindex не ограничивает доступ.
- Каждый push в main запускает GitHub Actions. После успешных проверок на main публикуется только dist на [GitHub Pages](https://gonikisgo.github.io/daniil-hb/). В Settings → Pages источником должен быть GitHub Actions.

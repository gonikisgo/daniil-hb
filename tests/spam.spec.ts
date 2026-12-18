import { expect, test } from "@playwright/test";
import { INITIAL_COUNT } from "../src/SpamAds";

test("spam ads float over the memorial and respawn at the bottom every 30 s", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const card = page.getByRole("button", { name: /Зажми экран/ });
  await page.mouse.move(195, 421);
  await page.mouse.down();
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();

  const ads = page.locator("[data-spam]");
  const closes = page.getByRole("button", { name: "Закрыть рекламу" });
  await expect(ads).toHaveCount(INITIAL_COUNT);

  // The buttons lead to real landing pages…
  const cta = page.locator("a", { hasText: "ЖМИ СЮДА" }).first();
  await expect(cta).toHaveAttribute("href", /spam\/[a-z]+\.html$/);
  // …except one window, which is a trap.
  const hrefs = await page
    .locator("[data-spam] a")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
  expect(hrefs.filter((href) => href?.includes("dQw4w9WgXcQ"))).toHaveLength(1);

  // Even if another window's close button lies under the tap, don't close it.
  const behind = await ads.nth(1).locator("[data-ad]").boundingBox();
  if (!behind) throw Error("Missing close button");
  await ads.first().dispatchEvent("pointerdown", {
    clientX: behind.x + 10,
    clientY: behind.y + 10,
  });
  await expect(ads).toHaveCount(INITIAL_COUNT);
  await expect(ads.nth(1)).not.toHaveAttribute("data-defied", "1");

  // Touching a background window brings it to the front, like a real one.
  await ads.nth(0).dispatchEvent("pointerdown");
  const z = await ads.evaluateAll((nodes) =>
    nodes.map((node) => Number(getComputedStyle(node).zIndex)),
  );
  expect(z[0]).toBe(Math.max(...z));

  // Nothing respawns while at least one initial ad is still open.
  await page.clock.runFor(60_000);
  await expect(ads).toHaveCount(INITIAL_COUNT);

  // The windows drift and may overlap, so close them directly. A couple of
  // them dodge two cross clicks before closing; the rest close at once.
  // Only the initial swarm is closed here: clearing its last window also
  // spawns the bottom popup, so total counts would shift mid-loop. Poll the
  // count instead of reading it right after the click: React may not have
  // committed yet.
  const initials = page.locator("[data-kind='initial']");
  for (let i = 0; i < INITIAL_COUNT; i++) {
    const before = await initials.count();
    const cross = initials
      .first()
      .getByRole("button", { name: "Закрыть рекламу" });
    for (let click = 0; click < 3; click++) {
      await cross.dispatchEvent("click");
      try {
        await expect
          .poll(async () => await initials.count(), { timeout: 1_000 })
          .toBe(before - 1);
        break;
      } catch {
        // this click dodged; click again
      }
    }
  }
  // The bottom popup has already appeared after the fourth dismissal.
  await expect(ads).toHaveCount(1);
  const viewport = page.viewportSize();
  const box = await ads.first().boundingBox();
  expect(viewport).not.toBeNull();
  expect(box).not.toBeNull();
  if (viewport && box) {
    // Tall windows reach high up; the bottom edge in the lower quarter is the
    // signal that the popup lives at the bottom.
    expect(box.y + box.height).toBeGreaterThanOrEqual(viewport.height * 0.75);
  }

  const settings = page.getByRole("button", { name: "Прогресс и настройки" });
  const sleep = page.getByRole("button", { name: "Спи спокойно" });
  await expect(sleep).toBeDisabled();
  await settings.tap();
  await page.getByRole("button", { name: "Продолжить" }).tap();
  await expect(sleep).toBeDisabled();
  await expect(ads).toHaveCount(1);

  // …closing it arms the next one for 30 s later, and nothing stacks up
  // while it stays open.
  await closes.first().dispatchEvent("click");
  await expect(ads).toHaveCount(0);
  await expect(sleep).toBeEnabled();
  await page.clock.runFor(12_000);
  await settings.tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.clock.runFor(35_000);
  await expect(ads).toHaveCount(0);
  await page.getByRole("button", { name: "Продолжить" }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.clock.runFor(16_000);
  await expect(ads).toHaveCount(0);
  await page.clock.runFor(2_500);
  await expect(sleep).toBeDisabled();
  await expect(ads).toHaveCount(1);
  await page.clock.runFor(60_000);
  await expect(ads).toHaveCount(1);
});

test("slide-back returns to the same swarm minus the clicked window", async ({
  page,
}) => {
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const card = page.getByRole("button", { name: /Зажми экран/ });
  await page.mouse.move(195, 421);
  await page.mouse.down();
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();

  const ads = page.locator("[data-spam]");
  await expect(ads).toHaveCount(INITIAL_COUNT);
  const texts = await page.locator("[data-spam] p").allTextContents();
  const clicked = texts[texts.length - 1];

  // Force: the windows drift forever, so the actionability check would wait.
  // The last window in the DOM paints on top, so nothing intercepts its cross.
  await page.locator("[data-spam] a").last().click({ force: true });
  await expect(page).toHaveURL(/spam\/[a-z]+\.html$/);
  // The landing page has no back link; the iPhone slide-back handles the way
  // home.
  await expect(page.getByRole("link", { name: /НАЗАД/ })).toHaveCount(0);

  await page.goBack();
  await expect(ads).toHaveCount(INITIAL_COUNT - 1);
  // allTextContents avoids the strict-mode trap of matching seven <p>s.
  const remainingTexts = await page.locator("[data-spam] p").allTextContents();
  expect(remainingTexts).not.toContain(clicked);
  expect(remainingTexts).toContain(texts[0]);
});

test("the trap window plays its own fullscreen show", async ({ page }) => {
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const card = page.getByRole("button", { name: /Зажми экран/ });
  await page.mouse.move(195, 421);
  await page.mouse.down();
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();

  const rick = page.locator("[data-spam] a[href*='dQw4w9WgXcQ']");
  await expect(rick).toHaveCount(1);
  await rick.dispatchEvent("click");

  const show = page.getByRole("dialog", { name: "Рикролл" });
  await expect(show).toBeVisible();
  await expect(show.getByText("NEVER GONNA GIVE YOU UP")).toBeVisible();

  // Skipping ends the show early.
  await page.getByRole("button", { name: "Пропустить" }).click();
  await expect(show).toHaveCount(0);
  await expect(rick).toHaveCount(0);
  await expect(page.locator("[data-spam]")).toHaveCount(INITIAL_COUNT - 1);
});

test("on a desktop window the swarm stays over the phone-shaped column", async ({
  page,
}) => {
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const card = page.getByRole("button", { name: /Зажми экран/ });
  // The page still starts at the iPhone viewport; hold there, then go desktop.
  await page.mouse.move(195, 421);
  await page.mouse.down();
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();
  await page.setViewportSize({ width: 1440, height: 900 });

  const ads = page.locator("[data-spam]");
  await expect(ads).toHaveCount(INITIAL_COUNT);
  // The layer is min(100vw, 55.78dvh) wide and centred.
  const column = Math.min(1440, 0.5578 * 900);
  const left = (1440 - column) / 2;
  const boxes = await ads.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().toJSON()),
  );
  for (const box of boxes) {
    // Slack covers drift, rotation and the pop-in scale.
    expect(box.x).toBeGreaterThanOrEqual(left - 25);
    expect(box.x + box.width).toBeLessThanOrEqual(left + column + 25);
  }
});

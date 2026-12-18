import { expect, test } from "@playwright/test";

test("a short tap keeps the card, a full hold fades to black", async ({
  page,
}) => {
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  await expect(image).toBeInViewport({ ratio: 0.99 });
  const card = page.getByRole("button", { name: /Зажми экран/ });
  await card.tap();
  await expect(card).toHaveAttribute("data-stage", "ready");
  await page.mouse.move(150, 300);
  await page.mouse.down();
  await expect(card).toHaveAttribute("data-stage", "holding");
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();
  const scene = page.getByRole("region");
  await scene
    .getByRole("img")
    .evaluate((img: HTMLImageElement) => img.decode());
  const slots = scene.getByRole("button", {
    name: /^(Спи спокойно|Джекпот|[3-6])$/,
  });
  await expect(slots.first()).toHaveAccessibleName("Спи спокойно");
  await expect(slots.first()).toBeEnabled();
  await expect(slots.nth(1)).toBeEnabled();
  for (const slot of (await slots.all()).slice(2)) {
    await expect(slot).toBeDisabled();
  }
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
  ]) {
    await page.setViewportSize({ width, height });
    const boxes = await slots.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    );
    for (const [i, box] of boxes.entries()) {
      expect(box.bottom).toBeLessThanOrEqual(height * 0.75);
      if (i % 2 === 0) expect(box.right).toBeLessThan(width / 2);
      else expect(box.left).toBeGreaterThan(width / 2);
    }
  }
  await slots.first().tap();
  const gallery = page.getByRole("region", { name: "Галерея воспоминаний" });
  await gallery.getByRole("button", { name: "Прочитать записку" }).tap();
  await expect(page.getByRole("dialog", { name: "Записка" })).toContainText(
    "90%",
  );
  await page.getByRole("button", { name: "Закрыть" }).tap();
  await expect(gallery.locator("img")).toHaveCount(16);
  const wake = gallery.getByRole("button", { name: "Разбудить всех" });
  await wake.tap();
  await expect(gallery.locator("img[src$='webp']")).toHaveCount(16);
  await expect(
    gallery.getByRole("button", { name: "Уложить обратно" }),
  ).toHaveAttribute("aria-pressed", "true");
  await gallery
    .getByRole("button", { name: /\d{2}\.\d{2}\.\d{4}/ })
    .first()
    .tap();
  await expect(page.getByRole("dialog").locator("video")).toBeVisible();
  await page.getByRole("button", { name: "Закрыть" }).tap();
  await gallery.getByRole("button", { name: "Назад" }).tap();
  await expect(gallery).toHaveCount(0);
});

test("native back, resume, progress and reset", async ({ page, context }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Зажми/ }).waitFor();
  await page.mouse.move(150, 300);
  await page.mouse.down();
  const sleep = page.getByRole("button", { name: "Спи спокойно" });
  await sleep.waitFor();
  await page.mouse.up();
  await sleep.tap();
  await page.getByRole("button", { name: "Прочитать записку" }).tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goForward();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  const last = page.getByRole("button", { name: "29.07.2026" });
  await last.tap();
  await expect(page.locator("video")).toBeVisible();
  await page.goBack();
  await expect(page.locator("video")).toHaveCount(0);
  await expect(last).toBeInViewport();
  await page.reload();
  await expect(last).toBeInViewport();
  const other = await context.newPage();
  await other.goto("./");
  await expect(
    other.getByRole("button", { name: "29.07.2026" }),
  ).toBeInViewport();

  await page.goBack();
  await expect(sleep).toHaveAttribute("data-visited", "true");
  await page.goBack();
  await expect(page.getByRole("button", { name: /Зажми/ })).toBeVisible();
  await page.goForward();
  const settings = page.getByRole("button", { name: "Прогресс и настройки" });
  await expect(settings).toContainText("1/6");
  await settings.tap();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Начать заново" }).tap();
  await expect(page.getByRole("button", { name: /Зажми/ })).toBeVisible();
  await expect(other.getByRole("button", { name: /Зажми/ })).toBeVisible();
  await other.close();
  await page.reload();
  await expect(page.getByRole("button", { name: /Зажми/ })).toBeVisible();
});
test("lever, saved spins and third-spin prize", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Зажми/ }).waitFor();
  await page.mouse.move(150, 300);
  await page.mouse.down();
  const slot = page.getByRole("button", { name: "Джекпот" });
  await slot.waitFor();
  await page.mouse.up();
  await slot.tap();
  const lever = page.getByRole("button", { name: "Потянуть рычаг" });
  const box = await lever.boundingBox();
  if (!box) throw Error("Missing lever");
  const x = box.x + box.width / 2,
    y = box.y + box.height * 0.15;
  for (const factor of [0.18, 0.75]) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + box.height * factor, { steps: 8 });
    await page.mouse.up();
    if (factor < 0.2) await expect(page.getByText("0 / 3")).toBeVisible();
  }
  await expect(page.getByText("Мимо. Ещё раз?")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 / 3")).toBeVisible();
  const spin = page.getByRole("button", { name: "Крутить" });
  await spin.tap();
  await expect(page.getByText("Да блин, почти!")).toBeVisible();
  await spin.tap();
  await expect(page.getByRole("img", { name: "7 7 7" })).toBeVisible();
  await page.getByRole("button", { name: "Забрать деньги" }).tap();
  await expect(page.getByText("Это к деньгам!")).toBeVisible();
  await page.goBack();
  await page.getByRole("button", { name: "Сыграть ещё раз" }).tap();
  await expect(page.getByText("0 / 3")).toBeVisible();
  await page.goBack();
  await expect(slot).toHaveAttribute("data-visited", "true");
});

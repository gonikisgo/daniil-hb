import { expect, type Page, test } from "@playwright/test";

test.describe.configure({ timeout: 60000 });
async function completed(page: Page) {
  return page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("daniil-hb.progress.v1") ?? "{}")
        .completed,
  );
}

test("old visits and leaving unfinished games do not count", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(() => {
    const visited = ["sleep", "slot", "slope", "gym"];
    localStorage.setItem(
      "daniil-hb.progress.v1",
      JSON.stringify({
        run: 234,
        started: true,
        last: "home",
        visited,
        round: 2,
        best: 9,
        gym80Best: 25,
      }),
    );
    localStorage.setItem(
      "daniil-hb.spam.v2",
      JSON.stringify({ run: 234, ads: [], seen: visited }),
    );
    history.replaceState({ run: 234, page: "home", depth: 0 }, "");
  });
  await page.reload();
  const progress = page.getByLabel("Прогресс и настройки");
  await expect(progress).toContainText("0/4");
  for (const name of [
    "Спи спокойно",
    "Сорвать куш",
    "Держи моё пиво",
    "Жим 100 кг",
  ]) {
    const button = page.getByRole("button", { name, exact: true });
    await button.tap();
    await page.getByRole("button", { name: "Назад", exact: true }).waitFor();
    await page.goBack();
    await expect(button).toHaveAttribute("data-visited", "false");
    await expect(progress).toContainText("0/4");
  }
  expect(await completed(page)).toEqual([]);
});

async function pullCue(page: Page) {
  const cue = page.getByRole("button", { name: /Ударить по кию/ });
  await expect(cue).toHaveCSS("touch-action", "none");
  await cue.tap();
  await expect(page.locator("section[data-phase=idle]")).toBeVisible();
  const box = await cue.boundingBox();
  if (!box) throw Error("Missing cue");
  const x = box.x + box.width / 2,
    y = box.y + box.height * 0.38;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 54, { steps: 6 });
  await expect(page.locator("[data-pulling=true]")).toBeVisible();
  await page.mouse.up();
}
async function clearSpam(page: Page) {
  const ads = page.locator("[data-spam]");
  for (let i = 0; i < 12 && (await ads.count()) > 0; i++) {
    const first = ads.first();
    const before = await first.getAttribute("data-defied");
    const id = await first.locator("[data-ad]").getAttribute("data-ad");
    await first.locator("[data-ad]").dispatchEvent("click");
    await expect
      .poll(
        async () =>
          (await page.locator(`[data-ad='${id}']`).count()) === 0 ||
          (await first.getAttribute("data-defied")) !== before,
      )
      .toBe(true);
  }
  await expect(ads).toHaveCount(0);
}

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
    name: /^(Спи спокойно|Сорвать куш|Держи моё пиво|Жим 100 кг|[4-6])$/,
  });
  await expect(slots.first()).toHaveAccessibleName("Спи спокойно");
  for (const slot of await slots.all()) await expect(slot).toBeDisabled();
  await expect(page.locator("[data-kind=initial]")).toHaveCount(8, {
    timeout: 8500,
  });
  await clearSpam(page);
  await expect(slots).toHaveCount(4);
  for (const slot of await slots.all()) await expect(slot).toBeEnabled();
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
  const table = page.getByRole("region", { name: "Бильярдный стол" });
  await expect(table).toBeVisible();
  await table.getByRole("button", { name: "Прочитать записку" }).tap();
  await expect(page.getByRole("dialog", { name: "Записка" })).toContainText(
    "90%",
  );
  await page.getByRole("button", { name: "Закрыть" }).tap();
  // All sixteen кружков wait on the table as racked balls, cue among them.
  await expect(
    table.getByRole("button", { name: /^Кружок \d+ от \d{2}\.\d{2}\.\d{4}$/ }),
  ).toHaveCount(16);
  const fifth = table.getByRole("button", { name: "Кружок 5 от 17.01.2025" });
  await expect(table.locator("img")).toHaveCount(16);
  await pullCue(page);
  await expect(table).toHaveAttribute("data-revealed", "true");
  expect(await completed(page)).toEqual(["sleep"]);
  await expect(table).toHaveAttribute("data-phase", "settled", {
    timeout: 20_000,
  });
  await expect
    .poll(async () =>
      table.locator("[data-cue]").evaluateAll((nodes) => {
        const cells = nodes.map((n) => n.getBoundingClientRect());
        return cells.every(
          (cell, i) =>
            cell.width >= 44 &&
            Math.abs(cell.x - cells[i % 4].x) < 1 &&
            Math.abs(cell.y - cells[i - (i % 4)].y) < 1 &&
            (i % 4 === 0 || cell.left > cells[i - 1].right) &&
            (i < 4 || cell.top > cells[i - 4].bottom + 14),
        );
      }),
    )
    .toBe(true);
  await expect(table.locator("video")).toHaveCount(0);
  await expect(table.getByText("17.01.2025")).toBeVisible();
  await fifth.tap();
  await expect(page.getByRole("dialog").locator("video")).toBeVisible();
  await expect(page.locator("video[controls]")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Закрыть кружок" })
    .tap({ position: { x: 22, y: 140 } });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await table.getByRole("button", { name: "Ещё раз" }).tap();
  await expect(table).toHaveAttribute("data-phase", "idle");
  await table.getByRole("button", { name: "Назад" }).tap();
  await expect(table).toHaveCount(0);
  await expect(page.locator("[data-kind=sleep]")).toHaveCount(1);
  await clearSpam(page);
  await slots.first().tap();
  await page.goBack();
  await expect(slots.first()).toBeEnabled();
  await expect(page.locator("[data-spam]")).toHaveCount(0);
});

test("native back, resume, progress and reset", async ({ page, context }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Зажми/ }).waitFor();
  await page.mouse.move(150, 300);
  await page.mouse.down();
  const sleep = page.getByRole("button", { name: "Спи спокойно" });
  await sleep.waitFor();
  await page.mouse.up();
  await expect(page.locator("[data-kind=initial]")).toHaveCount(8, {
    timeout: 8500,
  });
  await clearSpam(page);
  await sleep.tap();
  const table = page.getByRole("region", { name: "Бильярдный стол" });
  await page.getByRole("button", { name: "Прочитать записку" }).tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goForward();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await pullCue(page);
  await expect(table).toHaveAttribute("data-phase", "settled", {
    timeout: 20_000,
  });
  // The cue ball itself holds кружок 16; opening it and going back must work.
  await table.getByRole("button", { name: "Кружок 16 от 29.07.2026" }).tap();
  await expect(page.getByRole("dialog").locator("video")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog").locator("video")).toHaveCount(0);
  await page.reload();
  // Resume lands back on the table, re-racked and ready to strike again.
  await expect(table).toBeVisible();
  await expect(
    table.getByRole("button", { name: /Ударить по кию/ }),
  ).toBeInViewport();
  const other = await context.newPage();
  await other.goto("./");
  await expect(
    other.getByRole("button", { name: /Ударить по кию/ }),
  ).toBeInViewport();

  await page.goBack();
  await expect(sleep).toHaveAttribute("data-visited", "true");
  await page.goBack();
  await expect(page.getByRole("button", { name: /Зажми/ })).toBeVisible();
  await page.goForward();
  const settings = page.getByRole("button", { name: "Прогресс и настройки" });
  await expect(settings).toContainText("1/4");
  await expect(page.locator("[data-kind=sleep]")).toHaveCount(1);
  await clearSpam(page);
  await settings.tap();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Начать заново" }).tap();
  await expect(page.getByRole("button", { name: /Зажми/ })).toBeVisible();
  await expect(other.getByRole("button", { name: /Зажми/ })).toBeVisible();
  await other.close();
  await page.reload();
  await expect(page.getByRole("button", { name: /Зажми/ })).toBeVisible();
  await page.mouse.move(150, 300);
  await page.mouse.down();
  await expect(page.locator("[data-kind=initial]")).toHaveCount(8, {
    timeout: 8500,
  });
  await page.mouse.up();
});
test("lever, saved spins and third-spin prize", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Зажми/ }).waitFor();
  await page.mouse.move(150, 300);
  await page.mouse.down();
  const slot = page.getByRole("button", { name: "Сорвать куш" });
  await slot.waitFor();
  await page.mouse.up();
  await expect(page.locator("[data-kind=initial]")).toHaveCount(8, {
    timeout: 8500,
  });
  await clearSpam(page);
  await slot.tap();
  const lever = page.getByRole("button", { name: "Потянуть рычаг" });
  const box = await lever.boundingBox();
  if (!box) throw Error("Missing lever");
  const x = box.x + box.width / 2,
    y = box.y + box.height * 0.15;
  await page.getByText("Потяни за рычаг", { exact: true }).tap();
  await expect(lever).toBeEnabled();
  await lever.tap();
  await expect(lever).toBeEnabled();
  for (const factor of [0.18, 0.75]) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + box.height * factor, { steps: 8 });
    if (factor > 0.5)
      await expect
        .poll(async () => (await lever.locator("span").boundingBox())?.y)
        .toBeGreaterThan(box.y + box.height * 0.65);
    await page.mouse.up();
    if (factor < 0.2) await expect(lever).toBeEnabled();
  }
  await expect(lever).toBeDisabled();
  await expect(lever).toBeEnabled();
  await page.reload();
  const spin = async () => {
    await lever.waitFor();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + box.height * 0.75, { steps: 8 });
    await page.mouse.up();
  };
  await spin();
  await expect(lever).toBeDisabled();
  await expect(lever).toBeEnabled();
  expect(await completed(page)).toEqual([]);
  await spin();
  await expect(page.getByText("ДЖЕКПОТ", { exact: true })).toBeVisible({
    timeout: 6500,
  });
  expect(await completed(page)).toEqual(["slot"]);
  await expect(page.locator("video")).toBeVisible();
  await expect(page.getByText("Испытать удачу ещё раз")).toHaveCount(0);
  await page.touchscreen.tap(20, 144);
  await expect(
    page.getByRole("img", { name: "Три одинаковые головы" }),
  ).toBeVisible();
  await spin();
  await expect(lever).toBeDisabled();
  await page.goBack();
  await expect(slot).toHaveAttribute("data-visited", "true");
  await expect(page.locator("[data-kind=slot] a")).toHaveAttribute(
    "href",
    /kazino.html$/,
  );
});

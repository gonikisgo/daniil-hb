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
  await expect(scene.getByRole("button")).toHaveCount(6);
  for (const name of [
    "Некролог",
    "Завещание",
    "Помянуть",
    "Лента",
    "Гвоздики",
    "Свечи",
  ]) {
    await scene.getByRole("button", { name }).tap();
    await expect(page.getByRole("dialog", { name })).toBeVisible();
    await page.getByRole("button", { name: "Закрыть" }).tap();
  }
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)",
  );
});

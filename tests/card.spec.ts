import { expect, test } from "@playwright/test";

test("a short tap keeps the card, a full hold fades to black", async ({
  page,
}) => {
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  await expect(image).toBeInViewport({ ratio: 0.99 });
  const card = page.getByRole("button");
  await card.tap();
  await expect(card).toHaveAttribute("data-stage", "ready");
  await page.mouse.move(150, 300);
  await page.mouse.down();
  await expect(card).toHaveAttribute("data-stage", "holding");
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)",
  );
});

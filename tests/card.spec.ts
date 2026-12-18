import { expect, test } from "@playwright/test";

test("certificate loads and fits the phone screen", async ({ page }) => {
  await page.goto("./");
  const image = page.getByRole("img", { name: "Сертификат с QR-кодом" });
  await image.evaluate((img: HTMLImageElement) => img.decode());
  await expect(image).toBeInViewport({ ratio: 0.99 });
});

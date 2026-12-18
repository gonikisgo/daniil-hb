import { expect, it } from "vitest";
import { outcome } from "./slotGame";

it("forces a near miss, then a jackpot, then applies the 25% boundary", () => {
  for (const value of [0, 0.24999, 0.25, 0.999]) {
    const roll = (n: number) => outcome(n, () => value);
    expect(new Set(roll(0)).size).toBeGreaterThan(1);
    const [a, b, c] = roll(1);
    expect(a).toBe(b);
    expect(c).not.toBe(a);
    expect(new Set(roll(2)).size).toBe(1);
    expect(new Set(roll(3)).size === 1).toBe(value < 0.25);
  }
});

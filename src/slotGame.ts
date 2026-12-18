export const faces = [0, 1, 2, 3, 4, 5];
export const initial = [0, 1, 2];
export function outcome(completed: number, random = Math.random) {
  const win = completed === 2 || (completed >= 3 && random() < 0.25);
  const pick = () => Math.floor(random() * faces.length);
  const different = (id: number) =>
    (id + 1 + Math.floor(random() * (faces.length - 1))) % faces.length;
  const first = pick();
  if (win) return [first, first, first];
  if (completed === 1) return [first, first, different(first)];
  return [first, different(first), pick()];
}

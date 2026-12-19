import type * as T from "three";
import { bend, height } from "./course";
import { Part, prop } from "./model";

function skier(jacket: number) {
  const p = new Part();
  for (const side of [-1, 1]) {
    p.box(0x152637, side * 0.18, 0.45, 0, 0.2, 0.79, 0.24, side * 0.12);
    p.box(0xff4626, side * 0.18, 0.06, 0, 0.14, 0.08, 1.98);
    p.box(0xff4626, side * 0.18, 0.11, -1, 0.14, 0.07, 0.27, 0, 0.4);
    p.box(jacket, side * 0.32, 1.07, 0, 0.17, 0.55, 0.18, side * 0.7);
    p.tube(0x2d3442, side * 0.51, 0.6, 0.35, 0.025, 0.025, 1.4, 0, -0.64);
  }
  p.ball(jacket, 0, 1.04, 0, 0.33, 0.47, 0.29);
  p.ball(0x172842, 0, 1.61, 0, 0.25, 0.27, 0.25);
  p.ball(0x69edfa, 0, 1.58, -0.18, 0.25, 0.12, 0.1);
  p.ball(jacket, 0, 1.87, 0, 0.093, 0.093, 0.093);
  return p.mesh();
}
function bath() {
  const p = new Part();
  p.tube(0x975032, 0, 0.55, 0, 1.38, 1.31, 1.1);
  for (const h of [0.3, 0.91]) p.tube(0x442f30, 0, h, 0, 1.39, 1.39, 0.093);
  p.tube(0x69e2ec, 0, 1.11, 0, 1.3, 1.3, 0.04);
  for (const side of [-1, 1]) {
    const x = side * 0.53;
    p.ball(0xedab7e, x, 1.23, 0, 0.42, 0.29, 0.25);
    p.ball(0xfbc499, x, 1.64, 0, 0.24, 0.28, 0.24);
    p.ball(0x251e32, x, 1.68, 0.17, 0.27, 0.099, 0.085);
    p.ball(side > 0 ? 0xf93d27 : 0x1688ae, x, 1.88, 0, 0.28, 0.21, 0.27);
    p.ball(0xffffff, x, 2.1, 0, 0.09, 0.09, 0.09);
    p.ball(0xedab7e, x + side * 0.44, 1.53, 0, 0.12, 0.41, 0.13, -side * 0.63);
  }
  for (let i = 0; i < 16; i++)
    p.ball(
      0xffffff,
      Math.cos(i * 2.4) * 1.12,
      1.14,
      Math.sin(i * 2.4) * 1.12,
      0.18,
      0.12,
      0.18,
    );
  const tub = p.mesh();
  for (const x of [-1.12, 1.12]) {
    const mug = prop("beer");
    mug.scale.setScalar(0.54);
    mug.position.set(x, 1.73, 0);
    tub.add(mug);
  }
  return tub;
}

export function spectators(scene: T.Scene) {
  const racer = skier(0xff4536),
    lost = skier(0xffbf22),
    fan = skier(0x1de4b1),
    friend = skier(0xff4384),
    tub = bath();
  const p = new Part();
  p.ball(0xf1fbff, 0, 0, 0, 1.5, 0.87, 1.3);
  const drift = p.mesh();
  drift.add(lost);
  lost.position.y = 1.99;
  lost.rotation.z = 2.84;
  const toast = prop("beer");
  fan.add(toast);
  toast.position.set(-0.53, 1.12, 0);
  toast.scale.setScalar(0.59);
  scene.add(racer, drift, fan, friend, tub);
  return (d: number, t: number) => {
    function place(obj: T.Object3D, z: number, lane: number) {
      obj.visible = z > -64 && z < 3;
      if (obj.visible) obj.position.set(bend(d, z) + lane, height(d, z), z);
    }
    place(racer, (t - 17) * 5, -3.84 + 0.48 * Math.sin(t * 2));
    racer.rotation.z = 0.23 * Math.cos(t * 2);
    racer.rotation.y = -0.23 * Math.cos(t * 2);
    // Keep the drift halfway between the course markers at 234 and 240 m.
    place(drift, d - 237, 4.96);
    place(fan, (t - 54) * 13, -4.58);
    place(friend, (t - 54) * 13 - 1.6, -4.9);
    fan.rotation.y = -2.3;
    friend.rotation.y = -1.87;
    fan.position.y += 0.36 * Math.abs(Math.sin(t * 4));
    friend.position.y += 0.24 * Math.abs(Math.cos(t * 4));
    place(tub, (t - 62) * 12, 5.44);
    tub.rotation.y = -0.54;
  };
}

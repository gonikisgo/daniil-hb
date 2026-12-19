import * as T from "three";
import { Part } from "./model";

// Local +Z points towards the bench. The camera operator keeps both feet planted.
export function cameraman() {
  const root = new T.Group(),
    upper = new T.Group(),
    grip = new T.Group();
  const skin = 0xd79870,
    vest = 0x202732,
    shorts = 0x364359,
    hair = [0x86828b, 0xb4b3b3, 0x959699, 0xc3bfb9];
  const torso = new Part();
  torso.tube(vest, 0, 0.26, 0, 0.292, 0.177, 0.48);
  torso.ball(shorts, 0, 0.009, 0, 0.233, 0.15, 0.167);
  torso.ball(vest, 0, 0.425, 0.046, 0.33, 0.16, 0.185);
  torso.tube(skin, 0, 0.545, 0.018, 0.112, 0.129, 0.19);
  torso.ball(skin, 0, 0.724, 0.025, 0.164, 0.195, 0.16);
  torso.ball(0xc7825c, 0, 0.702, 0.183, 0.032, 0.034, 0.031);
  torso.box(0x57352b, 0, 0.648, 0.166, 0.064, 0.012, 0.014);
  for (const s of [-1, 1]) {
    torso.ball(0x201c24, s * 0.065, 0.736, 0.173, 0.016, 0.02, 0.012);
    torso.box(0x554544, s * 0.07, 0.766, 0.174, 0.071, 0.015, 0.013, 0.12 * s);
    torso.ball(skin, s * 0.292, 0.427, 0.02, 0.138, 0.134, 0.15);
    torso.ball(vest, s * 0.175, 0.497, 0.012, 0.09, 0.112, 0.146);
    torso.box(0xf5c244, s * 0.13, 0.43, 0.222, 0.085, 0.023, 0.013);
  }
  // Staggered rings keep the temples clear and let the curls fall to the neck.
  torso.ball(0x77777c, 0, 0.81, -0.028, 0.208, 0.18, 0.193);
  for (let row = 0; row < 5; row++) {
    const count = row === 0 ? 8 : 15;
    for (let j = 0; j < count; j++) {
      const a = ((j + row * 0.43) * Math.PI * 2) / count;
      if (row >= 2 && Math.cos(a) > (row === 2 ? 0.62 : 0.35)) continue;
      const rad = (row === 0 ? 0.104 : 0.181) + 0.012 * Math.sin(7 * j + row);
      const size = 0.056 + 0.015 * Math.sin(j * 3.4 + row);
      torso.ball(
        hair[(row + j * 3) % 4],
        Math.sin(a) * rad,
        0.947 - row * 0.084 + 0.018 * Math.sin(j * 13),
        Math.cos(a) * rad - 0.018,
        size,
        size * 1.25,
        size,
      );
    }
  }
  upper.add(torso.mesh());
  const arms = new Part();
  for (const s of [-1, 1]) {
    arms.limb(skin, s * 0.295, 0, 0.02, s * 0.332, -0.174, 0.222, 0.097);
    arms.ball(skin, s * 0.326, -0.078, 0.159, 0.119, 0.14, 0.12);
    arms.ball(skin, s * 0.332, -0.174, 0.222, 0.094, 0.093, 0.092);
    arms.limb(skin, s * 0.332, -0.174, 0.222, s * 0.093, 0.099, 0.439, 0.075);
    arms.ball(skin, s * 0.094, 0.099, 0.439, 0.071, 0.081, 0.067);
    arms.limb(vest, s * 0.16, 0.024, 0.371, s * 0.127, 0.061, 0.41, 0.085);
  }
  arms.box(0x101419, 0, 0.153, 0.466, 0.163, 0.285, 0.032);
  arms.box(0x506075, 0, 0.153, 0.484, 0.15, 0.274, 0.012);
  for (let i = 0; i < 3; i++) {
    const x = i === 2 ? 0.004 : -0.043,
      y = i === 1 ? 0.217 : 0.263;
    arms.ball(0x141518, x, y, 0.495, 0.022, 0.022, 0.008);
    arms.ball(0x6285a1, x - 0.006, y + 0.005, 0.503, 0.008, 0.008, 0.003);
  }
  arms.box(0xf6e3bc, 0.045, 0.263, 0.495, 0.018, 0.018, 0.01);
  grip.add(arms.mesh());
  const led = new T.Mesh(
    new T.SphereGeometry(0.012, 8, 6),
    new T.MeshBasicMaterial({ color: 0xff250f }),
  );
  led.position.set(0.045, 0.222, 0.499);
  grip.add(led);
  grip.position.y = 0.43;
  upper.add(grip);
  root.add(upper);
  const legs = [-1, 1].map((s) => {
    const shoe = new Part();
    shoe.ball(0xf2eee6, s * 0.23, 0.094, 0.072, 0.118, 0.089, 0.2);
    shoe.box(0x1e2228, s * 0.23, 0.04, 0.075, 0.22, 0.059, 0.38);
    const shin = new Part(),
      thigh = new Part();
    shin.tube(skin, 0, 0.17, 0, 0.095, 0.067, 0.34);
    shin.ball(skin, 0, 0.325, 0, 0.092, 0.096, 0.092);
    thigh.tube(shorts, 0, 0.17, 0, 0.132, 0.102, 0.34);
    const lower = shin.mesh(),
      higher = thigh.mesh();
    root.add(lower, higher, shoe.mesh());
    return { s, lower, higher };
  });
  return {
    root,
    pose(time: number, ending: number, press: number) {
      const squat = T.MathUtils.smoothstep(ending, 1.93, 2.77);
      const angle = 0.15 + squat * 0.89;
      for (const { s, lower, higher } of legs) {
        lower.position.set(s * 0.23, 0.11, 0);
        lower.rotation.x = angle;
        higher.position.set(
          s * 0.23,
          0.11 + 0.34 * Math.cos(angle),
          0.34 * Math.sin(angle),
        );
        higher.rotation.x = -angle;
      }
      upper.position.y =
        0.11 + 0.68 * Math.cos(angle) + 0.006 * Math.sin(time * 3);
      upper.rotation.x = 0.06 + squat * 0.11;
      grip.rotation.x =
        0.31 - 0.27 * press - 0.18 * squat + 0.02 * Math.sin(time * 2.7);
      grip.rotation.z = 0.035 * Math.sin(time * 2);
      led.visible = time % 1.1 < 0.76;
    },
  };
}

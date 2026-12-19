import * as T from "three";

function aircraft() {
  const body = new T.Group();
  const paint = (color: number, shine = 45) =>
    new T.MeshPhongMaterial({ color, shininess: shine, specular: 0x666666 });
  const white = paint(0xfffaf0),
    red = paint(0xd8091d),
    dark = paint(0x151d27),
    alloy = paint(0x8795a7),
    glass = paint(0x182637, 130);
  const add = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    body.add(o);
    return o;
  };
  function oval(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ) {
    return add(new T.SphereGeometry(1, 32, 20).scale(a, b, c), m, x, y, z);
  }
  function rod(m: T.Material, a: number[], b: number[], r: number) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const d = end.clone().sub(start);
    const o = add(new T.CylinderGeometry(r, r, d.length(), 10), m);
    o.position.copy(start.lerp(end, 0.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return o;
  }
  // Cross sections along the fuselage: station, centre height and two radii.
  const profile = [
    [-3.14, 0.21, 0.03, 0.05],
    [-2.85, 0.21, 0.107, 0.099],
    [-2.15, 0.187, 0.134, 0.117],
    [-1.42, 0.12, 0.17, 0.16],
    [-0.79, 0.075, 0.225, 0.245],
    [-0.28, 0.032, 0.324, 0.37],
    [0.28, 0, 0.4, 0.452],
    [0.92, -0.01, 0.381, 0.46],
    [1.39, 0.012, 0.342, 0.392],
    [1.9, 0.05, 0.27, 0.308],
    [2.12, 0.08, 0.157, 0.165],
  ];
  const surface = (station: number[], theta: number, offset = 0) => {
    const [x, y, a, b] = station;
    return [
      x,
      y + (a + offset) * Math.sin(theta),
      (b + offset) * Math.cos(theta),
    ];
  };
  function sheet(rows: number[][][], m: T.Material) {
    const g = new T.BufferGeometry(),
      indices: number[] = [];
    const count = rows[0].length;
    for (let j = 1; j < rows.length; j++)
      for (let i = 1; i < count; i++) {
        const n = j * count + i;
        indices.push(n - count - 1, n - count, n, n, n - 1, n - count - 1);
      }
    g.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    m.side = T.DoubleSide;
    return add(g, m);
  }
  const points = (n: number, fn: (v: number) => number[]) =>
    Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  sheet(
    profile.map((s) => points(48, (u) => surface(s, u * Math.PI * 2))),
    white,
  );
  const fin = new T.Shape();
  fin.moveTo(-2.87, 0.19);
  fin.lineTo(-3.31, 1.14);
  fin.lineTo(-2.93, 1.18);
  fin.lineTo(-2.21, 0.29);
  fin.lineTo(-2.16, 0.19);
  fin.closePath();
  add(
    new T.ExtrudeGeometry(fin, {
      depth: 0.07,
      bevelSegments: 3,
      bevelThickness: 0.028,
      bevelSize: 0.02,
    }),
    red,
    0,
    0,
    -0.035,
  );
  oval(white, -3.04, 1.167, 0, 0.37, 0.036, 1.24);
  for (const side of [-1, 1]) {
    for (const edge of [0, 0.24]) {
      const sections = profile.slice(edge ? 4 : 3);
      sheet(
        sections.map((s, i) =>
          points(2, (v) => {
            const u = i / (sections.length - 1);
            const theta =
              0.19 -
              0.52 * Math.sin(Math.PI * u) +
              edge +
              v * Math.sin(Math.PI * u) ** 0.6 * (edge ? 0.16 : 0.092);
            return surface(s, side === 1 ? theta : Math.PI - theta, 0.007);
          }),
        ),
        red,
      );
    }
    const arc = points(18, (u) => [
      -2.757 + 0.189 * Math.cos(u * 5.45),
      0.646 + 0.22 * Math.sin(u * 5.45),
      side * 0.068,
    ]);
    for (let i = 1; i < arc.length; i++) rod(white, arc[i - 1], arc[i], 0.012);
    // Tapered wing with a rounded leading edge, red bands and tip lights.
    const section = (z: number) =>
      points(32, (u) => {
        const angle = u * 2 * Math.PI;
        const c =
          (1.34 - 0.127 * z) * Math.sqrt(Math.min(1, (4.49 - z) / 0.26));
        return [
          0.37 - 0.091 * z + Math.cos(angle) * c * 0.5,
          -0.202 +
            0.05 * z +
            c * 0.065 * Math.sin(angle) * (1 + 0.38 * Math.cos(angle)),
          side * z,
        ];
      });
    const spans = [0, 1, 2.38, 2.7, 3.04, 3.44, 3.84, 4.24, 4.36, 4.44, 4.483];
    for (let j = 1; j < spans.length; j++) {
      const tint = [3, 5, 7].includes(j);
      const rows = [section(spans[j - 1]), section(spans[j])];
      for (const row of rows) for (const p of row) p[2] += side * 0.22 * p[0];
      sheet(rows, tint ? red : white);
    }
    oval(
      side === 1 ? red : paint(0x1ac982),
      -0.064,
      0.022,
      side * 4.46,
      0.085,
      0.033,
      0.059,
    );
    rod(alloy, [0.025, -0.25, side * 0.3], [-0.05, -0.91, side * 0.96], 0.029);
    oval(dark, -0.02, -0.938, side * 0.96, 0.154, 0.157, 0.076);
    oval(white, -0.066, -0.85, side * 0.96, 0.302, 0.117, 0.11);
  }
  rod(alloy, [1.72, -0.16, 0], [1.79, -0.86, 0], 0.025);
  oval(dark, 1.78, -0.946, 0, 0.129, 0.135, 0.064);
  oval(white, 1.74, -0.867, 0, 0.269, 0.104, 0.082);
  oval(red, 0.08, 0.29, 0, 0.656, 0.283, 0.389);
  oval(dark, 0.58, 0.25, 0, 0.84, 0.224, 0.427);
  oval(dark, 0.306, 0.51, 0.036, 0.142, 0.25, 0.32);
  oval(dark, 1.02, 0.405, 0, 0.17, 0.126, 0.31);
  for (const s of [-1, 1]) {
    oval(white, 0.51, 0.513, 0.163 * s, 0.162, 0.137, 0.145);
    oval(paint(0xd79c7c), 0.546, 0.656, 0.163 * s, 0.089, 0.092, 0.087);
    oval(dark, 0.518, 0.693, 0.163 * s, 0.099, 0.075, 0.091);
    oval(dark, 0.609, 0.67, 0.163 * s, 0.032, 0.022, 0.09);
    oval(dark, 0.522, 0.656, 0.244 * s, 0.047, 0.061, 0.027);
    rod(white, [0.547, 0.553, 0.25 * s], [0.74, 0.47, 0.25 * s], 0.05);
  }
  glass.transparent = true;
  glass.opacity = 0.48;
  glass.depthWrite = false;
  oval(glass, 0.606, 0.342, 0, 0.79, 0.457, 0.421);
  for (const x of [0.28, 1.12]) {
    const k = Math.sqrt(1 - ((x - 0.606) / 0.79) ** 2);
    const arc = points(24, (u) => [
      x,
      0.342 + 0.465 * k * Math.sin(u * Math.PI),
      0.433 * k * Math.cos(u * Math.PI),
    ]);
    for (let i = 1; i < arc.length; i++) rod(dark, arc[i - 1], arc[i], 0.014);
  }
  oval(dark, 2.126, 0.08, 0, 0.047, 0.155, 0.155);
  oval(white, 2.236, 0.08, 0, 0.229, 0.147, 0.147);
  const rotor = new T.Group();
  rotor.position.set(2.16, 0.08, 0);
  body.add(rotor);
  const blur = new T.MeshBasicMaterial({
    color: 0x192737,
    opacity: 0.27,
    transparent: true,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const blade = new T.Mesh(
      new T.SphereGeometry(1, 16, 8)
        .scale(0.027, 0.515, 0.057)
        .translate(0, 0.51, 0),
      blur,
    );
    blade.rotation.x = (i * Math.PI * 2) / 3;
    rotor.add(blade);
  }
  const disc = new T.Mesh(
    new T.CircleGeometry(1.02, 48),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.075,
      color: 0x607790,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  disc.rotation.y = Math.PI / 2;
  rotor.add(disc);
  return { body, rotor };
}

export function flightWorld(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 80);
  const { body, rotor } = aircraft();
  scene.add(body, new T.HemisphereLight(0xfffaff, 0x88afdf, 1.68));
  const sun = new T.DirectionalLight(0xffebce, 2.42);
  sun.position.set(4, 6, 3);
  scene.add(sun);
  const sky = new T.DirectionalLight(0xbde6ff, 1.67);
  sky.position.set(-2, 3, -4);
  scene.add(sky);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return {
    draw(time: number, reduced: boolean) {
      const t = reduced ? 10 : time;
      const enter = T.MathUtils.smoothstep(t, 0, 0.74);
      const turn = T.MathUtils.smoothstep(t, 0.44, 3.38);
      const cruise = Math.max(0, t - 3.38);
      const unit = Math.min(0.91, camera.aspect);
      const distance = (13.2 - 6 * enter + 2.35 * turn) / unit;
      camera.position.z = distance;
      const scale = 0.35 + enter * 0.65;
      body.scale.setScalar(scale);
      body.rotation.order = "ZYX";
      body.rotation.y = -1.52 + turn * (0.91 + 0.1 * Math.sin(cruise * 0.32));
      body.rotation.x = 0.02 + turn * (0.435 + 0.125 * Math.sin(cruise * 0.61));
      body.rotation.z = 0.12 + turn * (0.072 + 0.035 * Math.sin(cruise * 0.77));
      body.position.set(
        0.43 * turn + 0.21 * Math.sin(cruise * 0.54),
        0.12 * Math.sin(cruise * 0.8) + 0.21 * turn,
        0,
      );
      rotor.rotation.x = time * 58;
      renderer.render(scene, camera);
    },
    dispose() {
      observer.disconnect();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}

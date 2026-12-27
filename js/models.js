/* Procedural 3D assets. Ships point along +X, about 34 units long, +Y up. */
(function (root) {
  "use strict";
  const T = root.THREE, G = root.ASTRION_GFX;
  let panels = null;
  const PI = Math.PI;

  function materials(accent, paint) {
    panels = panels || G.panelTexture();
    const std = (o, scale, bump, tint) => G.detail(new T.MeshStandardMaterial(o), panels, scale, bump, tint);
    const lamp = (c, boost) => { const m = new T.MeshBasicMaterial({ color: c }); m.color.multiplyScalar(boost); return m; };
    return {
      hull: std({ color: new T.Color(0x7d899c).lerp(new T.Color(paint), 0.6), metalness: 0.85, roughness: 0.38 }, 0.04, 0.8, 0.75),
      trim: std({ color: accent, metalness: 0.65, roughness: 0.28, emissive: accent, emissiveIntensity: 0.04 }, 0.055, 0.6, 0.5),
      dark: std({ color: 0x343c4c, metalness: 0.9, roughness: 0.42 }, 0.08, 0.9, 0.7),
      glass: new T.MeshPhysicalMaterial({ color: 0x0b2a45, metalness: 0.9, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.2 }),
      light: lamp(accent, 2),
      white: lamp(0xdff6ff, 1.7),
      red: lamp(0xff2233, 3),
      green: lamp(0x22ff77, 2.5),
    };
  }

  /* ---------- geometry helpers ---------- */
  function add(g, geo, material, x, y, z) {
    const m = new T.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    g.add(m);
    return m;
  }
  /** Extruded and bevelled top-view outline. pts are [x (forward), z (side)]. */
  function plate(g, pts, thick, material, y, bevel) {
    const shape = new T.Shape(pts.map((p) => new T.Vector2(p[0], -p[1])));
    const b = bevel === undefined ? 0.7 : bevel;
    const geo = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 });
    geo.rotateX(-PI / 2);
    return add(g, geo, material, 0, (y || 0) - thick / 2, 0);
  }
  /** Surface of revolution around X. profile = [[x, radius], ...] from tail to nose. */
  const lathe = (profile, seg) => new T.LatheGeometry(profile.map((p) => new T.Vector2(Math.max(0.01, p[1]), p[0])), seg || 32).rotateZ(-PI / 2);
  const ball = (r, sx, sy, sz) => new T.SphereGeometry(r, 32, 20).scale(sx || 1, sy || 1, sz || 1);
  const torus = (r, t, seg) => new T.TorusGeometry(r, t, 12, seg || 64);
  const box = (x, y, z) => new T.BoxGeometry(x, y, z);
  const mirror = (pts) => pts.concat(pts.slice().reverse().filter((p) => p[1] !== 0).map((p) => [p[0], -p[1]]));
  const strip = (g, material, x, y, z, len, w, angle) => { add(g, box(len, 0.28, w || 0.45), material, x, y, z).rotation.y = angle || 0; };

  /** Small raised hardware scattered over a deck. */
  function greebles(g, m, seed, x0, x1, halfZ, y, count) {
    const rand = G.seeded(seed);
    for (let i = 0; i < count / 2; i++) {
      const x = x0 + rand() * (x1 - x0), z = 0.6 + rand() * halfZ;
      const w = 0.7 + rand() * 2.4, d = 0.5 + rand() * 1.4, h = 0.25 + rand() * 0.7;
      const mat = rand() < 0.6 ? m.dark : m.hull, round = rand() < 0.3;
      for (const s of [-1, 1]) add(g, round ? new T.CylinderGeometry(d * 0.6, d * 0.6, h, 10) : box(w, h, d), mat, x, y + h / 2, z * s);
    }
  }
  /** Engine bell; records where the flame starts. */
  function nozzle(g, m, engines, x, y, z, r) {
    add(g, lathe([[-r * 1.3, r * 1.05], [-r * 0.9, r * 1.15], [r * 0.8, r * 0.85], [r * 1.1, r * 0.6]], 28), m.dark, x, y, z);
    add(g, torus(r * 1.08, r * 0.13, 32).rotateY(PI / 2), m.hull, x - r * 1.25, y, z);
    add(g, new T.CircleGeometry(r * 0.85, 28).rotateY(-PI / 2), m.light, x - r * 1.12, y, z);
    engines.push({ x: x - r * 1.35, y, z, r });
  }
  const nav = (g, m, x, y, z) => {
    add(g, ball(0.55), z < 0 ? m.red : m.green, x, y, z);
  };
  const cockpit = (g, m, x, y, r, sx, sy) => {
    add(g, ball(r, sx, sy, 1), m.glass, x, y, 0);
    add(g, torus(r, 0.22, 48).rotateX(PI / 2).scale(sx, 1, 1), m.dark, x, y, 0);
  };

  const builders = {
    pioneer(g, m, e) {
      plate(g, mirror([[18, 0], [-10, 13], [-12.5, 5], [-8, 0]]), 1.8, m.hull);
      plate(g, mirror([[12, 0], [-9, 7], [-11, 0]]), 1.2, m.dark, 1.6);
      add(g, lathe([[-12, 2.6], [-6, 3.6], [4, 3], [14, 1.3], [19, 0]]), m.hull, 0, 2, 0);
      cockpit(g, m, 4, 4.2, 2.3, 2.6, 0.85);
      for (const s of [-1, 1]) {
        add(g, lathe([[-7, 2.4], [0, 2.7], [6, 1.6], [8, 0]]), m.trim, -7, 1.2, 5.6 * s);
        nozzle(g, m, e, -14, 1.2, 5.6 * s, 2);
        strip(g, m.light, 0, 2.5, 5.6 * s, 9, 0.4, 0.42 * s);
        plate(g, [[-1, 11.2 * s], [-9, 13.4 * s], [-11, 10.5 * s], [-7, 10 * s]], 1, m.trim, 0.4, 0.4);
        nav(g, m, -10, 1.6, 13 * s);
      }
      add(g, box(7, 6.5, 0.7), m.trim, -10, 6.6, 0).rotation.z = 0.35;
      greebles(g, m, 1, -10, 1, 4.5, 2.7, 18);
    },
    manta(g, m, e) {
      plate(g, mirror([[14, 0], [12.5, 5], [7, 11], [1, 16], [-7, 23], [-6, 15], [-8, 8], [-12, 4], [-9, 0]]), 1.4, m.hull, 0, 0.9);
      plate(g, mirror([[11, 0], [6, 6], [-3, 9], [-9, 3], [-7, 0]]), 1, m.trim, 1.5);
      add(g, ball(6, 2.1, 0.55, 0.9), m.hull, 0, 2);
      cockpit(g, m, 6, 4.2, 2.4, 2, 0.8);
      add(g, lathe([[-20, 0.15], [-10, 0.9], [0, 1.6], [6, 0]], 20), m.dark, -8, 0.3, 0);
      for (const s of [-1, 1]) {
        add(g, lathe([[-4, 0.9], [1, 1.7], [6, 1], [10, 0]], 20), m.trim, 12, 0, 5.5 * s);
        strip(g, m.light, 0, 2.4, 10 * s, 13, 0.35, 0.65 * s);
        strip(g, m.dark, -4, 1.6, 14 * s, 9, 0.8, 0.85 * s);
        nozzle(g, m, e, -9, 0.9, 4 * s, 1.5);
        nav(g, m, -6.5, 0.8, 22.5 * s);
      }
      greebles(g, m, 2, -6, 2, 5, 2.6, 14);
    },
    trident(g, m, e) {
      add(g, lathe([[-14, 3], [-9, 4.6], [2, 3.8], [12, 2.6], [17, 1.8]], 8), m.hull, 0, 0, 0);
      add(g, lathe([[17, 1.8], [20, 1.4], [27, 0]], 8), m.trim);
      cockpit(g, m, 4, 3.3, 2.1, 2.4, 0.8);
      for (const s of [-1, 1]) {
        add(g, lathe([[-12, 2.2], [-7, 3], [5, 2.2], [12, 1.5]], 8), m.hull, 0, 0, 10 * s);
        add(g, lathe([[12, 1.5], [20, 0]], 8), m.trim, 0, 0, 10 * s);
        plate(g, [[2, 3 * s], [-4, 9 * s], [-10, 9 * s], [-8, 3 * s]], 1.2, m.dark, 0, 0.4);
        add(g, box(2.5, 1.4, 6.5), m.trim, 4, 0, 6 * s);
        for (let k = -6; k <= 6; k += 3) add(g, torus(2.75 - Math.abs(k) * 0.04, 0.22, 24).rotateY(PI / 2), m.dark, k, 0, 10 * s);
        strip(g, m.light, 1, 2.9, 10 * s, 9);
        nozzle(g, m, e, -14, 0, 10 * s, 1.9);
        nav(g, m, -8, 1.2, 12.8 * s);
      }
      nozzle(g, m, e, -16, 0, 0, 2.5);
      greebles(g, m, 3, -9, -1, 2.4, 4, 16);
    },
    halo(g, m, e) {
      add(g, torus(13, 2, 96).rotateY(PI / 2), m.hull, -4, 0, 0);
      add(g, torus(13, 0.55, 96).rotateY(PI / 2), m.light, -1.9, 0, 0);
      add(g, torus(15.2, 0.45, 96).rotateY(PI / 2), m.trim, -4, 0, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        add(g, box(5.5, 2.6, 3.6), i % 3 ? m.dark : m.trim, -4, Math.cos(a) * 13, Math.sin(a) * 13).rotation.x = a;
      }
      add(g, lathe([[-12, 1.8], [-8, 3.4], [-1, 4.6], [9, 3.8], [16, 2], [20, 0]]), m.hull);
      cockpit(g, m, 8, 3.2, 2.3, 2.1, 0.85);
      for (const a of [0, PI / 2, PI, -PI / 2]) add(g, box(2.2, 11, 0.9), m.dark, -4, Math.cos(a) * 7, Math.sin(a) * 7).rotation.x = a;
      add(g, lathe([[0, 0.9], [13, 0.05]], 16), m.trim, 18, 0, 0);
      nozzle(g, m, e, -12, 0, 0, 2.3);
      for (const s of [-1, 1]) { nozzle(g, m, e, -8, 0, 13 * s, 1.3); nav(g, m, -4, 15.8, 0.1 * s); }
      greebles(g, m, 4, -7, 2, 1.8, 4.2, 10);
    },
    bastion(g, m, e) {
      plate(g, mirror([[8, 0], [8, 7.5], [-12, 7.5], [-12, 0]]), 7, m.hull, 0, 1.4);
      add(g, lathe([[0, 8.6], [4, 7.4], [9, 3.5]], 4).rotateX(PI / 4), m.dark, 9.5, 0, 0);
      plate(g, mirror([[5, 0], [2, 4.5], [-7, 4.5], [-7, 0]]), 2.4, m.dark, 6);
      add(g, box(3.5, 1.3, 7), m.glass, 3.4, 7.4, 0);
      for (const s of [-1, 1]) {
        plate(g, [[8, 9 * s], [6, 14 * s], [-11, 14 * s], [-11, 9 * s]], 5.5, m.trim, 0, 1);
        for (let k = -8; k <= 4; k += 4) add(g, box(2.2, 6.9, 5.8), m.dark, k, 0, 11.6 * s);
        add(g, box(10, 2, 2), m.hull, -2, 0, 8.6 * s);
        add(g, lathe([[0, 1.1], [9, 0.9], [11, 0.5]], 14), m.dark, 6, -1.5, 11.5 * s);
        strip(g, m.light, -2, 5.2, 8 * s, 14, 0.5);
        nozzle(g, m, e, -15, 0, 11.5 * s, 2.2);
        nozzle(g, m, e, -15, 0, 3.8 * s, 2.4);
        nav(g, m, 7, 4, 13.6 * s);
      }
      add(g, box(3, 11, 1.2), m.trim, -10, 10, 0).rotation.z = 0.25;
      add(g, new T.CylinderGeometry(0.18, 0.18, 9, 8), m.dark, -5, 11, 2.5);
      add(g, ball(0.6), m.red, -5, 15.6, 2.5);
      greebles(g, m, 5, -11, 7, 6.5, 4.7, 34);
    },
    needle(g, m, e) {
      add(g, lathe([[-10, 3.6], [-4, 3.8], [4, 3], [16, 1.3], [27, 0]]), m.hull);
      add(g, lathe([[-17, 3.2], [-10, 3.6]]), m.dark);
      cockpit(g, m, -1, 3, 1.8, 3.4, 0.9);
      plate(g, mirror([[-4, 0], [-15, 13], [-19, 12.5], [-15, 0]]), 0.8, m.trim, -0.4, 0.4);
      plate(g, mirror([[13, 0], [8, 5], [7, 4.5], [8, 0]]), 0.5, m.trim, 0, 0.25);
      add(g, box(8, 9, 0.6), m.trim, -15, 6, 0).rotation.z = 0.45;
      add(g, torus(4.6, 0.6).rotateY(PI / 2), m.hull, -12, 0, 0);
      add(g, torus(4.6, 0.2).rotateY(PI / 2), m.light, -10.8, 0, 0);
      for (const s of [-1, 1]) {
        add(g, lathe([[-6, 0.9], [3, 1.1], [8, 0]], 16), m.dark, -12, -0.4, 9 * s);
        strip(g, m.light, 6, 2.1, 1.9 * s, 14, 0.3, 0.09 * s);
        nozzle(g, m, e, -19, -0.4, 9 * s, 1.1);
        nav(g, m, -18, 0.4, 12.6 * s);
      }
      nozzle(g, m, e, -19, 0, 0, 2.8);
      greebles(g, m, 6, -12, -6, 2, 3.5, 12);
    },
    twinhull(g, m, e) {
      for (const s of [-1, 1]) {
        add(g, lathe([[-12, 2.8], [-7, 4], [2, 4.1], [11, 2.8], [18, 0]]), m.hull, 0, 0, 9 * s);
        add(g, torus(4.15, 0.5, 40).rotateY(PI / 2), m.trim, -1, 0, 9 * s);
        add(g, torus(3.2, 0.45, 40).rotateY(PI / 2), m.dark, 9, 0, 9 * s);
        add(g, ball(1.7, 2.4, 0.85, 1), m.glass, 7, 3.3, 9 * s);
        strip(g, m.light, -5, 4.2, 9 * s, 7);
        add(g, box(6, 3.5, 0.5), m.trim, -10, 4.8, 9 * s).rotation.z = 0.5;
        nozzle(g, m, e, -15, 0, 9 * s, 2.5);
        nav(g, m, 0, 0, 13.3 * s);
      }
      plate(g, mirror([[8, 0], [6, 7], [2, 7], [3, 0]]), 1.4, m.trim);
      plate(g, mirror([[-2, 0], [-4, 7], [-12, 7], [-10, 0]]), 1.8, m.dark);
      add(g, ball(3.8, 1.5, 0.9, 1), m.hull, 5, 0.8);
      cockpit(g, m, 6.5, 3.4, 2, 1.6, 0.8);
      add(g, lathe([[0, 0.7], [10, 0.5]], 12), m.dark, 9, 0, 0);
      greebles(g, m, 7, -10, -3, 5, 1.4, 16);
    },
    saucer(g, m, e) {
      const disc = (profile, material, y) => add(g, new T.LatheGeometry(profile.map((p) => new T.Vector2(p[0], p[1])), 72), material, 0, y || 0, 0);
      disc([[0.1, -3.4], [7, -3], [13, -1.6], [16, -0.3], [16, 0.5], [13, 1.4], [8, 2.6], [0.1, 2.8]], m.hull);
      add(g, torus(16, 0.65, 96).rotateX(PI / 2), m.trim);
      add(g, torus(11.5, 0.3, 96).rotateX(PI / 2), m.light, 0, 1.9);
      add(g, torus(7, 0.7, 72).rotateX(PI / 2), m.dark, 0, 2.7);
      add(g, new T.SphereGeometry(6.4, 48, 24, 0, PI * 2, 0, PI / 2), m.glass, 0, 2.6);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2;
        add(g, ball(0.7), m.white, Math.cos(a) * 14, 1.2, Math.sin(a) * 14);
        add(g, box(5, 0.35, 0.35), m.dark, Math.cos(a) * 11, 2, Math.sin(a) * 11).rotation.y = -a;
      }
      add(g, box(7, 1.6, 3), m.trim, 17, 0, 0);
      for (const s of [-1, 1]) { nozzle(g, m, e, -15, -0.8, 4.5 * s, 1.5); nav(g, m, 0, 0.6, 16.6 * s); }
    },
    scythe(g, m, e) {
      plate(g, mirror([[2, 0], [6, 8], [21, 18.5], [3, 17.5], [-9, 10.5], [-13, 0]]), 1.3, m.hull);
      plate(g, mirror([[0, 0], [3, 7], [10, 13], [-1, 12], [-8, 6], [-9, 0]]), 0.9, m.dark, 1.3);
      add(g, lathe([[-12, 3], [-5, 3.8], [3, 2.8], [13, 0]]), m.hull, 0, 1.4, 0);
      cockpit(g, m, -2, 4.6, 2.2, 2.6, 0.85);
      for (const s of [-1, 1]) {
        add(g, lathe([[-4, 0.8], [4, 1.1], [12, 0.45], [15, 0.2]], 14), m.trim, 8, 0, 17.8 * s);
        add(g, ball(0.6), m.light, 23.5, 0, 17.8 * s);
        strip(g, m.light, 9, 1.4, 12 * s, 14, 0.35, -0.64 * s);
        nozzle(g, m, e, -11, 0, 9 * s, 1.8);
        nav(g, m, 3, 1.5, 17 * s);
      }
      add(g, box(6, 4.5, 0.5), m.trim, -9, 5.5, 0).rotation.z = 0.5;
      nozzle(g, m, e, -15, 1, 0, 2.6);
      greebles(g, m, 9, -9, -3, 6, 2.2, 16);
    },
    monolith(g, m, e) {
      const crystal = new T.MeshPhysicalMaterial({ color: 0xffe9a0, emissive: 0xffa800, emissiveIntensity: 0.4, metalness: 0.15, roughness: 0.08, clearcoat: 1, flatShading: true });
      add(g, new T.OctahedronGeometry(6.5).scale(2.3, 0.95, 0.95), crystal);
      for (const x of [-7, 7]) add(g, torus(6, 0.65, 8).rotateY(PI / 2), m.dark, x, 0, 0);
      for (const [y, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const py = y * 8, pz = z * 11;
        add(g, lathe([[-12, 0.4], [-8, 2.1], [4, 1.7], [15, 0]], 6), m.hull, -2, py, pz);
        add(g, box(13, 0.3, 0.3), m.light, -3, py + (y || 0) * 1.9 + (z ? 1.9 : 0), pz);
        add(g, box(1.6, Math.abs(py) || 0.8, Math.abs(pz) || 0.8), m.dark, -7, py / 2, pz / 2);
        add(g, box(1.6, Math.abs(py) || 0.8, Math.abs(pz) || 0.8), m.trim, 3, py / 2, pz / 2);
        if (z) nav(g, m, 4, 1.6, pz + z * 1.4);
      }
      nozzle(g, m, e, -14, 0, 0, 2.4);
      for (const s of [-1, 1]) nozzle(g, m, e, -15, 0, 11 * s, 1.2);
    },
  };

  /** Merge static parts per material: one draw call each. */
  function merge(src) {
    src.updateMatrixWorld(true);
    const buckets = new Map();
    src.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld);
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      buckets.get(o.material).push(geo);
      o.geometry.dispose();
    });
    const out = new T.Group();
    for (const [material, list] of buckets) {
      const mesh = new T.Mesh(T.BufferGeometryUtils.mergeBufferGeometries(list), material);
      mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
      list.forEach((g) => g.dispose());
      out.add(mesh);
    }
    return out;
  }

  function flameMaterial(color, boost) {
    const c = new T.Color(color).multiplyScalar(boost);
    return new T.ShaderMaterial({
      uniforms: { color: { value: c }, time: { value: 0 } },
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: "varying float vK; uniform float time; void main(){ vK = -position.x/10.0; vec3 p = position; p.yz *= 1.0 + 0.12*sin(time*45.0 + position.x*2.2)*vK; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }",
      fragmentShader: "uniform vec3 color; uniform float time; varying float vK; void main(){ float a = pow(clamp(1.0-vK,0.0,1.0), 1.6) * (0.82 + 0.18*sin(vK*26.0 - time*38.0)); gl_FragColor = vec4(color, a); }",
    });
  }

  function makeShip(def) {
    const m = materials(def.color, def.paint), raw = new T.Group(), engines = [];
    builders[def.id](raw, m, engines);
    for (const e of engines) for (const k of [0.3, 0.8]) add(raw, torus(e.r * 1.2, e.r * 0.12, 24).rotateY(PI / 2), m.trim, e.x + e.r * (0.4 + k), e.y, e.z);
    const used = new Set(raw.children.map((c) => c.material));
    const g = merge(raw);
    for (const k in m) if (!used.has(m[k])) m[k].dispose();
    const outer = flameMaterial(def.color, 1.5), inner = flameMaterial(0xeaf8ff, 1.8);
    const flames = engines.map((e) => {
      const f = new T.Group();
      for (const [r, len, mat] of [[e.r * 0.95, 10, outer], [e.r * 0.45, 6, inner]]) {
        const geo = new T.CylinderGeometry(r, 0.05, len, 20, 6, true).rotateZ(-PI / 2).translate(-len / 2, 0, 0);
        f.add(new T.Mesh(geo, mat));
      }
      f.position.set(e.x, e.y, e.z);
      g.add(f);
      const glow = G.glowSprite(def.color, e.r * 3.6, 0.5);
      glow.position.set(e.x - 1, e.y, e.z);
      g.add(glow);
      return f;
    });
    Object.assign(g.userData, { flames, engines, flameMats: [outer, inner], color: def.color });
    return g;
  }

  /* ---------- asteroids ---------- */
  function noise3(seed) {
    const hash = (x, y, z) => {
      let h = (x * 374761393 + y * 668265263 + z * 1274126177 + seed * 1013) | 0;
      h = Math.imul(h ^ (h >>> 13), 1103515245);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    };
    const lerp = (a, b, t) => a + (b - a) * t;
    return (x, y, z) => {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      let fx = x - xi, fy = y - yi, fz = z - zi;
      fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); fz *= fz * (3 - 2 * fz);
      const c = (dy, dz) => lerp(hash(xi, yi + dy, zi + dz), hash(xi + 1, yi + dy, zi + dz), fx);
      return lerp(lerp(c(0, 0), c(1, 0), fy), lerp(c(0, 1), c(1, 1), fy), fz);
    };
  }

  /** Irregular cratered rock of roughly unit radius. */
  function rockGeometry(seed, detail) {
    const rand = G.seeded(seed + 3), noise = noise3(seed + 1);
    let geo = new T.IcosahedronGeometry(1, detail);
    geo.deleteAttribute("uv");
    geo.deleteAttribute("normal");
    geo = T.BufferGeometryUtils.mergeVertices(geo);
    const craters = Array.from({ length: 22 }, () => ({
      d: new T.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
      r: 0.09 + Math.pow(rand(), 3) * 0.5,
    }));
    const stretch = new T.Vector3(0.88 + rand() * 0.26, 0.82 + rand() * 0.24, 0.88 + rand() * 0.26);
    const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3), v = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const n = (f) => noise(v.x * f + 9, v.y * f + 9, v.z * f + 9);
      const ridge = 1 - Math.abs(n(3.1) * 2 - 1);
      let h = 1 + (n(1.3) - 0.5) * 0.55 + ridge * 0.12 - 0.07 + (n(6.5) - 0.5) * 0.09 + (n(13) - 0.5) * 0.045 + (n(27) - 0.5) * 0.022;
      let shade = 0.55 + n(2.2) * 0.6 + (n(9) - 0.5) * 0.3;
      for (const c of craters) {
        const d = v.distanceTo(c.d) / c.r;
        if (d < 1) { h -= (1 - d * d) * c.r * 0.22; shade -= (1 - d) * 0.22; }
        else if (d < 1.35) { const rim = Math.max(0, 1 - Math.abs(d - 1.12) / 0.23); h += rim * c.r * 0.07; shade += rim * 0.18; }
      }
      shade = Math.max(0.18, shade * Math.min(1.15, Math.max(0.6, 1 + (h - 1) * 0.9))); // darker hollows
      v.multiplyScalar(h).multiply(stretch);
      pos.setXYZ(i, v.x, v.y, v.z);
      const warm = n(1.7) - 0.5;
      colors.set([shade * (1 + warm * 0.12), shade, shade * (1 - warm * 0.12)], i * 3);
    }
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function makeUfo() {
    const m = materials(0xd946ef), g = new T.Group();
    add(g, new T.LatheGeometry([[0.1, -5], [8, -4], [15, -1.6], [18.5, 0], [15, 1.4], [9, 3], [0.1, 3.4]].map((p) => new T.Vector2(p[0], p[1])), 48), m.dark);
    add(g, torus(18.3, 0.6).rotateX(PI / 2), m.light);
    add(g, torus(9, 0.8, 48).rotateX(PI / 2), m.hull, 0, 3);
    add(g, ball(7.5, 1, 0.8, 1), m.glass, 0, 3.6);
    for (let i = 0; i < 10; i++) add(g, ball(1), m.red, Math.cos((i / 10) * PI * 2) * 14, 1.6, Math.sin((i / 10) * PI * 2) * 14);
    const out = merge(g);
    out.add(G.glowSprite(0xd946ef, 55, 0.7));
    return out;
  }

  root.ASTRION_MODELS = { makeShip, rockGeometry, makeUfo };
})(window);

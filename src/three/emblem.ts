import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, BufferGeometry, Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Group,
  MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Path, PerspectiveCamera, PMREMGenerator, PointLight,
  Scene, Shape, SRGBColorSpace, TorusGeometry, Vector2, WebGLRenderer,
} from "three";

/**
 * Logo Joverse dalam bentuk 3D: huruf J perak, ubin blok, dan buku terbuka.
 * Latar kanvas transparan supaya menyatu dengan halaman.
 */
export interface Emblem {
  resize(size: number, pixelRatio: number): void;
  setPointer(x: number, y: number): void;
  setRunning(running: boolean): void;
  dispose(): void;
}
export interface EmblemOptions {
  onReady?: () => void;
  onTooSlow?: () => void;
}

const BLUE = "#2b5cff";

/* ---------- Bentuk ---------- */

/** Huruf J tebal dengan sudut terpotong, mengikuti logo. */
function letterJ(): Shape {
  const s = new Shape();
  const points: [number, number][] = [
    [-0.72, 1.5], [1.02, 1.5], [1.02, -0.72], [0.56, -1.24], [-0.72, -1.24], [-1.2, -0.74],
    [-1.2, -0.12], [-0.5, -0.12], [-0.5, -0.5], [-0.38, -0.62], [0.16, -0.62], [0.3, -0.48], [0.3, 0.86], [-0.72, 0.86],
  ];
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

function tile(): Shape {
  const a = 0.4, b = 0.125;
  const s = new Shape();
  s.moveTo(-a, -a).lineTo(a, -a).lineTo(a, a).lineTo(-a, a).closePath();
  const hole = new Path();
  hole.moveTo(-b, -b).lineTo(-b, b).lineTo(b, b).lineTo(b, -b).closePath();
  s.holes.push(hole);
  return s;
}

const SEGMENTS = 28;

/**
 * Setengah buku: penampang melengkung dari punggung buku ke tepi luar, ditarik sepanjang halaman.
 * lift mengatur tinggi lengkungan, reach lebar halaman.
 */
function leaf(side: 1 | -1, lift: number, reach: number, thick: number, depth: number, drop: number): BufferGeometry {
  const curve = (t: number) => Math.sin(Math.pow(t, 0.62) * Math.PI) * lift + t * t * drop;
  const s = new Shape();
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    if (i) s.lineTo(side * t * reach, curve(t));
    else s.moveTo(0, curve(0));
  }
  for (let i = SEGMENTS; i >= 0; i--) {
    const t = i / SEGMENTS;
    s.lineTo(side * t * reach, curve(t) - thick);
  }
  s.closePath();
  return new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -depth / 2);
}

/* ---------- Pantulan ---------- */

/** Ruang studio kecil: panel putih dan biru yang terpantul di permukaan logam. */
function studio(renderer: WebGLRenderer) {
  const room = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const wall = new Mesh(box, new MeshBasicMaterial({ color: "#070c1d", side: BackSide }));
  wall.scale.setScalar(20);
  room.add(wall);
  const panel = (color: string, power: number, at: [number, number, number], size: [number, number, number]) => {
    const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    m.position.set(...at);
    m.scale.set(...size);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel("#ffffff", 9, [-5, 7, 5], [5, 2.4, 0.1]);
  // Panel besar di belakang kamera: ini yang membuat muka huruf tampak perak.
  panel("#f1f5ff", 2.6, [-5.6, 2.2, 7.4], [7, 5, 0.1]);
  panel("#a9bdf0", 1.1, [0, -1.6, 9], [16, 7, 0.1]);
  panel("#dfe8ff", 4, [6, 3, 7], [1.6, 6, 0.1]);
  panel("#dfe8ff", 2.2, [-8, 0, 4], [2, 7, 0.1]);
  panel(BLUE, 9, [8, -1, -3], [4, 7, 0.1]);
  panel(BLUE, 7, [-7, -4, -5], [6, 4, 0.1]);
  panel("#7fa4ff", 3, [0, -7, 5], [8, 2, 0.1]);
  const maker = new PMREMGenerator(renderer);
  const target = maker.fromScene(room, 0.03);
  maker.dispose();
  room.traverse((o) => o instanceof Mesh && (o.material as MeshBasicMaterial).dispose());
  box.dispose();
  return target;
}

/* ---------- Adegan ---------- */

export function createEmblem(canvas: HTMLCanvasElement, options: EmblemOptions = {}): Emblem {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const environment = studio(renderer);
  scene.environment = environment.texture;
  const camera = new PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0, 1.15, 11.2);
  camera.lookAt(0, -0.2, 0);

  const key = new DirectionalLight("#ffffff", 2.2);
  key.position.set(-4, 6, 6);
  const rim = new DirectionalLight("#4f7dff", 5);
  rim.position.set(5, 2, -5);
  scene.add(key, rim);

  const silver = new MeshPhysicalMaterial({ color: "#eef2fb", metalness: 0.92, roughness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.12 });
  const edge = new MeshStandardMaterial({ color: BLUE, metalness: 0.85, roughness: 0.24, emissive: BLUE, emissiveIntensity: 0.28 });
  const paper = new MeshStandardMaterial({ color: "#9fb2e0", metalness: 0.35, roughness: 0.4 });
  const paperEdge = new MeshStandardMaterial({ color: "#5f79bd", metalness: 0.5, roughness: 0.38 });
  const cover = new MeshPhysicalMaterial({ color: "#1b3fc4", metalness: 0.7, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.2 });
  const light = new MeshBasicMaterial({ color: "#6f98ff" });

  const root = new Group();
  scene.add(root);

  /* Huruf dan ubin: muka perak, sisi biru. */
  const mark = new Group();
  const solid = { bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 3 };
  const j = new Mesh(new ExtrudeGeometry(letterJ(), { ...solid, depth: 0.5 }).translate(0, 0, -0.25), [silver, edge]);
  // Miring sedikit ke kanan seperti di logo.
  j.geometry.applyMatrix4(j.matrix.clone().makeShear(0, 0, 0.14, 0, 0, 0));
  j.geometry.computeVertexNormals();
  const square = new Mesh(new ExtrudeGeometry(tile(), { ...solid, depth: 0.3, bevelSize: 0.04, bevelThickness: 0.05 }).translate(0, 0, -0.15), [silver, edge]);
  mark.add(j, square);
  root.add(mark);

  /* Buku */
  const book = new Group();
  const SHEETS = 6;
  for (const side of [1, -1] as const) {
    for (let i = 0; i < SHEETS; i++) {
      const k = i / (SHEETS - 1);
      const sheet = new Mesh(leaf(side, 0.2 + k * 0.26, 2.66 - k * 0.1, 0.035, 2.1, 0.04 + k * 0.3), i === SHEETS - 1 ? paper : paperEdge);
      sheet.position.y = k * 0.1;
      book.add(sheet);
    }
    const back = new Mesh(leaf(side, 0.13, 2.84, 0.09, 2.3, -0.02), cover);
    back.position.y = -0.06;
    book.add(back);
  }
  book.position.set(0, -2.02, 0);
  book.scale.setScalar(0.84);
  root.add(book);

  /* Cahaya dari lipatan buku */
  const glow = new PointLight("#3d6dff", 15, 7, 1.6);
  glow.position.set(0, -1.3, 0.35);
  root.add(glow);

  /* Garis orbit */
  const ring = new Mesh(new TorusGeometry(2.62, 0.014, 10, 160), light);
  const ring2 = new Mesh(new TorusGeometry(2.78, 0.006, 8, 160), light);
  const orbit = new Group();
  orbit.add(ring, ring2);
  orbit.position.y = 0.05;
  orbit.rotation.set(1.28, 0.34, 0);
  root.add(orbit);

  /* ---------- Gerak ---------- */

  const pointer = new Vector2(), eased = new Vector2();
  let frame = 0, last = 0, time = 0, slow = 0, seen = 0, ready = false;

  function pose() {
    const float = Math.sin(time * 1.1);
    root.rotation.y = -0.34 + Math.sin(time * 0.45) * 0.16 + eased.x * 0.4;
    root.rotation.x = 0.1 - eased.y * 0.16;
    mark.position.set(-0.25, 0.5 + float * 0.07, 0);
    square.position.set(1.95, 0.72 + Math.sin(time * 1.1 + 1) * 0.09, 0.1);
    square.rotation.set(0, Math.sin(time * 0.7) * 0.35, -0.24);
    orbit.rotation.z = time * 0.12;
  }

  function draw(now: number) {
    const raw = last ? now - last : 0;
    const dt = Math.min(0.05, raw / 1000);
    last = now;
    // Gambar pertama persis sama dengan gambar diam, jadi pergantiannya tidak terlihat.
    time += dt;
    eased.lerp(pointer, Math.min(1, dt * 4));
    pose();
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      options.onReady?.();
    }
    // Perangkat yang terus di bawah 24 fps kembali memakai gambar diam.
    if (raw > 0 && raw < 400 && ++seen > 30) {
      slow = MathUtils.clamp(slow + (raw > 42 ? 1 : -1), 0, 99);
      if (slow > 70) options.onTooSlow?.();
    }
  }
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    draw(now);
  };

  return {
    resize(size, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(size, size, false);
      pose();
      renderer.render(scene, camera);
    },
    setPointer(x, y) {
      pointer.set(x, y);
    },
    setRunning(running) {
      if (running === Boolean(frame)) return;
      if (running) {
        last = 0;
        frame = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      scene.traverse((o) => o instanceof Mesh && o.geometry.dispose());
      for (const m of [silver, edge, paper, paperEdge, cover, light]) m.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}

import {
  AdditiveBlending, BackSide, BoxGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, FogExp2,
  Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, Plane, PlaneGeometry, PointLight, Raycaster, Scene, ShaderMaterial, SphereGeometry,
  SRGBColorSpace, ACESFilmicToneMapping, Vector2, Vector3, WebGLRenderer,
} from "three";

/**
 * Dunia blok di beranda: pulau yang tersusun dari kolom blok, laut, desa, dan suar di puncak.
 * Semua blok sejenis digambar dalam satu panggilan (instancing) supaya ringan di HP.
 */
export interface World {
  resize(width: number, height: number, pixelRatio: number): void;
  setScroll(progress: number): void;
  setPointer(x: number, y: number): void;
  setRunning(running: boolean): void;
  dispose(): void;
}

export interface WorldOptions {
  /** Tahap yang ditampilkan, untuk gambar diam di bagian kemampuan. */
  parts?: { nature?: boolean; village?: boolean; route?: boolean; lights?: boolean };
  /** Gambar diam: tanpa animasi masuk. */
  still?: boolean;
  camera?: { from: [number, number, number]; look: [number, number, number]; fov?: number };
  onReady?: () => void;
  onTooSlow?: () => void;
}

const SIZE = 84;
const SEA = 0.55;
const HORIZON = new Color("#3f62a6");
const SKY_TOP = new Color("#04081a");

/* ---------- Bentuk pulau ---------- */

function hash(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function noise(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return MathUtils.lerp(
    MathUtils.lerp(hash(ix, iz), hash(ix + 1, iz), u),
    MathUtils.lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u),
    v
  );
}
const fbm = (x: number, z: number) => noise(x, z) * 0.55 + noise(x * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, z * 4.3) * 0.16;

const PEAK = new Vector2(9, -11);
const VILLAGE = new Vector2(-7, 9);

/** Tinggi kolom di satu petak, dibulatkan ke setengah blok. */
function heightAt(x: number, z: number): number {
  const r = Math.hypot(x * 0.92, z) / (SIZE * 0.44);
  const coast = 1 - MathUtils.smoothstep(r + (fbm(x * 0.09 + 9, z * 0.09) - 0.5) * 0.75, 0.5, 1);
  if (coast <= 0.02) return 0;
  const d = Math.hypot(x - PEAK.x, z - PEAK.y);
  const ridge = 1 - Math.abs(fbm(x * 0.07, z * 0.07 + 4) * 2 - 1);
  let h = 0.7 + coast * 1.6 + fbm(x * 0.12, z * 0.12) * 2.4 * coast;
  h += Math.exp(-(d * d) / 95) * 15 * (0.55 + ridge * 0.6);
  h += Math.exp(-((x + 17) ** 2 + (z + 13) ** 2) / 60) * 8 * (0.5 + ridge * 0.6);
  // Dataran desa dan teluk di depannya.
  const flat = Math.exp(-((x - VILLAGE.x) ** 2 + (z - VILLAGE.y) ** 2) / 62);
  h = MathUtils.lerp(h, 1.5, Math.min(1, flat * 1.35));
  const bay = Math.exp(-((x - 9) ** 2 + (z - 15) ** 2) / 34);
  h -= bay * 4.2;
  return Math.max(0, Math.round(h * 2) / 2);
}

interface Cell { x: number; z: number; h: number }

function layout() {
  const cells: Cell[] = [];
  const half = SIZE / 2;
  for (let x = -half; x < half; x++) {
    for (let z = -half; z < half; z++) {
      const h = heightAt(x, z);
      if (h >= 0.5) cells.push({ x, z, h });
    }
  }
  return cells;
}

/* ---------- Material blok ---------- */

interface Shared {
  uBuild: { value: number };
  uMouse: { value: Vector3 };
  uTime: { value: number };
}

/** Kolom naik dari dasar saat dibangun dan terangkat sedikit di sekitar kursor. */
const RISE = `
  attribute float aDelay;
  uniform float uBuild; uniform vec3 uMouse;
  float rise(vec3 base) {
    float t = clamp((uBuild - aDelay) / 0.32, 0.0, 1.0);
    float up = 1.0 - pow(1.0 - t, 3.0);
    float near = exp(-dot(base.xz - uMouse.xz, base.xz - uMouse.xz) / 7.0) * uMouse.y;
    return mix(-14.0, 0.0, up) + near * 0.8;
  }`;

function blockMaterial(shared: Shared, studs: boolean, params: ConstructorParameters<typeof MeshStandardMaterial>[0]) {
  const material = new MeshStandardMaterial({ roughness: 0.82, metalness: 0.05, ...params });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${RISE}\nvarying vec2 vStud; varying float vTop; varying float vNear;`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vec3 base = instanceMatrix[3].xyz;
         vStud = uv; vTop = step(0.9, normal.y);
         vNear = exp(-dot(base.xz - uMouse.xz, base.xz - uMouse.xz) / 7.0) * uMouse.y;`
      )
      .replace(
        "#include <project_vertex>",
        `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
         mvPosition.y += rise(base);
         mvPosition = modelViewMatrix * mvPosition;
         gl_Position = projectionMatrix * mvPosition;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vStud; varying float vTop; varying float vNear;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         ${
           studs
             ? `vec2 p = vStud - 0.5; float d = length(p);
         float edge = fwidth(d) * 1.2;
         float stud = 1.0 - smoothstep(0.3 - edge, 0.3 + edge, d);
         float shade = smoothstep(0.42, 0.3, length(p - vec2(0.05, -0.05))) * (1.0 - stud);
         float fade = clamp(1.0 - fwidth(vStud.x) * 7.0, 0.0, 1.0) * vTop;
         diffuseColor.rgb *= 1.0 + fade * (stud * 0.16 - shade * 0.34);
         vec2 e = smoothstep(vec2(0.0), vec2(0.03) + fwidth(vStud), 0.5 - abs(p));
         diffuseColor.rgb *= mix(1.0, 0.72 + 0.28 * min(e.x, e.y), clamp(1.0 - fwidth(vStud.x) * 9.0, 0.0, 1.0));`
             : ""
         }`
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.05, 0.22, 1.0) * vNear * 0.55;"
      );
  };
  return material;
}

/** Kumpulkan posisi dulu, lalu jadikan satu InstancedMesh. */
class Batch {
  private items: { m: Matrix4; c: Color; delay: number }[] = [];
  add(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: Color, delay: number, turn = 0) {
    const m = new Matrix4().makeRotationY(turn).scale(new Vector3(sx, sy, sz)).setPosition(x, y, z);
    this.items.push({ m, c: color, delay });
  }
  build(geometry: BoxGeometry | ConeGeometry | CylinderGeometry, material: MeshStandardMaterial): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, Math.max(1, this.items.length));
    const delays = new Float32Array(mesh.count);
    this.items.forEach((item, i) => {
      mesh.setMatrixAt(i, item.m);
      mesh.setColorAt(i, item.c);
      delays[i] = item.delay;
    });
    if (this.items.length === 0) mesh.visible = false;
    geometry.setAttribute("aDelay", new InstancedBufferAttribute(delays, 1));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}

/* ---------- Dunia ---------- */

export function createWorld(canvas: HTMLCanvasElement, options: WorldOptions = {}): World {
  const parts = { nature: true, village: true, route: true, lights: true, ...options.parts };
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  scene.fog = new FogExp2(HORIZON, 0.0072);
  const camera = new PerspectiveCamera(options.camera?.fov ?? 34, 1, 1, 420);

  const shared: Shared = {
    uBuild: { value: options.still ? 2 : 0 },
    uMouse: { value: new Vector3(0, 0, 0) },
    uTime: { value: 0 },
  };

  /* Langit: malam di atas, sisa cahaya biru di cakrawala. */
  const sky = new Mesh(
    new SphereGeometry(240, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { top: { value: SKY_TOP }, horizon: { value: HORIZON }, glow: { value: new Color("#ffd2a6") } },
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `
        uniform vec3 top; uniform vec3 horizon; uniform vec3 glow; varying vec3 vDir;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        void main(){
          vec3 d = normalize(vDir);
          float y = max(d.y, 0.0);
          vec3 c = mix(horizon, top, pow(smoothstep(0.0, 0.42, y), 0.6));
          float sun = max(dot(d, normalize(vec3(-0.28, 0.03, -0.96))), 0.0);
          c += glow * (pow(sun, 9.0) * 0.34 + pow(sun, 70.0) * 0.45) * smoothstep(0.32, 0.0, y);
          vec2 g = vec2(atan(d.z, d.x) * 60.0, d.y * 95.0);
          float s = h(floor(g));
          float r = length(fract(g) - 0.5);
          c += vec3(0.75, 0.85, 1.0) * step(0.982, s) * smoothstep(0.17, 0.0, r) * smoothstep(0.1, 0.45, y) * (0.35 + s * 0.4);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  scene.add(sky);

  scene.add(new HemisphereLight("#8fb0ee", "#101a33", 1.0));
  const sun = new DirectionalLight("#ffdcb8", 4.6);
  sun.position.set(-38, 25, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 130 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun);
  const fill = new DirectionalLight("#6f95ee", 0.9);
  fill.position.set(30, 18, 34);
  scene.add(fill);

  /* Pulau */
  const cells = layout();
  const byKey = new Map(cells.map((c) => [`${c.x},${c.z}`, c.h]));
  const ground = (x: number, z: number) => byKey.get(`${Math.round(x)},${Math.round(z)}`) ?? 0;
  const delayOf = (x: number, z: number) => Math.min(0.66, (Math.hypot(x - VILLAGE.x, z - VILLAGE.y) / SIZE) * 1.05 + hash(x, z) * 0.07);

  const terrain = new Batch();
  const sand = new Color("#c9c3b4"), grass = new Color("#3f7d6c"), grass2 = new Color("#559a7f");
  const rock = new Color("#7d7f8c"), rock2 = new Color("#a19fa6"), snow = new Color("#ffffff");
  const bare = new Color("#5d6f97"), bare2 = new Color("#7385ab");
  for (const { x, z, h } of cells) {
    const k = hash(x + 3, z + 7);
    const steep = Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => Math.abs(h - ground(x + a, z + b))));
    let color: Color;
    if (!parts.nature) color = bare.clone().lerp(bare2, k);
    else if (h > 9.5 + k * 2.5) color = snow.clone();
    else if (h > 5.5 + k * 1.5 || steep >= 2) color = rock.clone().lerp(rock2, k);
    else if (h <= 1) color = sand.clone();
    else color = grass.clone().lerp(grass2, k);
    color.multiplyScalar(0.92 + k * 0.16);
    terrain.add(x, h / 2 - 1, z, 0.985, h + 2, 0.985, color, delayOf(x, z));
  }
  const box = () => new BoxGeometry(1, 1, 1);
  scene.add(terrain.build(box(), blockMaterial(shared, true, {})));

  /* Pohon pinus dari tiga balok bertumpuk */
  if (parts.nature) {
    const trees = new Batch();
    const trunk = new Color("#3b3a4a"), leafA = new Color("#205a52"), leafB = new Color("#3b8570");
    for (const { x, z, h } of cells) {
      const k = hash(x * 1.7 + 11, z * 2.3 + 5);
      const inVillage = Math.hypot(x - VILLAGE.x, z - VILLAGE.y) < 6.4;
      if (h < 1.5 || h > 7 || inVillage || z > 17 || k > noise(x * 0.17, z * 0.17) ** 2 * 0.42) continue;
      const s = 0.6 + hash(z, x) * 0.55;
      const delay = delayOf(x, z) + 0.16;
      const leaf = leafA.clone().lerp(leafB, hash(x + 1, z));
      trees.add(x, h + 0.3 * s, z, 0.2 * s, 0.6 * s, 0.2 * s, trunk, delay);
      trees.add(x, h + 0.85 * s, z, 1.05 * s, 0.6 * s, 1.05 * s, leaf, delay + 0.03, k * 8);
      trees.add(x, h + 1.4 * s, z, 0.76 * s, 0.6 * s, 0.76 * s, leaf, delay + 0.06, k * 8);
      trees.add(x, h + 1.95 * s, z, 0.42 * s, 0.65 * s, 0.42 * s, leaf, delay + 0.09, k * 8);
    }
    scene.add(trees.build(box(), blockMaterial(shared, false, {})));
  }

  const amber = new Color("#ff9a3d");
  const glows = new Batch();
  const solids = new Batch();
  const roofs = new Batch();

  /* Desa */
  if (parts.village) {
    const wall = new Color("#dfe3ea"), wood = new Color("#4b4559"), roof = new Color("#2b4fb8"), roof2 = new Color("#24386f");
    const homes: [number, number, number, number, number][] = [
      [-11, 6, 2.4, 1.9, 0], [-7, 5, 2.8, 2.6, 1], [-3.2, 6.4, 2.2, 1.8, 0], [-11.4, 10.2, 2.2, 2.2, 1], [-2.6, 10.4, 2.4, 2, 1], [-7.4, 12.4, 2.6, 1.9, 0],
    ];
    for (const [x, z, w, tall, turned] of homes) {
      const y = Math.max(1, ground(x, z));
      const t = 0.62;
      const [sx, sz] = turned ? [w * 0.8, w] : [w, w * 0.8];
      solids.add(x, y + tall / 2, z, sx, tall, sz, wall, t);
      solids.add(x, y + 0.12, z, sx + 0.3, 0.24, sz + 0.3, wood, t);
      roofs.add(x, y + tall + 0.62, z, (sx + 0.7) * 0.72, 1.25, (sz + 0.7) * 0.72, w > 2.5 ? roof : roof2, t + 0.1, Math.PI / 4);
      solids.add(x + sx * 0.28, y + tall + 0.75, z - sz * 0.12, 0.3, 1, 0.3, wood, t + 0.08);
      for (const s of [-0.26, 0.26]) {
        glows.add(x + s * sx, y + tall * 0.58, z + sz / 2, 0.42, 0.5, 0.08, amber, t + 0.1);
        glows.add(x + sx / 2, y + tall * 0.58, z + s * sz, 0.08, 0.5, 0.42, amber, t + 0.1);
      }
      solids.add(x, y + 0.45, z + sz / 2, 0.42, 0.9, 0.12, wood, t + 0.05);
    }
    // Dermaga ke teluk
    for (let i = 0; i < 9; i++) {
      solids.add(0.6 + i, 1.25, 11.6, 0.9, 0.16, 1.5, wood, 0.6 + i * 0.02);
      if (i % 3 === 0) for (const s of [-0.7, 0.7]) solids.add(0.6 + i, 0.9, 11.6 + s, 0.2, 1.7, 0.2, wood, 0.6 + i * 0.02);
    }
    glows.add(8.6, 2, 10.9, 0.26, 0.34, 0.26, amber, 0.82);
    solids.add(8.6, 1.5, 10.9, 0.1, 0.9, 0.1, wood, 0.78);
  }

  /* Rute checkpoint dari desa ke puncak */
  if (parts.route) {
    const deck = new Color("#c4d0ea"), pole = new Color("#1f55ff");
    const route: [number, number][] = [[-3, 3], [1, 0.5], [4.5, -2.5], [2.5, -6.5], [5.5, -9.5]];
    route.forEach(([x, z], i) => {
      const y = Math.max(...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => ground(x + a, z + b)))) + 0.15;
      const t = 0.66 + i * 0.05;
      solids.add(x, y, z, 2, 0.3, 2, deck, t);
      solids.add(x - 0.8, y + 1.1, z, 0.12, 2.1, 0.12, deck, t);
      glows.add(x - 0.32, y + 1.8, z, 0.85, 0.6, 0.06, pole, t + 0.05);
    });
  }
  scene.add(solids.build(box(), blockMaterial(shared, false, {})));
  scene.add(roofs.build(new ConeGeometry(1, 1, 4), blockMaterial(shared, false, { flatShading: true })));
  const glowMaterial = blockMaterial(shared, false, { emissive: "#ffffff", emissiveIntensity: 1 });
  const inject = glowMaterial.onBeforeCompile;
  glowMaterial.onBeforeCompile = (shader, r) => {
    inject(shader, r);
    // Warna cahaya mengikuti warna tiap balok.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      `totalEmissiveRadiance = vColor.rgb * ${parts.lights ? "1.5" : "0.12"};\n#include <lights_physical_fragment>`
    );
  };
  const glowMesh = glows.build(box(), glowMaterial);
  glowMesh.castShadow = false;
  scene.add(glowMesh);

  /* Suar di puncak: cahaya biru khas Joverse */
  let peak = cells[0];
  for (const c of cells) if (c.h > peak.h) peak = c;
  const beacon = new Group();
  beacon.position.set(peak.x, peak.h, peak.z);
  if (parts.lights) {
    const beam = new Mesh(
      new CylinderGeometry(0.34, 0.34, 60, 20, 1, true).translate(0, 30, 0),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { uTime: shared.uTime, uBuild: shared.uBuild },
        vertexShader:
          "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }",
        fragmentShader:
          "uniform float uTime; uniform float uBuild; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float on = smoothstep(0.95, 1.25, uBuild); float a = f * pow(1.0 - vUv.y, 1.7) * on * (0.86 + 0.14 * sin(uTime * 1.7)); gl_FragColor = vec4(vec3(0.24, 0.5, 1.0) * a * 1.7, a); }",
      })
    );
    const core = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: "#8fb4ff" }));
    core.position.y = 0.75;
    core.name = "inti";
    const glow = new PointLight("#3f78ff", 130, 26, 1.7);
    glow.position.y = 2.6;
    beacon.add(beam, core, glow);
    const lamp = new PointLight("#ffab5c", 46, 15, 1.7);
    lamp.position.set(VILLAGE.x, 4.4, VILLAGE.y - 0.4);
    if (parts.village) scene.add(lamp);
  }
  scene.add(beacon);

  /* Laut */
  const sea = new Mesh(
    new CircleGeometry(340, 96).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: {
        uTime: shared.uTime,
        deep: { value: new Color("#071330") },
        horizon: { value: HORIZON },
        glow: { value: new Color("#ffd9b4") },
        beacon: { value: new Vector3(peak.x, 0, peak.z) },
      },
      vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `
        uniform float uTime; uniform vec3 deep; uniform vec3 horizon; uniform vec3 glow; varying vec3 vW;
        float n(vec2 p){
          float a = 0.0, w = 1.0;
          for (int i = 0; i < 4; i++) {
            a += w * sin(p.x + uTime * (0.5 + float(i) * 0.22) + 1.3 * sin(p.y * 0.6 + float(i)));
            p = mat2(0.62, 1.51, -1.51, 0.62) * p; w *= 0.62;
          }
          return a;
        }
        void main(){
          vec3 toCam = cameraPosition - vW; float dist = length(toCam); vec3 v = toCam / dist;
          float amp = 0.03 * exp(-dist * 0.012);
          vec2 p = vW.xz * 0.75;
          vec3 nrm = normalize(vec3((n(p + vec2(0.1, 0.0)) - n(p)) * amp * 10.0, 1.0, (n(p + vec2(0.0, 0.1)) - n(p)) * amp * 10.0));
          float fres = 0.04 + 0.96 * pow(1.0 - max(dot(nrm, v), 0.0), 4.0);
          vec3 r = reflect(-v, nrm);
          vec3 skyc = mix(horizon, vec3(0.012, 0.025, 0.075), smoothstep(0.0, 0.5, r.y));
          float s = max(dot(r, normalize(vec3(-0.28, 0.14, -0.95))), 0.0);
          vec3 c = mix(deep, skyc, fres) + glow * (pow(s, 120.0) * 0.75 + pow(s, 14.0) * 0.05);
          float fog = 1.0 - exp(-pow(dist * 0.0085, 2.0));
          gl_FragColor = vec4(mix(c, horizon, fog), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  sea.position.y = SEA;
  scene.add(sea);

  /* ---------- Kamera ---------- */

  const from = new Vector3(), look = new Vector3();
  const pointer = new Vector2(), eased = new Vector2();
  const cursor = new Raycaster(), seaPlane = new Plane(new Vector3(0, 1, 0), -2), hit = new Vector3();
  let scroll = 0, scrollEased = 0, aspect = 1, pointerOn = 0;

  function placeCamera(time: number) {
    if (options.camera) {
      from.set(...options.camera.from);
      look.set(...options.camera.look);
    } else {
      const p = MathUtils.smootherstep(scrollEased, 0, 1);
      const narrow = MathUtils.clamp(1.25 - aspect, 0, 0.8);
      const angle = 0.36 - p * 0.62 + Math.sin(time * 0.05) * 0.05 + eased.x * 0.05;
      const radius = MathUtils.lerp(74 + narrow * 34, 33 + narrow * 14, p);
      from.set(Math.sin(angle) * radius, MathUtils.lerp(17, 10, p) - eased.y * 1.4, Math.cos(angle) * radius);
      // Pulau digeser ke kanan di layar lebar supaya judul di kiri tetap terbaca.
      const shift = MathUtils.lerp(aspect > 1.2 ? -13 : 0, -5, p);
      look.set(Math.cos(angle) * shift, MathUtils.lerp(8 - narrow * 9, 5, p), -Math.sin(angle) * shift);
      const intro = Math.max(0, 1 - shared.uBuild.value / 1.3);
      from.y += intro * intro * 9;
      from.multiplyScalar(1 + intro * intro * 0.16);
    }
    camera.position.copy(from);
    camera.lookAt(look);
  }

  /* ---------- Putaran gambar ---------- */

  let frame = 0, last = 0, slow = 0, seen = 0, ready = false;
  const core = beacon.getObjectByName("inti");

  function draw(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    const raw = last ? now - last : 0;
    last = now;
    shared.uTime.value += dt;
    if (!options.still) shared.uBuild.value = Math.min(1.4, shared.uBuild.value + dt * 0.55);
    scrollEased += (scroll - scrollEased) * Math.min(1, dt * 6);
    eased.lerp(pointer, Math.min(1, dt * 3));
    placeCamera(shared.uTime.value);

    if (pointerOn) {
      cursor.setFromCamera(pointer, camera);
      if (cursor.ray.intersectPlane(seaPlane, hit)) {
        const m = shared.uMouse.value;
        const k = Math.min(1, dt * 7);
        m.set(m.x + (hit.x - m.x) * k, Math.min(1, m.y + dt * 2), m.z + (hit.z - m.z) * k);
      }
    }
    if (core) {
      core.rotation.y += dt * 0.7;
      core.position.y = 1.15 + Math.sin(shared.uTime.value * 1.4) * 0.16;
      core.scale.setScalar(MathUtils.smoothstep(shared.uBuild.value, 0.9, 1.15));
    }
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      options.onReady?.();
    }

    // Perangkat yang terus di bawah 24 fps diganti gambar diam.
    if (raw > 0 && raw < 400 && ++seen > 30) {
      slow += raw > 42 ? 1 : -1;
      slow = Math.max(0, slow);
      if (slow > 70) options.onTooSlow?.();
    }
  }
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    draw(now);
  };
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  return {
    resize(width, height, pixelRatio) {
      aspect = width / height;
      camera.aspect = aspect;
      if (!options.camera) camera.fov = aspect < 0.8 ? 42 : 34;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      if (!frame) draw(performance.now());
    },
    setScroll(progress) {
      scroll = progress;
    },
    setPointer(x, y) {
      pointer.set(x, y);
      pointerOn = 1;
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
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
      });
      renderer.dispose();
    },
  };
}

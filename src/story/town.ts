import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Interior } from './interior';
import { Weather, type WeatherMode } from './weather';
import { TownDetails, SPOTS } from './details';
import { Placer } from './layout';

// Camera moves must finish on time even when frames are slow (weak GPUs, background tabs).
gsap.ticker.lagSmoothing(0);

export type PlaceId =
  | 'hall' | 'lab' | 'tower' | 'arcade' | 'market' | 'workshop'
  | 'observatory' | 'office' | 'university' | 'tent' | 'library' | 'post';

export type Place = { id: PlaceId; name: string; section: string; x: number; z: number; h: number };

/** Where everything stands. Roads run along x/z = ±34 and ±78. */
export const PLACES: Place[] = [
  { id: 'hall', name: 'Town Hall', section: 'About me', x: 0, z: -12, h: 22 },
  { id: 'lab', name: 'Research Lab', section: 'Research', x: -56, z: -56, h: 14 },
  { id: 'tower', name: 'AI Tower', section: 'GenAI projects', x: 0, z: -56, h: 34 },
  { id: 'observatory', name: 'Observatory', section: 'ML, vision & data', x: 56, z: -56, h: 16 },
  { id: 'university', name: 'University', section: 'Education', x: -56, z: 0, h: 14 },
  { id: 'office', name: 'Office', section: 'Experience', x: 56, z: 0, h: 24 },
  { id: 'arcade', name: 'Arcade', section: 'Games', x: -56, z: 56, h: 14 },
  { id: 'market', name: 'Market', section: 'Full-stack apps', x: 0, z: 56, h: 11 },
  { id: 'workshop', name: 'Workshop', section: 'Dev tools', x: 56, z: 56, h: 14 },
  { id: 'library', name: 'Library', section: 'Writing', x: -20, z: 16, h: 10 },
  { id: 'post', name: 'Post Office', section: 'Contact', x: 20, z: 16, h: 9 },
  { id: 'tent', name: 'Hackathon Tent', section: 'Hackathons', x: 0, z: 104, h: 13 },
];

type Tick = (t: number, dt: number) => void;

/** Angle (around y, from +z) each building is viewed from: its sign faces this way. */
const VIEW: Record<PlaceId, number> = {
  hall: 0.35, lab: 0.4, tower: 0.3, observatory: -0.35, university: Math.PI / 2 - 0.25, office: -Math.PI / 2 + 0.25,
  arcade: 0.35, market: 0.2, workshop: -0.3, library: -0.25, post: 0.3, tent: 0.15,
};

const C = {
  grass: '#8ccf6e', grassDark: '#74b95a', road: '#4b4d57', lot: '#e9dfc9', plaza: '#efe6d2',
  roof: '#d9623b', cream: '#fff6e4', white: '#ffffff', wood: '#8a5a35', ink: '#2b2925',
};

const lam = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });

function shadow<T extends THREE.Object3D>(o: T, cast = true) {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = true;
    }
  });
  return o;
}

function mesh(geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Position on a clockwise square loop of half-size `h`, `s` in 0..1. */
function onLoop(h: number, s: number, offset: number, out: THREE.Vector3) {
  const L = 8 * h;
  const d = (((s % 1) + 1) % 1) * L;
  let x: number, z: number, dx: number, dz: number;
  if (d < 2 * h) { x = -h + d; z = -h; dx = 1; dz = 0; }
  else if (d < 4 * h) { x = h; z = -h + (d - 2 * h); dx = 0; dz = 1; }
  else if (d < 6 * h) { x = h - (d - 4 * h); z = h; dx = -1; dz = 0; }
  else { x = -h; z = h - (d - 6 * h); dx = 0; dz = -1; }
  // keep to the left of travel direction (outside of the loop)
  out.set(x + dz * offset, 0, z - dx * offset);
  return Math.atan2(dx, dz);
}

export class Town {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1000);
  controls: OrbitControls;
  private clock = new THREE.Clock();
  private ticks: Tick[] = [];
  private hemi!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private windowMats: THREE.MeshLambertMaterial[] = [];
  private glowMats: THREE.MeshLambertMaterial[] = [];
  private stars!: THREE.Points;
  private night = { v: 0 };
  weather!: Weather;
  hour = 9;
  private timeMode: 'auto' | 'day' | 'night' = 'auto';
  private softTex!: THREE.Texture;
  private lampMat!: THREE.MeshLambertMaterial;
  private lampHalo!: THREE.Points;
  private lampPools!: THREE.InstancedMesh;
  private carLightMat!: THREE.MeshBasicMaterial;
  private beamGeo!: THREE.BufferGeometry;
  private skyMat!: THREE.ShaderMaterial;
  private skyDome!: THREE.Mesh;
  private sunSprite!: THREE.Sprite;
  private moonSprite!: THREE.Sprite;
  private labelSize = new Map<HTMLElement, [number, number]>();
  onBuilding: (id: PlaceId) => void = (id) => this.select(id);
  /** Materials that turn white as snow settles: [material, original colour]. */
  private snowMats: [THREE.MeshLambertMaterial, THREE.Color][] = [];
  private cloudMat!: THREE.MeshLambertMaterial;
  private grassMat!: THREE.MeshLambertMaterial;
  private daySky = new THREE.Color('#9ad4f5');
  private nightSky = new THREE.Color('#0f1733');
  private buildings = new Map<PlaceId, THREE.Group>();
  private pickables: THREE.Object3D[] = [];
  private labels = new Map<PlaceId, HTMLElement>();
  private hovered: PlaceId | null = null;
  private selected: PlaceId | null = null;
  private pointer = new THREE.Vector2(-9, -9);
  private raycaster = new THREE.Raycaster();
  private down = { x: 0, y: 0, t: 0 };
  private narrow = false;
  private running = true;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private tmp = new THREE.Vector3();

  onSelect: (id: PlaceId | null) => void = () => {};
  onExhibit: (index: number) => void = () => {};
  onGuide: () => void = () => {};
  /** Lines people say when clicked. */
  chatter: string[] = [];
  interior: Interior | null = null;
  private actors: THREE.Object3D[] = [];
  private bubbles: { el: HTMLElement; obj: THREE.Object3D; until: number }[] = [];
  private chatIndex = 0;
  private audio: AudioContext | null = null;

  constructor(private canvas: HTMLCanvasElement, private labelLayer: HTMLElement, private signs: Record<PlaceId, string>) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.softTex = this.makeSoft();
    this.scene.background = this.daySky.clone();
    this.scene.fog = new THREE.Fog(this.daySky.clone(), 230, 560);

    this.camera.position.set(0, 330, 60);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 18;
    this.controls.maxDistance = 330;
    this.controls.maxPolarAngle = 1.32;
    this.controls.minPolarAngle = 0.25;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.autoRotateSpeed = 0.35;
    this.controls.target.set(0, 0, 4);
    this.controls.addEventListener('start', () => (this.controls.autoRotate = false));

    this.buildLights();
    this.buildSky();
    this.buildGround();
    this.buildRoads();
    this.buildPlaces();
    this.buildTrees();
    this.buildParks();
    this.buildLamps();
    this.buildCars();
    this.buildPeople();
    this.buildFountain();
    this.buildClouds();
    this.buildBirds();
    this.buildWindmill();
    this.buildStars();
    this.weather = new Weather(this.scene, Math.min(window.devicePixelRatio || 1, 1.5), () => this.ensureAudio());
    new TownDetails(this.scene, {
      tick: (f) => this.ticks.push(f),
      actor: (o, kind, y) => {
        o.userData.actor = kind;
        o.userData.bubbleY = y;
        this.actors.push(o);
      },
      snowy: (m) => this.snowy(m),
    });
    this.buildLabels();
    this.optimise();

    this.resize();
    window.addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointermove', (e) => this.setPointer(e));
    canvas.addEventListener('pointerleave', () => this.pointer.set(-9, -9));
    canvas.addEventListener('pointerdown', (e) => (this.down = { x: e.clientX, y: e.clientY, t: performance.now() }));
    canvas.addEventListener('pointerup', (e) => {
      const moved = Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y);
      if (moved < 6 && performance.now() - this.down.t < 500) {
        this.setPointer(e);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        if (this.interior) {
          const i = this.interior.pick(this.raycaster);
          if (i >= 0) this.onExhibit(i);
          else if (i === -2) this.onGuide();
          return;
        }
        const actor = this.pickActor();
        if (actor) return this.poke(actor);
        const id = this.pick();
        if (id) this.onBuilding(id);
      }
    });
    document.addEventListener('visibilitychange', () => {
      this.running = !document.hidden;
      if (this.running) {
        this.clock.getDelta();
        this.loop();
      }
    });
    this.loop();
  }

  /* ============================== public ============================== */

  intro() {
    const end = this.overviewPose();
    if (this.reduced) {
      this.camera.position.copy(end.pos);
      this.controls.target.copy(end.target);
      return;
    }
    gsap.to(this.camera.position, { ...end.pos, duration: 3.4, ease: 'power3.inOut', onComplete: () => { this.controls.autoRotate = true; } });
    gsap.to(this.controls.target, { ...end.target, duration: 3.4, ease: 'power3.inOut' });
  }

  select(id: PlaceId | null) {
    this.selected = id;
    this.labels.forEach((el, k) => el.classList.toggle('dim', !!id && k !== id));
    this.labels.forEach((el, k) => el.classList.toggle('on', k === id));
    this.controls.autoRotate = false;
    if (!id) {
      const o = this.overviewPose();
      this.flyTo(o.pos, o.target);
    } else {
      const p = PLACES.find((q) => q.id === id)!;
      const target = new THREE.Vector3(p.x, p.h * 0.45, p.z);
      const dist = (p.h * 1.1 + 22) * (this.narrow ? 1.5 : 1);
      const a = VIEW[p.id];
      const pos = target.clone().add(new THREE.Vector3(Math.sin(a) * dist, dist * 0.5, Math.cos(a) * dist));
      // shift the framing so the building sits beside the panel (left on desktop, top on phones)
      const shift = this.narrow
        ? new THREE.Vector3(0, -(p.h * 0.4 + 6), 0)
        : new THREE.Vector3().subVectors(target, pos).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(dist * 0.3);
      this.flyTo(pos.add(shift), target.add(shift));
      const g = this.buildings.get(id)!;
      gsap.fromTo(g.scale, { y: 0.9 }, { y: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    }
    this.onSelect(id);
  }

  /** 'auto' runs a full day in about 90 seconds; 'day' and 'night' glide to noon or midnight. */
  setTime(mode: 'auto' | 'day' | 'night') {
    this.timeMode = mode;
    gsap.killTweensOf(this, 'hour');
    if (mode === 'auto') return;
    let to = mode === 'day' ? 12 : 24;
    this.hour %= 24;
    if (to <= this.hour) to += 24;
    gsap.to(this, { hour: to, duration: this.reduced ? 0 : 3.2, ease: 'power2.inOut', onComplete: () => { this.hour %= 24; } });
  }

  get mode() {
    return this.timeMode;
  }

  get isNight() {
    return this.night.v > 0.5;
  }

  /* ============================== camera ============================== */

  private overviewPose() {
    const k = this.narrow ? 1.5 : 1;
    return { pos: new THREE.Vector3(150 * k, 132 * (this.narrow ? 1.25 : 1), 178 * k), target: new THREE.Vector3(this.narrow ? 0 : 14, 0, this.narrow ? 22 : 16) };
  }

  private flyTo(pos: THREE.Vector3, target: THREE.Vector3) {
    const d = this.reduced ? 0 : 1.6;
    gsap.to(this.camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: d, ease: 'power3.inOut' });
    gsap.to(this.controls.target, { x: target.x, y: target.y, z: target.z, duration: d, ease: 'power3.inOut' });
  }

  private resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.narrow = w < 760;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // tall phone screens need a wider lens or everything feels cramped
    this.camera.fov = this.narrow ? 60 : 42;
    this.camera.updateProjectionMatrix();
  }

  private setPointer(e: PointerEvent) {
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  }

  private pick(): PlaceId | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.pickables, true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !o.userData.place) o = o.parent;
    return (o?.userData.place as PlaceId) ?? null;
  }

  /* ============================== world ============================== */

  private buildLights() {
    this.hemi = new THREE.HemisphereLight('#dff1ff', '#6f8f4f', 1.15);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff1d6', 1.9);
    this.sun.position.set(90, 140, 60);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const s = this.sun.shadow.camera;
    s.left = -135; s.right = 135; s.top = 135; s.bottom = -135; s.near = 10; s.far = 380;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.4;
    this.scene.add(this.sun);
  }

  private makeSoft() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /** A gradient sky dome with a sun glow, plus sun and moon discs. */
  private buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color('#5aa9ea') },
        uBottom: { value: new THREE.Color('#bfe3f7') },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uGlow: { value: new THREE.Color(0, 0, 0) },
      },
      vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uSunDir; uniform vec3 uGlow; varying vec3 vP;
        void main() {
          vec3 d = normalize(vP);
          float t = smoothstep(-0.02, 0.6, d.y);
          vec3 c = mix(uBottom, uTop, pow(t, 0.75));
          float s = max(dot(d, uSunDir), 0.0);
          c += uGlow * (pow(s, 5.0) * 0.45 + pow(s, 40.0));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), this.skyMat);
    this.skyDome.renderOrder = -10;
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);
    const disc = (color: string) =>
      new THREE.Sprite(new THREE.SpriteMaterial({ map: this.softTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
    this.sunSprite = disc('#fff4c8');
    this.moonSprite = disc('#dfe8ff');
    this.sunSprite.scale.setScalar(120);
    this.moonSprite.scale.setScalar(70);
    this.sunSprite.renderOrder = this.moonSprite.renderOrder = -9;
    this.scene.add(this.sunSprite, this.moonSprite);
  }

  private buildGround() {
    this.grassMat = this.snowy(lam(C.grass, { map: this.grainTexture(110, 110) }));
    const g = mesh(new THREE.CircleGeometry(440, 72), this.grassMat, 0, 0, 0);
    g.rotation.x = -Math.PI / 2;
    g.castShadow = false;
    this.scene.add(g);
    // gentle hills on the horizon
    const r = rng(3);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + r() * 0.2;
      const d = 250 + r() * 90;
      const hill = mesh(new THREE.SphereGeometry(32 + r() * 38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.snowy(lam(i % 2 ? C.grassDark : '#86c068')), Math.cos(a) * d, -2, Math.sin(a) * d);
      hill.scale.y = 0.45 + r() * 0.4;
      hill.castShadow = false;
      this.scene.add(hill);
    }
    // block lots and the central plaza
    for (const [x, z, w, d, col] of [
      [0, 0, 62, 62, C.plaza], [-56, -56, 38, 38, C.lot], [0, -56, 62, 38, C.lot], [56, -56, 38, 38, C.lot],
      [-56, 0, 38, 62, C.lot], [56, 0, 38, 62, C.lot], [-56, 56, 38, 38, C.lot], [0, 56, 62, 38, C.lot], [56, 56, 38, 38, C.lot],
    ] as [number, number, number, number, string][]) {
      const lot = mesh(new THREE.BoxGeometry(w, 0.4, d), lam(col, { map: this.grainTexture(w / 8, d / 8, true) }), x, 0.2, z);
      lot.castShadow = false;
      this.scene.add(lot);
    }
    // pond
    const pond = mesh(new THREE.CircleGeometry(17, 40), lam('#5fb4e6', { emissive: '#1f5a80', emissiveIntensity: 0.15 }), 112, 0.05, -108);
    pond.rotation.x = -Math.PI / 2;
    pond.scale.set(1.4, 1, 1);
    this.scene.add(pond);
  }

  /** Near-white grain (or paving joints) that adds surface detail without changing the base colour. */
  private grainTexture(rx: number, ry: number, tiles = false) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 128, 128);
    const r = rng(tiles ? 91 : 29);
    if (tiles) {
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          const v = 236 + Math.floor(r() * 19);
          x.fillStyle = `rgb(${v},${v},${v})`;
          x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30);
          x.fillStyle = 'rgba(0,0,0,0.12)';
          x.fillRect(i * 32, j * 32, 32, 1);
          x.fillRect(i * 32, j * 32, 1, 32);
        }
      }
    }
    for (let i = 0; i < (tiles ? 260 : 1100); i++) {
      x.fillStyle = r() > 0.35 ? `rgba(40,70,20,${0.05 + r() * 0.13})` : `rgba(255,255,255,${0.4 + r() * 0.5})`;
      x.fillRect(r() * 128, r() * 128, 1 + r() * 2, tiles ? 1 + r() : 2 + r() * 4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  private roadTexture(len: number) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const x = c.getContext('2d')!;
    x.fillStyle = C.road;
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#f3e7b8';
    x.fillRect(30, 0, 4, 36);
    x.fillStyle = '#d8d3c6';
    x.fillRect(0, 0, 3, 64);
    x.fillRect(61, 0, 3, 64);
    const t = new THREE.CanvasTexture(c);
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, len / 6);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  private buildRoads() {
    const W = 6;
    const add = (x: number, z: number, len: number, alongX: boolean, y: number) => {
      const m = mesh(new THREE.PlaneGeometry(W, len), lam(C.white, { map: this.roadTexture(len) }), x, y, z);
      m.rotation.x = -Math.PI / 2;
      if (alongX) m.rotation.z = Math.PI / 2;
      m.castShadow = false;
      this.scene.add(m);
    };
    for (const v of [-34, 34]) {
      add(v, 0, 162, false, 0.42);
      add(0, v, 162, true, 0.44);
    }
    for (const v of [-78, 78]) {
      add(v, 0, 162, false, 0.43);
      add(0, v, 162, true, 0.45);
    }
    // road to the tent
    add(0, 87, 14, false, 0.41);
  }

  /** Canvas texture of a wall with windows; the emissive twin glows at night. */
  private wallMaterial(w: number, h: number, wall: string, glass = '#bfe4ff', cols?: number, rows?: number) {
    const nc = cols ?? Math.max(2, Math.round(w / 2.6));
    const nr = rows ?? Math.max(1, Math.round(h / 3.4));
    const cw = 32, ch = 40;
    const mk = (emissive: boolean) => {
      const c = document.createElement('canvas');
      c.width = nc * cw;
      c.height = nr * ch;
      const x = c.getContext('2d')!;
      x.fillStyle = emissive ? '#000' : wall;
      x.fillRect(0, 0, c.width, c.height);
      const r = rng(nc * 31 + nr * 7 + wall.length);
      for (let i = 0; i < nc; i++) {
        for (let j = 0; j < nr; j++) {
          const lit = r() < 0.62;
          if (emissive && !lit) continue;
          x.fillStyle = emissive ? (r() < 0.2 ? '#ffd9a0' : '#ffcf6b') : glass;
          x.fillRect(i * cw + 8, j * ch + 9, cw - 16, ch - 18);
          if (!emissive) {
            x.fillStyle = 'rgba(255,255,255,0.55)';
            x.fillRect(i * cw + 8, j * ch + 9, 4, ch - 18);
          }
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const m = lam(C.white, { map: mk(false), emissiveMap: mk(true), emissive: '#ffffff', emissiveIntensity: 0 });
    this.windowMats.push(m);
    return m;
  }

  /**
   * A detailed building body centred on its origin: rounded walls with windows,
   * a stone plinth, cornice and floor bands, 3D sills and lintels, optional
   * shutters, a front door with canopy, and rooftop parapet and units.
   */
  private block(
    w: number, h: number, d: number, wall: string, roof: string,
    opts: { glass?: string; cols?: number; rows?: number; door?: boolean; doorSide?: 'z' | 'x' | '-x'; roofStuff?: boolean; shutters?: string; trim?: string } = {},
  ) {
    const g = new THREE.Group();
    const nc = opts.cols ?? Math.max(2, Math.round(w / 2.6));
    const nr = opts.rows ?? Math.max(1, Math.round(h / 3.4));
    const ncd = opts.cols ? Math.max(2, Math.round((opts.cols * d) / w)) : Math.max(2, Math.round(d / 2.6));
    const side = this.wallMaterial(w, h, wall, opts.glass, nc, nr);
    const sideD = this.wallMaterial(d, h, wall, opts.glass, ncd, nr);
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(0.45, w * 0.04, d * 0.04)), [sideD, sideD, this.snowy(lam(roof)), lam(roof), side, side]);
    g.add(body);

    const trimCol = opts.trim ?? new THREE.Color(wall).lerp(new THREE.Color('#ffffff'), 0.45).getStyle();
    const trim = lam(trimCol);
    const stone = lam(new THREE.Color(wall).lerp(new THREE.Color('#4a4038'), 0.45));
    // plinth, cornice and floor bands
    g.add(mesh(new RoundedBoxGeometry(w + 0.4, 0.8, d + 0.4, 2, 0.15), stone, 0, -h / 2 + 0.4, 0));
    g.add(mesh(new RoundedBoxGeometry(w + 0.6, 0.5, d + 0.6, 2, 0.15), trim, 0, h / 2 - 0.1, 0));
    const fh = h / nr;
    for (let j = 1; j < nr; j++) g.add(mesh(new THREE.BoxGeometry(w + 0.16, 0.14, d + 0.16), trim, 0, -h / 2 + j * fh, 0));

    // 3D window sills and lintels, merged into one mesh per building
    const parts: THREE.BufferGeometry[] = [];
    const shutters: THREE.BufferGeometry[] = [];
    const wh = fh * 0.55;
    const doorSide = opts.door === false ? null : opts.doorSide ?? 'z';
    const face = (len: number, cols: number, place: (u: number, y: number, geo: THREE.BufferGeometry) => void, isDoorFace: boolean) => {
      const cw = len / cols;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < nr; j++) {
          const u = -len / 2 + (i + 0.5) * cw;
          const y = h / 2 - (j + 0.5) * fh;
          if (isDoorFace && j === nr - 1 && Math.abs(u) < 1.6) continue; // door goes here
          place(u, y - wh / 2 - 0.08, new THREE.BoxGeometry(cw * 0.62, 0.16, 0.42));
          place(u, y + wh / 2 + 0.06, new THREE.BoxGeometry(cw * 0.58, 0.12, 0.22));
          if (opts.shutters) {
            for (const sx of [-1, 1]) {
              const sh = new THREE.BoxGeometry(cw * 0.15, wh, 0.1);
              const tmp: THREE.BufferGeometry[] = [];
              const before = parts.length;
              place(u + sx * cw * 0.36, y, sh);
              tmp.push(...parts.splice(before));
              shutters.push(...tmp);
            }
          }
        }
      }
    };
    const onZ = (sign: number) => (u: number, y: number, geo: THREE.BufferGeometry) => {
      geo.translate(u * sign, y, sign * (d / 2 + 0.12));
      parts.push(geo);
    };
    const onX = (sign: number) => (u: number, y: number, geo: THREE.BufferGeometry) => {
      geo.rotateY(Math.PI / 2);
      geo.translate(sign * (w / 2 + 0.12), y, -u * sign);
      parts.push(geo);
    };
    face(w, nc, onZ(1), doorSide === 'z');
    face(w, nc, onZ(-1), false);
    face(d, ncd, onX(1), doorSide === 'x');
    face(d, ncd, onX(-1), doorSide === '-x');
    if (parts.length) g.add(mesh(mergeGeometries(parts), trim));
    if (shutters.length) g.add(mesh(mergeGeometries(shutters), lam(opts.shutters!)));

    // front door with frame, canopy and step
    if (doorSide) {
      const door = new THREE.Group();
      door.add(mesh(new THREE.BoxGeometry(2.3, 3.2, 0.2), trim, 0, 1.6, 0));
      door.add(mesh(new THREE.BoxGeometry(1.7, 2.8, 0.25), lam('#6b4428'), 0, 1.4, 0.05));
      door.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), lam('#ffcc33'), 0.55, 1.4, 0.22));
      const canopy = mesh(new THREE.BoxGeometry(3, 0.16, 1.4), lam(roof), 0, 3.4, 0.6);
      canopy.rotation.x = 0.18;
      door.add(canopy);
      door.add(mesh(new THREE.BoxGeometry(2.8, 0.3, 1), stone, 0, 0.15, 0.55));
      const y0 = -h / 2 + 0.2;
      if (doorSide === 'z') door.position.set(0, y0, d / 2);
      else {
        const sgn = doorSide === 'x' ? 1 : -1;
        door.rotation.y = (sgn * Math.PI) / 2;
        door.position.set(sgn * (w / 2), y0, 0);
      }
      g.add(door);
    }

    // rooftop: parapet rim, air-con units and a water tank
    if (opts.roofStuff !== false) {
      const rim = lam(trimCol);
      const top = h / 2 + 0.35;
      g.add(mesh(new THREE.BoxGeometry(w, 0.5, 0.25), rim, 0, top, d / 2 - 0.12), mesh(new THREE.BoxGeometry(w, 0.5, 0.25), rim, 0, top, -d / 2 + 0.12));
      g.add(mesh(new THREE.BoxGeometry(0.25, 0.5, d), rim, w / 2 - 0.12, top, 0), mesh(new THREE.BoxGeometry(0.25, 0.5, d), rim, -w / 2 + 0.12, top, 0));
      const unit = lam('#c9ccd2');
      const ac = mesh(new RoundedBoxGeometry(1.4, 0.9, 1.1, 2, 0.12), unit, w / 2 - 1.4, h / 2 + 0.5, -d / 2 + 1.3);
      const fan = mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 14), lam('#555'), w / 2 - 1.4, h / 2 + 0.98, -d / 2 + 1.3);
      g.add(ac, fan);
      if (w * d > 120) {
        const tank = new THREE.Group();
        tank.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 14), lam('#8a6a48'), 0, 1.8, 0));
        tank.add(mesh(new THREE.ConeGeometry(1, 0.6, 14), lam('#6b5040'), 0, 2.9, 0));
        for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) tank.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1), lam('#555'), x, 0.5, z));
        tank.position.set(-w / 2 + 1.8, h / 2, -d / 2 + 1.8);
        g.add(tank);
      }
    }
    return g;
  }

  private glow(color: string, base = 0.25) {
    const m = lam(color, { emissive: color, emissiveIntensity: base });
    m.userData.base = base;
    this.glowMats.push(m);
    return m;
  }

  private gable(w: number, d: number, h: number, color: string) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 - 0.6, 0);
    s.lineTo(w / 2 + 0.6, 0);
    s.lineTo(0, h);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d + 1.2, bevelEnabled: false });
    geo.translate(0, 0, -(d + 1.2) / 2);
    return mesh(geo, this.snowy(lam(color)));
  }

  private sign(text: string, w: number, bg: string, fg: string) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const x = c.getContext('2d')!;
    x.fillStyle = bg;
    x.beginPath();
    x.roundRect(0, 0, 512, 128, 24);
    x.fill();
    x.fillStyle = fg;
    x.font = '700 64px "Bricolage Grotesque", Manrope, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, 256, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), this.glow(C.white, 0.05));
    (m.material as THREE.MeshLambertMaterial).map = t;
    (m.material as THREE.MeshLambertMaterial).emissiveMap = t;
    return m;
  }

  private buildPlaces() {
    const make: Record<PlaceId, () => THREE.Group> = {
      hall: () => this.makeHall(),
      lab: () => this.makeLab(),
      tower: () => this.makeTower(),
      observatory: () => this.makeObservatory(),
      university: () => this.makeUniversity(),
      office: () => this.makeOffice(),
      arcade: () => this.makeArcade(),
      market: () => this.makeMarket(),
      workshop: () => this.makeWorkshop(),
      library: () => this.makeLibrary(),
      post: () => this.makePost(),
      tent: () => this.makeTent(),
    };
    for (const p of PLACES) {
      const g = shadow(make[p.id]());
      g.position.set(p.x, 0.4, p.z);
      g.userData.place = p.id;
      const blob = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: this.softTex, color: '#1c1710', transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
      );
      blob.rotation.x = -Math.PI / 2;
      blob.scale.setScalar(p.id === 'hall' || p.id === 'tent' ? 32 : 26);
      blob.position.set(p.x, 0.47, p.z);
      this.scene.add(blob);
      this.scene.add(g);
      this.buildings.set(p.id, g);
      this.pickables.push(g);
    }
  }

  /* ---------------------------- buildings ---------------------------- */

  private makeHall() {
    const g = new THREE.Group();
    g.add(this.block(20, 9, 10, '#f4e8d0', '#c9b796', { cols: 6, rows: 2, roofStuff: false, door: false }));
    g.children[0].position.y = 4.5;
    g.add(mesh(new THREE.BoxGeometry(22, 1, 12), lam('#e3d5b8'), 0, 0.5, 0));
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.45, 0.5, 8, 10), lam(C.cream), -7.5 + i * 3, 4.5, 5.6));
    const ped = this.gable(20, 10, 3.4, '#e9dcc0');
    ped.position.y = 9;
    g.add(ped);
    // clock tower
    g.add(mesh(new THREE.BoxGeometry(5, 8, 5), lam('#efe1c4'), 0, 13, 0));
    const roof = mesh(new THREE.ConeGeometry(4.2, 5, 4), lam(C.roof), 0, 19.5, 0);
    roof.rotation.y = Math.PI / 4;
    g.add(roof);
    const face = document.createElement('canvas');
    face.width = face.height = 128;
    const x = face.getContext('2d')!;
    x.fillStyle = '#fffaf0';
    x.beginPath();
    x.arc(64, 64, 62, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = C.ink;
    x.lineWidth = 5;
    x.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      x.fillStyle = C.ink;
      x.fillRect(64 + Math.sin(a) * 50 - 3, 64 - Math.cos(a) * 50 - 3, 6, 6);
    }
    const ft = new THREE.CanvasTexture(face);
    ft.colorSpace = THREE.SRGBColorSpace;
    const clock = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), this.glow(C.white, 0.05));
    (clock.material as THREE.MeshLambertMaterial).map = ft;
    clock.position.set(0, 14.5, 2.52);
    g.add(clock);
    const hand = (len: number, w: number) => {
      const pivot = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.08), lam(C.ink));
      m.position.y = len / 2;
      pivot.add(m);
      pivot.position.set(0, 14.5, 2.6);
      g.add(pivot);
      return pivot;
    };
    const hh = hand(1.0, 0.22);
    const mh = hand(1.55, 0.14);
    this.ticks.push(() => {
      const d = new Date();
      const m = d.getMinutes() + d.getSeconds() / 60;
      mh.rotation.z = -(m / 60) * Math.PI * 2;
      hh.rotation.z = -(((d.getHours() % 12) + m / 60) / 12) * Math.PI * 2;
    });
    const s = this.sign('TOWN HALL', 8, '#2f4f7a', '#fff6e4');
    s.position.set(0, 9.9, 6.1);
    g.add(s);
    // flag
    const pole = mesh(new THREE.CylinderGeometry(0.1, 0.1, 5), lam('#ccc'), 0, 24.5, 0);
    const flag = mesh(new THREE.PlaneGeometry(2.6, 1.6, 8, 1), lam('#ff7a3d', { side: THREE.DoubleSide }), 1.35, 26, 0);
    const fp = flag.geometry.attributes.position as THREE.BufferAttribute;
    const base = Float32Array.from(fp.array as Float32Array);
    this.ticks.push((t) => {
      for (let i = 0; i < fp.count; i++) {
        const px = base[i * 3];
        fp.setZ(i, Math.sin(px * 2.2 - t * 5) * 0.25 * (px + 1.3));
      }
      fp.needsUpdate = true;
    });
    g.add(pole, flag);
    return g;
  }

  private makeLab() {
    const g = new THREE.Group();
    const b = this.block(14, 9, 12, '#e8f1f4', '#9fb7c2', { glass: '#8fd3ff', roofStuff: false });
    b.position.y = 4.5;
    g.add(b);
    g.add(mesh(new THREE.SphereGeometry(3.6, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), lam('#d6e3ea'), -2, 9, -1));
    // spinning dish
    const dish = new THREE.Group();
    const bowl = mesh(new THREE.SphereGeometry(2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), lam('#ffffff', { side: THREE.DoubleSide }));
    bowl.rotation.x = Math.PI * 0.7;
    dish.add(mesh(new THREE.CylinderGeometry(0.2, 0.3, 2), lam('#aaa'), 0, -1, 0), bowl);
    dish.position.set(4, 11, 2);
    g.add(dish);
    this.ticks.push((t) => (dish.rotation.y = t * 0.6));
    // bubbling flask beacon
    const bulb = mesh(new THREE.SphereGeometry(0.7, 12, 8), this.glow('#7cf5c8', 0.6), -2, 13.4, -1);
    g.add(bulb, mesh(new THREE.CylinderGeometry(0.12, 0.12, 1), lam('#bbb'), -2, 12.6, -1));
    this.ticks.push((t) => ((bulb.material as THREE.MeshLambertMaterial).emissiveIntensity = 0.5 + Math.sin(t * 3) * 0.4 + this.night.v));
    const s = this.sign('RESEARCH LAB', 9, '#1f6f6a', '#fff');
    s.position.set(0, 7.6, 6.05);
    g.add(s);
    return g;
  }

  private makeTower() {
    const g = new THREE.Group();
    const levels = [[12, 10, '#3d4f8f'], [10, 9, '#4a5ea3'], [8, 8, '#5a6fb8']] as const;
    let y = 0;
    for (const [w, h, col] of levels) {
      const b = this.block(w, h, w, col, '#2c3a6b', { glass: '#9fd6ff', door: y === 0, roofStuff: false, trim: '#c9d6f2' });
      b.position.y = y + h / 2;
      g.add(b);
      y += h;
    }
    g.add(mesh(new THREE.CylinderGeometry(0.25, 0.4, 7), lam('#cfd6e6'), 0, y + 3.5, 0));
    const ring = mesh(new THREE.TorusGeometry(2.6, 0.18, 8, 40), this.glow('#7cc7ff', 0.8), 0, y + 2.5, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const beacon = mesh(new THREE.SphereGeometry(0.55, 12, 8), this.glow('#ff4d4d', 1), 0, y + 7.2, 0);
    g.add(beacon);
    this.ticks.push((t) => {
      ring.rotation.z = t * 0.8;
      ring.position.y = y + 2.5 + Math.sin(t * 1.5) * 0.8;
      (beacon.material as THREE.MeshLambertMaterial).emissiveIntensity = Math.sin(t * 4) > 0.3 ? 2 : 0.1;
    });
    const s = this.sign('AI TOWER', 7, '#1d2a55', '#9fd6ff');
    s.position.set(0, 8, 6.05);
    g.add(s);
    return g;
  }

  private makeObservatory() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(6, 6.4, 8, 28), lam('#efe6f5'), 0, 4, 0));
    const dome = new THREE.Group();
    dome.add(mesh(new THREE.SphereGeometry(5.8, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lam('#b9a7e6')));
    const slit = mesh(new THREE.BoxGeometry(1.4, 6.2, 0.5), lam('#2b2540'), 0, 2.6, 4.9);
    slit.rotation.x = -0.5;
    dome.add(slit);
    const scope = mesh(new THREE.CylinderGeometry(0.5, 0.8, 6, 12), lam('#e9e3f7'), 0, 4.5, 3.6);
    scope.rotation.x = 0.8;
    dome.add(scope);
    dome.position.y = 8;
    g.add(dome);
    this.ticks.push((t) => (dome.rotation.y = Math.sin(t * 0.25) * 1.4));
    const s = this.sign('OBSERVATORY', 8, '#5b3f9e', '#fff');
    s.position.set(0, 5.4, 6.45);
    g.add(s);
    return g;
  }

  private makeUniversity() {
    const g = new THREE.Group();
    const b = this.block(12, 9, 22, '#f2dcc2', '#9c4a32', { cols: 3, doorSide: 'x', roofStuff: false, shutters: '#7a2f22' });
    b.position.y = 4.5;
    g.add(b);
    const roof = this.gable(22, 12, 4, '#a5503a');
    roof.rotation.y = Math.PI / 2;
    roof.position.y = 9;
    g.add(roof);
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.CylinderGeometry(0.4, 0.45, 7, 10), lam(C.cream), 6.6, 3.5, -4.5 + i * 3));
    const cap = new THREE.Group();
    cap.add(mesh(new THREE.BoxGeometry(3, 0.3, 3), lam(C.ink)), mesh(new THREE.CylinderGeometry(0.9, 1.1, 1, 12), lam(C.ink), 0, -0.6, 0));
    cap.position.set(0, 15.5, 0);
    g.add(cap);
    this.ticks.push((t) => {
      cap.rotation.y = t * 0.7;
      cap.position.y = 15.5 + Math.sin(t * 2) * 0.5;
    });
    const s = this.sign('UNIVERSITY', 8, '#7a2f22', '#ffe9c9');
    s.rotation.y = Math.PI / 2;
    s.position.set(7.1, 7.6, 0);
    g.add(s);
    return g;
  }

  private makeOffice() {
    const g = new THREE.Group();
    const b = this.block(12, 22, 14, '#7fb3d9', '#55799a', { glass: '#d8f1ff', cols: 4, rows: 7, doorSide: '-x', trim: '#e6f0f8' });
    b.position.y = 11;
    g.add(b);
    const b2 = this.block(8, 12, 10, '#9cc6e4', '#55799a', { glass: '#e8f7ff', door: false });
    b2.position.set(-6, 6, -4);
    g.add(b2);
    // window cleaner going up and down
    const lift = mesh(new THREE.BoxGeometry(3, 0.4, 1), lam('#ffb224'), 0, 4, -7.6);
    g.add(lift);
    this.ticks.push((t) => (lift.position.y = 3 + (Math.sin(t * 0.4) * 0.5 + 0.5) * 16));
    const s = this.sign('OFFICE', 6, '#173a5c', '#fff');
    s.rotation.y = -Math.PI / 2;
    s.position.set(-6.05, 18, 0);
    g.add(s);
    return g;
  }

  private makeArcade() {
    const g = new THREE.Group();
    const b = this.block(15, 8, 13, '#ff8fb1', '#7a3fd1', { glass: '#ffe36b', roofStuff: false, trim: '#ffd1e6' });
    b.position.y = 4;
    g.add(b);
    const neon = this.sign('ARCADE', 9, '#2a1240', '#ff5ec8');
    neon.position.set(0, 9.6, 6.6);
    g.add(neon);
    const nm = neon.material as THREE.MeshLambertMaterial;
    nm.userData.base = 0.6;
    this.ticks.push((t) => (nm.emissiveIntensity = (Math.sin(t * 13) > -0.85 ? 0.6 : 0.05) + this.night.v * 0.8));
    // giant chess pawn (Swordmate) and dice (Bazaar)
    const pts = [[0, 0], [1.6, 0], [1.6, 0.4], [1.1, 0.8], [0.7, 2.2], [1.1, 2.5], [0.6, 2.8], [0.9, 3.4], [0.6, 4], [0, 4.1]].map(
      ([x, y]) => new THREE.Vector2(x, y),
    );
    const pawn = mesh(new THREE.LatheGeometry(pts, 20), lam('#f7f1e3'), -3.5, 8, 0);
    g.add(pawn);
    const dice = this.makeDice();
    dice.position.set(3.5, 10.5, 0);
    g.add(dice);
    this.ticks.push((t) => {
      pawn.position.y = 8 + Math.abs(Math.sin(t * 2.2)) * 1.4;
      dice.rotation.set(t * 0.9, t * 1.2, t * 0.5);
    });
    return g;
  }

  private makeDice() {
    const mats = [1, 6, 2, 5, 3, 4].map((n) => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d')!;
      x.fillStyle = '#fffaf0';
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = '#d62f4b';
      const p: Record<number, number[][]> = {
        1: [[32, 32]], 2: [[18, 18], [46, 46]], 3: [[16, 16], [32, 32], [48, 48]],
        4: [[18, 18], [46, 18], [18, 46], [46, 46]], 5: [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]],
        6: [[18, 14], [46, 14], [18, 32], [46, 32], [18, 50], [46, 50]],
      };
      for (const [px, py] of p[n]) {
        x.beginPath();
        x.arc(px, py, 6, 0, Math.PI * 2);
        x.fill();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return lam(C.white, { map: t });
    });
    return new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), mats);
  }

  private makeMarket() {
    const g = new THREE.Group();
    const b = this.block(14, 7, 8, '#ffd59e', '#d9623b', { shutters: '#2fbf71' });
    b.position.set(0, 3.5, -4);
    g.add(b);
    const stripes = (a: string, c2: string) => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 8;
      const x = c.getContext('2d')!;
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i % 2 ? a : c2;
        x.fillRect(i * 8, 0, 8, 8);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const cols = [['#ff6b5b', '#fff'], ['#3aa0ff', '#fff'], ['#2fbf71', '#fff'], ['#ffb224', '#fff']];
    for (let i = 0; i < 4; i++) {
      const stall = new THREE.Group();
      stall.add(mesh(new THREE.BoxGeometry(5, 1.4, 2.4), lam(C.wood), 0, 0.7, 0));
      for (const sx of [-2.3, 2.3]) stall.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4), lam('#ddd'), sx, 1.7, -1));
      const aw = mesh(new THREE.BoxGeometry(5.6, 0.2, 3), lam(C.white, { map: stripes(cols[i][0], cols[i][1]) }), 0, 3.4, -0.4);
      aw.rotation.x = 0.25;
      stall.add(aw);
      for (let k = 0; k < 4; k++) stall.add(mesh(new THREE.SphereGeometry(0.35, 8, 6), lam(['#ff4d4d', '#ffcc33', '#7ad14a', '#ff8a3d'][k]), -1.5 + k, 1.6, 0.2));
      stall.position.set(-9 + i * 6, 0, 4.5);
      g.add(stall);
    }
    const s = this.sign('MARKET', 6, '#8a2e1a', '#ffe9c9');
    s.position.set(0, 5.4, 0.05);
    g.add(s);
    return g;
  }

  private makeWorkshop() {
    const g = new THREE.Group();
    const b = this.block(15, 8, 12, '#c9b8a6', '#6b5a4c', { roofStuff: false, door: false });
    b.position.y = 4;
    g.add(b);
    for (let i = 0; i < 3; i++) {
      const tooth = this.gable(4.4, 12, 2.6, '#7d6b5c');
      tooth.rotation.y = Math.PI / 2;
      tooth.position.set(-5 + i * 5, 8, 0);
      tooth.scale.set(1, 1, 0.98);
      g.add(tooth);
    }
    g.add(mesh(new THREE.CylinderGeometry(1, 1.3, 9, 14), lam('#a34b36'), 5, 12, -3.5));
    // smoke puffs
    const puffs: THREE.Mesh[] = [];
    const pm = lam('#f3f3f3', { transparent: true, opacity: 0.8 });
    for (let i = 0; i < 7; i++) {
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), pm.clone());
      p.userData.o = i / 7;
      puffs.push(p);
      g.add(p);
    }
    this.ticks.push((t) => {
      for (const p of puffs) {
        const k = (t * 0.25 + p.userData.o) % 1;
        p.position.set(5 + Math.sin(k * 4) * 1.2 + k * 3, 16.5 + k * 12, -3.5 - k * 2);
        p.scale.setScalar(0.6 + k * 2.4);
        (p.material as THREE.MeshLambertMaterial).opacity = 0.75 * (1 - k);
      }
    });
    // turning gear on the wall
    const gear = new THREE.Group();
    gear.add(mesh(new THREE.CylinderGeometry(2, 2, 0.6, 24), lam('#ffb224')));
    for (let i = 0; i < 10; i++) {
      const tth = mesh(new THREE.BoxGeometry(0.7, 0.6, 0.9), lam('#ffb224'));
      const a = (i / 10) * Math.PI * 2;
      tth.position.set(Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3);
      tth.rotation.y = -a;
      gear.add(tth);
    }
    gear.rotation.x = Math.PI / 2;
    gear.position.set(-3.5, 5.5, 6.4);
    g.add(gear);
    this.ticks.push((t) => (gear.rotation.y = t * 0.9));
    const s = this.sign('WORKSHOP', 6, '#3b302a', '#ffb224');
    s.position.set(3.5, 6.2, 6.05);
    g.add(s);
    return g;
  }

  private makeLibrary() {
    const g = new THREE.Group();
    const b = this.block(10, 6.5, 7, '#e8d7f0', '#6a4a8a', { glass: '#ffe7b0', roofStuff: false, shutters: '#6a4a8a', door: false });
    b.position.y = 3.25;
    g.add(b);
    const r = this.gable(10, 7, 2.6, '#6a4a8a');
    r.position.y = 6.5;
    g.add(r);
    // floating open book
    const book = new THREE.Group();
    const pageL = mesh(new THREE.BoxGeometry(1.8, 0.12, 2.4), lam('#fffaf0'), -0.9, 0, 0);
    const pageR = mesh(new THREE.BoxGeometry(1.8, 0.12, 2.4), lam('#fffaf0'), 0.9, 0, 0);
    pageL.rotation.z = 0.25;
    pageR.rotation.z = -0.25;
    book.add(pageL, pageR, mesh(new THREE.BoxGeometry(3.9, 0.1, 2.6), lam('#6a4a8a'), 0, -0.25, 0));
    book.position.set(0, 11, 0);
    g.add(book);
    this.ticks.push((t) => {
      book.position.y = 11 + Math.sin(t * 1.6) * 0.6;
      book.rotation.y = t * 0.5;
      pageR.rotation.z = -0.25 - Math.max(0, Math.sin(t * 2)) * 0.5;
    });
    const s = this.sign('LIBRARY', 5, '#4a2f66', '#fff');
    s.position.set(0, 5.2, 3.55);
    g.add(s);
    return g;
  }

  private makePost() {
    const g = new THREE.Group();
    const b = this.block(9, 6, 7, '#fff1e0', C.roof, { roofStuff: false, shutters: '#d43d2f', door: false });
    b.position.y = 3;
    g.add(b);
    const r = this.gable(9, 7, 2.4, '#d43d2f');
    r.position.y = 6;
    g.add(r);
    const box = new THREE.Group();
    box.add(mesh(new THREE.BoxGeometry(1.2, 1.6, 1), lam('#d43d2f'), 0, 1.3, 0), mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.6), lam('#555'), 0, 0.3, 0));
    box.position.set(5.6, 0, 3.4);
    g.add(box);
    // paper plane looping around
    const plane = new THREE.Group();
    const s1 = new THREE.Shape();
    s1.moveTo(0, 0); s1.lineTo(-0.9, -2.2); s1.lineTo(0, -1.6); s1.lineTo(0.9, -2.2); s1.closePath();
    const pm = mesh(new THREE.ShapeGeometry(s1), lam('#ffffff', { side: THREE.DoubleSide }));
    pm.rotation.x = -Math.PI / 2;
    plane.add(pm);
    g.add(plane);
    this.ticks.push((t) => {
      const a = t * 0.9;
      plane.position.set(Math.cos(a) * 9, 10 + Math.sin(a * 2) * 1.5, Math.sin(a) * 9);
      plane.rotation.y = -a + Math.PI;
      plane.rotation.z = 0.4;
    });
    const s = this.sign('POST OFFICE', 6, '#b3261e', '#fff');
    s.position.set(0, 4.8, 3.55);
    g.add(s);
    return g;
  }

  private makeTent() {
    const g = new THREE.Group();
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 8;
    const x = c.getContext('2d')!;
    for (let i = 0; i < 16; i++) {
      x.fillStyle = i % 2 ? '#ff5a4f' : '#fff6e4';
      x.fillRect(i * 8, 0, 8, 8);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const sm = lam(C.white, { map: t });
    g.add(mesh(new THREE.CylinderGeometry(9, 9, 5, 16, 1, true), sm, 0, 2.5, 0));
    g.add(mesh(new THREE.ConeGeometry(10, 7, 16), sm, 0, 8.5, 0));
    const flag = mesh(new THREE.ConeGeometry(0.8, 2, 3), lam('#ffb224'), 0, 13.5, 0);
    flag.rotation.z = Math.PI / 2;
    g.add(flag, mesh(new THREE.CylinderGeometry(0.08, 0.08, 3), lam('#ccc'), 0, 13, 0));
    this.ticks.push((tt) => (flag.rotation.y = Math.sin(tt * 3) * 0.6));
    // bunting
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tri = mesh(new THREE.ConeGeometry(0.5, 1, 3), lam(['#ff5a4f', '#ffb224', '#3aa0ff', '#2fbf71'][i % 4]), Math.cos(a) * 9.3, 4.6, Math.sin(a) * 9.3);
      tri.rotation.x = Math.PI;
      g.add(tri);
    }
    const s = this.sign('HACKATHONS', 7, '#2b2925', '#ffb224');
    s.position.set(0, 3.2, 9.2);
    g.add(s);
    return g;
  }

  /* ---------------------------- life ---------------------------- */

  private blocked(x: number, z: number) {
    const near = (v: number, l: number, w: number) => Math.abs(v - l) < w;
    if ([-34, 34, -78, 78].some((l) => (near(x, l, 4.5) && Math.abs(z) < 83) || (near(z, l, 4.5) && Math.abs(x) < 83))) return true;
    if (Math.abs(x) < 83 && Math.abs(z) < 83) return true; // inside town: placed by hand
    if (Math.hypot(x - 112, z + 108) < 26) return true; // pond
    if (Math.hypot(x, z - 104) < 16 || (Math.abs(x) < 5 && z > 78 && z < 104)) return true; // tent
    if (Math.hypot(x - SPOTS.windmill.x, z - SPOTS.windmill.z) < 9) return true; // windmill
    if (Math.abs(Math.hypot(x, z) - SPOTS.trainRadius) < 6) return true; // railway
    if (Math.hypot(x - SPOTS.farm.x, z - SPOTS.farm.z) < SPOTS.farm.r) return true; // farm
    if (Math.hypot(x - SPOTS.playground.x, z - SPOTS.playground.z) < SPOTS.playground.r) return true; // playground
    return false;
  }

  private buildTrees() {
    const r = rng(17);
    const spots: [number, number, number][] = [];
    while (spots.length < 300) {
      const x = (r() - 0.5) * 420;
      const z = (r() - 0.5) * 420;
      if (Math.hypot(x, z) > 210 || this.blocked(x, z)) continue;
      spots.push([x, z, 0.7 + r() * 0.8]);
    }
    // a few inside the blocks
    // block corners (buildings sit in the middle of each block)
    for (const bx of [-56, 0, 56]) {
      for (const bz of [-56, 0, 56]) {
        if (bx === 0 && bz === 0) continue;
        const hx = bx === 0 ? 27 : 15;
        const hz = bz === 0 ? 27 : 15;
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) spots.push([bx + sx * hx, bz + sz * hz, 0.75 + r() * 0.3]);
      }
    }
    // plaza corners
    for (const [x, z] of [[-27, -27], [27, -27], [-27, 27], [27, 27], [-27, 0], [27, 0]]) spots.push([x, z, 0.8]);
    const n = spots.length;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 2.4, 6), lam(C.wood), n);
    // layered pines and clumped crowns instead of a single cone or ball
    const merged = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
    const pine = merged([
      new THREE.ConeGeometry(2.4, 2.8, 8).translate(0, -1.2, 0),
      new THREE.ConeGeometry(1.95, 2.5, 8).translate(0, 0.25, 0),
      new THREE.ConeGeometry(1.4, 2.3, 8).translate(0, 1.65, 0),
    ]);
    const crown = merged([
      new THREE.IcosahedronGeometry(1.85, 0),
      new THREE.IcosahedronGeometry(1.25, 0).translate(1.35, -0.45, 0.35),
      new THREE.IcosahedronGeometry(1.15, 0).translate(-1.25, -0.35, -0.5),
      new THREE.IcosahedronGeometry(1.1, 0).translate(0.15, 1.35, -0.2),
    ]);
    const leafA = new THREE.InstancedMesh(pine, this.snowy(lam('#3f9d4f')), n);
    const leafB = new THREE.InstancedMesh(crown, this.snowy(lam('#5cb85c')), n);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    spots.forEach(([x, z, k], i) => {
      s.setScalar(k);
      m.compose(new THREE.Vector3(x, 1.2 * k, z), q, s);
      trunk.setMatrixAt(i, m);
      const round = i % 3 === 0;
      m.compose(new THREE.Vector3(x, (round ? 4 : 4.6) * k, z), q, round ? new THREE.Vector3(0.001, 0.001, 0.001) : s);
      leafA.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 4 * k, z), q, round ? s : new THREE.Vector3(0.001, 0.001, 0.001));
      leafB.setMatrixAt(i, m);
    });
    const tint = new THREE.Color();
    spots.forEach((_, i) => {
      tint.setHSL(0.22 + r() * 0.12, 0.35 * r(), 0.84 + r() * 0.16);
      leafA.setColorAt(i, tint);
      leafB.setColorAt(i, tint);
    });
    for (const im of [trunk, leafA, leafB]) {
      im.castShadow = true;
      im.receiveShadow = true;
      this.scene.add(im);
    }
    // soft contact shadow under every tree
    const shade = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: this.softTex, color: '#14200c', transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
      n,
    );
    spots.forEach(([x, z, k], i) => {
      m.compose(new THREE.Vector3(x, 0.46, z), q, s.set(7 * k, 1, 7 * k));
      shade.setMatrixAt(i, m);
    });
    this.scene.add(shade);
  }

  /** Benches and flowerbeds so the bigger blocks feel like places, not empty lots. */
  private buildParks() {
    const r = rng(53);
    const bench = () => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.BoxGeometry(3, 0.25, 1), lam(C.wood), 0, 1, 0));
      g.add(mesh(new THREE.BoxGeometry(3, 0.9, 0.2), lam(C.wood), 0, 1.6, -0.45));
      for (const x of [-1.2, 1.2]) g.add(mesh(new THREE.BoxGeometry(0.15, 1, 0.9), lam('#3c3f48'), x, 0.5, 0));
      return shadow(g);
    };
    const bed = (col: string) => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.6, 18), lam('#9b7b5b'), 0, 0.3, 0));
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4;
        const rr = 0.4 + (k % 3) * 0.6;
        g.add(mesh(new THREE.SphereGeometry(0.42, 8, 6), lam(k % 3 === 0 ? '#3f9d4f' : col), Math.cos(a) * rr, 0.9, Math.sin(a) * rr));
      }
      return g;
    };
    const cols = ['#ff6b8a', '#ffd24d', '#b36bff', '#ff8a3d', '#ff5a4f'];
    for (const p of PLACES) {
      if (p.id === 'tent' || p.id === 'library' || p.id === 'post' || p.id === 'hall') continue;
      const off = p.x === 0 || p.z === 0 ? 20 : 12;
      const along = p.x === 0 ? 'x' : 'z';
      for (const s of [-1, 1]) {
        const b = bench();
        const f = bed(cols[Math.floor(r() * cols.length)]);
        if (along === 'x') {
          b.position.set(p.x + s * off, 0.4, p.z + 13);
          f.position.set(p.x + s * (off + 5), 0.4, p.z + 9);
        } else {
          b.position.set(p.x + 13 * Math.sign(-p.x || 1), 0.4, p.z + s * off);
          b.rotation.y = Math.PI / 2 * Math.sign(p.x || 1);
          f.position.set(p.x + 9 * Math.sign(-p.x || 1), 0.4, p.z + s * (off + 5));
        }
        this.scene.add(b, f);
      }
    }
    // plaza benches around the fountain
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.5;
      const b = bench();
      b.position.set(Math.cos(a) * 10, 0.4, 14 + Math.sin(a) * 10);
      b.rotation.y = -a - Math.PI / 2;
      this.scene.add(b);
    }
  }

  /** Lamps along every road. Bulbs, glow halos and light pools all switch on together at dusk or under heavy cloud. */
  private buildLamps() {
    this.lampMat = lam('#fff4d6', { emissive: '#ffcf7a', emissiveIntensity: 0.1 });
    this.carLightMat = new THREE.MeshBasicMaterial({ map: this.softTex, color: '#fff0c0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, fog: false });
    this.beamGeo = new THREE.PlaneGeometry(5.2, 11).rotateX(-Math.PI / 2);

    const lines = [-78, -34, 34, 78];
    const spots: { x: number; z: number; rot: number }[] = [];
    let n = 0;
    for (const L of lines) {
      for (let k = -72; k <= 72; k += 18) {
        const side = n++ % 2 ? 1 : -1;
        if (!lines.some((m) => Math.abs(k - m) < 10)) spots.push({ x: L + side * 4.7, z: k, rot: side > 0 ? Math.PI : 0 });
        const kx = k + 6;
        if (!lines.some((m) => Math.abs(kx - m) < 10)) spots.push({ x: kx, z: L + side * 4.7, rot: side > 0 ? Math.PI / 2 : -Math.PI / 2 });
      }
    }
    const lamps = spots.filter((q) => Math.hypot(q.x + 14, q.z - 30) > 5);

    const post = mergeGeometries([
      new THREE.CylinderGeometry(0.13, 0.19, 5.4, 8).translate(0, 2.7, 0),
      new THREE.BoxGeometry(1.5, 0.14, 0.16).translate(0.62, 5.35, 0),
      new THREE.BoxGeometry(0.95, 0.2, 0.6).translate(1.15, 5.22, 0),
      new THREE.CylinderGeometry(0.3, 0.3, 0.3, 8).translate(0, 0.15, 0),
    ]);
    const posts = new THREE.InstancedMesh(post, lam('#2f3239'), lamps.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8), this.lampMat, lamps.length);
    this.lampPools = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: this.softTex, color: '#ffd9a0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, fog: false }),
      lamps.length,
    );
    const halo = new Float32Array(lamps.length * 3);
    const o = new THREE.Object3D();
    lamps.forEach((q, i) => {
      o.position.set(q.x, 0.4, q.z);
      o.rotation.set(0, q.rot, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      posts.setMatrixAt(i, o.matrix);
      const bx = q.x + 1.15 * Math.cos(q.rot);
      const bz = q.z - 1.15 * Math.sin(q.rot);
      o.rotation.set(0, 0, 0);
      o.position.set(bx, 0.4 + 5.0, bz);
      o.updateMatrix();
      bulbs.setMatrixAt(i, o.matrix);
      halo.set([bx, 5.4, bz], i * 3);
      o.position.set(bx, 0.5, bz);
      o.scale.setScalar(17);
      o.updateMatrix();
      this.lampPools.setMatrixAt(i, o.matrix);
    });
    posts.castShadow = true;
    this.lampPools.renderOrder = 1;
    this.scene.add(posts, bulbs, this.lampPools);
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(halo, 3));
    this.lampHalo = new THREE.Points(hg, new THREE.PointsMaterial({ map: this.softTex, color: '#ffcf86', size: 4.6, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.lampHalo.frustumCulled = false;
    this.scene.add(this.lampHalo);
  }

  private makeCar(color: string) {
    const g = new THREE.Group();
    g.add(mesh(new RoundedBoxGeometry(2.1, 1, 4, 3, 0.35), lam(color), 0, 0.95, 0));
    g.add(mesh(new RoundedBoxGeometry(1.8, 0.85, 2.1, 3, 0.3), lam(color), 0, 1.75, -0.25));
    const glass = lam('#2b3a4a', { emissive: '#9fd6ff', emissiveIntensity: 0.12 });
    g.add(mesh(new THREE.BoxGeometry(1.84, 0.5, 1.7), glass, 0, 1.85, -0.25));
    g.add(mesh(new THREE.BoxGeometry(1.5, 0.55, 0.1), glass, 0, 1.8, 0.82));
    g.add(mesh(new THREE.BoxGeometry(2.14, 0.12, 0.25), lam('#bbbbbb'), 0, 0.55, 2));
    g.add(mesh(new THREE.BoxGeometry(2.14, 0.12, 0.25), lam('#bbbbbb'), 0, 0.55, -2));
    const tail = this.glow('#ff2a2a', 0.25);
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.25, 0.1), tail, -0.65, 1, -2.02), mesh(new THREE.BoxGeometry(0.5, 0.25, 0.1), tail, 0.65, 1, -2.02));
    const beam = new THREE.Mesh(this.beamGeo, this.carLightMat);
    beam.position.set(0, 0.1, 7.2);
    beam.renderOrder = 2;
    g.add(beam);
    const wm = lam('#222');
    for (const [x, z] of [[-1, 1.2], [1, 1.2], [-1, -1.2], [1, -1.2]]) {
      const w = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.35, 10), wm, x, 0.42, z);
      w.rotation.z = Math.PI / 2;
      g.add(w);
    }
    const hl = this.glow('#fff6c8', 0.1);
    g.add(mesh(new THREE.BoxGeometry(0.4, 0.25, 0.1), hl, -0.6, 1, 1.92), mesh(new THREE.BoxGeometry(0.4, 0.25, 0.1), hl, 0.6, 1, 1.92));
    return g;
  }

  private buildCars() {
    const colors = ['#ff5a4f', '#3aa0ff', '#ffcc33', '#2fbf71', '#ff8fb1', '#ffffff', '#8a6cff', '#ff8a3d', '#4fd1c5', '#f2f2f2'];
    const cars: { g: THREE.Group; h: number; s: number; v: number; lane: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const g = shadow(this.makeCar(colors[i]));
      const inner = i < 6;
      const h = inner ? 34 : 78;
      cars.push({ g, h, s: i / (inner ? 6 : 4), v: (inner ? 0.00078 : 0.0004) * (0.8 + (i % 3) * 0.15), lane: i % 2 ? 1.5 : -1.5 });
      g.position.y = 0.4;
      g.userData.actor = 'car';
      g.userData.hop = 0;
      this.actors.push(g);
      this.scene.add(g);
    }
    const p = new THREE.Vector3();
    this.ticks.push((_, dt) => {
      for (const c of cars) {
        // lane -1.5 runs the other way round
        c.s += c.v * dt * (c.lane > 0 ? 1 : -1);
        const a = onLoop(c.h, c.s, c.lane, p);
        c.g.position.set(p.x, 0.4 + c.g.userData.hop, p.z);
        const target = a + (c.lane > 0 ? 0 : Math.PI);
        let d = target - c.g.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        c.g.rotation.y += d * Math.min(1, dt * 10);
      }
    });
  }

  private buildPeople() {
    const r = rng(29);
    const people: { g: THREE.Group; h: number; s: number; v: number; ph: number }[] = [];
    const shirts = ['#ff5a4f', '#3aa0ff', '#ffcc33', '#2fbf71', '#8a6cff', '#ff8a3d', '#ffffff', '#4fd1c5'];
    for (let i = 0; i < 34; i++) {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CapsuleGeometry(0.42, 0.9, 4, 8), lam(shirts[i % shirts.length]), 0, 1.05, 0));
      g.add(mesh(new THREE.SphereGeometry(0.36, 10, 8), lam(['#f1c27d', '#c68642', '#8d5524', '#ffdbac'][i % 4]), 0, 2.15, 0));
      shadow(g);
      g.userData.actor = 'person';
      this.actors.push(g);
      this.scene.add(g);
      people.push({ g, h: [28, 40, 72][i % 3], s: r(), v: ((0.00022 + r() * 0.0001) * 20) / [28, 40, 72][i % 3] * (r() < 0.5 ? -1 : 1), ph: r() * 10 });
    }
    const p = new THREE.Vector3();
    this.ticks.push((t, dt) => {
      for (const q of people) {
        q.s += q.v * dt;
        const a = onLoop(q.h, q.s, 0, p);
        q.g.position.set(p.x, 0.4 + Math.abs(Math.sin(t * 8 + q.ph)) * 0.25, p.z);
        q.g.rotation.y = a + (q.v < 0 ? Math.PI : 0);
      }
    });
  }

  private buildFountain() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(4, 4.4, 1, 24), lam('#d9cfbd'), 0, 0.5, 0));
    const water = mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.2, 24), lam('#6fc3f0', { emissive: '#2a6f9a', emissiveIntensity: 0.2 }), 0, 1.0, 0);
    g.add(water, mesh(new THREE.CylinderGeometry(0.5, 0.7, 2.6, 12), lam('#d9cfbd'), 0, 1.6, 0));
    g.position.set(0, 0.4, 14);
    this.scene.add(shadow(g));
    const n = 140;
    const pos = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const drops = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#d9f2ff', size: 0.35, transparent: true, opacity: 0.9 }));
    drops.position.set(0, 0.4, 14);
    this.scene.add(drops);
    const seeds = Array.from({ length: n }, (_, i) => [((i * 2.39996) % (Math.PI * 2)), (i / n)]);
    this.ticks.push((t) => {
      for (let i = 0; i < n; i++) {
        const [a, o] = seeds[i];
        const k = (t * 0.6 + o) % 1;
        const rad = k * 3.2;
        pos[i * 3] = Math.cos(a) * rad;
        pos[i * 3 + 1] = 3 + k * 7 - k * k * 9.5;
        pos[i * 3 + 2] = Math.sin(a) * rad;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  private buildClouds() {
    const r = rng(41);
    const m = lam('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.15 });
    this.cloudMat = m;
    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      for (let k = 0; k < 5; k++) {
        const s = mesh(new THREE.IcosahedronGeometry(3 + r() * 3, 1), m, k * 3.6 - 7, r() * 2, (r() - 0.5) * 4);
        s.castShadow = true;
        g.add(s);
      }
      g.position.set((r() - 0.5) * 520, 112 + r() * 22, (r() - 0.5) * 420);
      g.userData.v = 0.03 + r() * 0.04;
      clouds.push(g);
      this.scene.add(g);
    }
    this.ticks.push((_, dt) => {
      for (const c of clouds) {
        c.position.x += c.userData.v * dt * (this.weather?.state.wind ?? 1);
        if (c.position.x > 270) c.position.x = -270;
      }
    });
  }

  private buildBirds() {
    const flocks: { g: THREE.Group; wings: THREE.Mesh[]; r: number; y: number; v: number; o: number }[] = [];
    const m = lam('#2b2925', { side: THREE.DoubleSide });
    for (let f = 0; f < 3; f++) {
      const g = new THREE.Group();
      const wings: THREE.Mesh[] = [];
      for (let b = 0; b < 5; b++) {
        const bird = new THREE.Group();
        for (const s of [-1, 1]) {
          const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), m);
          w.geometry.translate(0.7 * s, 0, 0);
          wings.push(w);
          w.userData.s = s;
          bird.add(w);
        }
        bird.position.set((b % 2 ? 1 : -1) * Math.ceil(b / 2) * 1.8, 0, -Math.ceil(b / 2) * 1.8);
        g.add(bird);
      }
      this.scene.add(g);
      flocks.push({ g, wings, r: 80 + f * 30, y: 42 + f * 7, v: 0.09 + f * 0.02, o: f * 2 });
    }
    this.ticks.push((t) => {
      for (const fl of flocks) {
        const a = t * fl.v + fl.o;
        fl.g.position.set(Math.cos(a) * fl.r, fl.y + Math.sin(t * 0.5 + fl.o) * 3, Math.sin(a) * fl.r);
        fl.g.rotation.y = -a;
        for (const w of fl.wings) w.rotation.z = Math.sin(t * 9 + fl.o) * 0.6 * w.userData.s;
      }
    });
  }

  private buildWindmill() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(2, 3, 12, 8), lam('#f4ede0'), 0, 6, 0));
    const cap = mesh(new THREE.ConeGeometry(2.6, 3, 8), this.snowy(lam(C.roof)), 0, 13.5, 0);
    g.add(cap);
    const blades = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const b = mesh(new THREE.BoxGeometry(1.4, 9, 0.2), lam('#fff'), 0, 4.5, 0);
      const arm = new THREE.Group();
      arm.add(b);
      arm.rotation.z = (i / 4) * Math.PI * 2;
      blades.add(arm);
    }
    blades.position.set(0, 11, 3.2);
    g.add(blades);
    g.position.set(SPOTS.windmill.x, 0, SPOTS.windmill.z);
    g.rotation.y = 0.6;
    this.scene.add(shadow(g));
    this.ticks.push((t) => (blades.rotation.z = t * 0.8));
  }

  private buildStars() {
    const n = 500;
    const pos = new Float32Array(n * 3);
    const r = rng(9);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const e = 0.15 + r() * 1.2;
      const d = 750;
      pos.set([Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
    this.scene.add(this.stars);
  }

  /** Small things don't need to cast shadows; it halves the shadow pass. */
  private optimise() {
    const sphere = new THREE.Sphere();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).blending === THREE.AdditiveBlending) m.castShadow = false;
      if (!m.isMesh || !m.castShadow || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      sphere.copy(m.geometry.boundingSphere!);
      const s = Math.max(m.scale.x, m.scale.y, m.scale.z);
      if (sphere.radius * s < 1.3) m.castShadow = false;
    });
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
  }

  private frameNo = 0;
  private slowFrames = 0;
  private lowQuality = false;

  /** Drop to lower resolution and shadows if the device can't keep up. */
  private adapt(dt: number) {
    this.frameNo++;
    this.renderer.shadowMap.needsUpdate = this.frameNo % 2 === 0;
    if (this.lowQuality || this.frameNo < 120 || document.hidden) return;
    this.slowFrames = dt > 0.028 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2);
    if (this.slowFrames > 90) {
      this.lowQuality = true;
      this.renderer.setPixelRatio(1);
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.resize();
    }
  }

  private snowy<M extends THREE.MeshLambertMaterial>(m: M): M {
    this.snowMats.push([m, m.color.clone()]);
    return m;
  }

  private ensureAudio() {
    try {
      this.audio ??= new AudioContext();
    } catch {
      return null;
    }
    return this.audio;
  }

  setWeather(mode: WeatherMode | 'auto') {
    this.weather.set(mode);
  }

  private tmpC = new THREE.Color();
  private snowWhite = new THREE.Color('#f4f7fb');

  private static DAY_T = new THREE.Color('#4f9fe6');
  private static DAY_B = new THREE.Color('#bfe3f7');
  private static NIGHT_T = new THREE.Color('#04071a');
  private static NIGHT_B = new THREE.Color('#131b3a');
  private static DUSK_T = new THREE.Color('#5d6fb5');
  private static DUSK_B = new THREE.Color('#ff9a5c');
  private sunDir = new THREE.Vector3();

  /** Sky, sun, lamps, fog and snow cover from the time of day plus the weather. */
  private applyEnv(dt: number) {
    if (this.timeMode === 'auto') this.hour = (this.hour + dt * 0.27) % 24;
    const sm = THREE.MathUtils.smoothstep;
    const a = ((this.hour - 6) / 24) * Math.PI * 2;
    const elev = Math.sin(a);
    const v = 1 - sm(elev, -0.2, 0.14);
    this.night.v = v;
    const dusk = 1 - sm(Math.abs(elev), 0, 0.32);
    const w = this.weather.state;
    const over = Math.min(1, Math.max(w.cloud, w.rain * 0.8, w.storm, w.snow * 0.6, w.fog * 0.7));
    const tmp = this.tmpC;
    const mod = (c: THREE.Color) => {
      c.lerp(tmp.set(v > 0.5 ? '#141a2b' : '#9aa5b1'), over * 0.8);
      if (w.storm > 0) c.lerp(tmp.set('#2f3640'), w.storm * 0.55 * (1 - v * 0.5));
      if (w.fog > 0) c.lerp(tmp.set(v > 0.5 ? '#232838' : '#c9d0d6'), w.fog * 0.75);
      if (w.flash > 0) c.lerp(tmp.set('#e8e6ff'), w.flash * 0.75);
      return c;
    };
    const bottom = mod(Town.DAY_B.clone().lerp(Town.NIGHT_B, v).lerp(Town.DUSK_B, dusk * 0.85 * (1 - v * 0.5)));
    const top = mod(Town.DAY_T.clone().lerp(Town.NIGHT_T, v).lerp(Town.DUSK_T, dusk * 0.7 * (1 - v * 0.5)));
    (this.scene.background as THREE.Color).copy(bottom);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(bottom);
    const thick = Math.max(w.fog, w.rain * 0.45, w.snow * 0.45);
    fog.near = 230 - thick * 200;
    fog.far = 560 - thick * 380;

    // the sun crosses the sky; the moon takes over after dark
    this.sunDir.set(-Math.cos(a), elev, 0.35).normalize();
    this.sun.position.set(-Math.cos(a) * 150, Math.max(Math.abs(elev), 0.28) * 150, 60);
    const warm = sm(elev, 0, 0.45);
    this.sun.color.set('#ff8f4a').lerp(tmp.set('#fff1d6'), warm).lerp(tmp.set('#8fa8ff'), v);
    this.sun.intensity = (1.9 * (0.45 + 0.55 * warm) * (1 - v) + 0.55 * v) * (1 - over * 0.7) + w.flash * 1.2;
    this.hemi.intensity = (1.15 - v * 0.72) * (1 - over * 0.3) + w.flash * 2.2;
    this.hemi.color.set('#dff1ff').lerp(tmp.set('#ffb58a'), dusk * 0.5 * (1 - v)).lerp(tmp.set('#5b6fb0'), v);

    this.skyMat.uniforms.uTop.value.copy(top);
    this.skyMat.uniforms.uBottom.value.copy(bottom);
    this.skyMat.uniforms.uSunDir.value.copy(this.sunDir);
    this.skyMat.uniforms.uGlow.value.set('#fff2c8').lerp(tmp.set('#ff8a3a'), dusk).multiplyScalar((1 - v) * (0.16 + dusk * 0.85) * (1 - over * 0.85));
    this.skyDome.position.copy(this.camera.position);
    this.sunSprite.position.copy(this.camera.position).addScaledVector(this.sunDir, 600);
    this.moonSprite.position.copy(this.camera.position).addScaledVector(this.sunDir, -600);
    (this.sunSprite.material as THREE.SpriteMaterial).opacity = (1 - v) * (1 - over * 0.9);
    (this.sunSprite.material as THREE.SpriteMaterial).color.set('#fff4c8').lerp(tmp.set('#ff9a55'), dusk);
    (this.moonSprite.material as THREE.SpriteMaterial).opacity = v * (1 - over * 0.9);

    // lamps, windows and headlights come on at dusk or when it turns gloomy
    const lamp = Math.max(sm(v, 0.1, 0.65), over * 0.6);
    this.lampMat.emissiveIntensity = 0.1 + lamp * 2.4;
    (this.lampHalo.material as THREE.PointsMaterial).opacity = lamp * 0.85;
    (this.lampPools.material as THREE.MeshBasicMaterial).opacity = lamp * 0.55;
    this.carLightMat.opacity = lamp * 0.6;
    this.lampHalo.visible = this.lampPools.visible = lamp > 0.01;
    const dark = Math.max(sm(v, 0.05, 0.6), over * 0.45);
    for (const m of this.windowMats) m.emissiveIntensity = dark * 1.1;
    for (const m of this.glowMats) m.emissiveIntensity = (m.userData.base ?? 0.2) + Math.max(v, over * 0.6) * 1.6;
    (this.stars.material as THREE.PointsMaterial).opacity = v * (1 - over);
    this.cloudMat.color.set('#ffffff').lerp(tmp.set(w.storm > 0.3 ? '#4a5260' : '#9aa3ad'), over * 0.85).lerp(tmp.set('#ffc9a0'), dusk * 0.45 * (1 - over)).lerp(tmp.set('#3a4264'), v * 0.7);
    this.cloudMat.emissiveIntensity = 0.15 * (1 - over) * (1 - v);
    // snow cover, and a darker wet look in the rain
    const cover = w.snowCover;
    const wet = w.rain * 0.22;
    for (const [m, orig] of this.snowMats) {
      m.color.copy(orig).multiplyScalar(1 - wet).lerp(this.snowWhite, cover * 0.85);
    }
  }

  /* ---------------------------- labels ---------------------------- */

  private buildLabels() {
    for (const p of PLACES) {
      const el = document.createElement('button');
      el.className = 'place-label';
      el.innerHTML = `<b>${p.name}</b><span>${this.signs[p.id]}</span>`;
      el.title = p.section;
      el.addEventListener('click', () => this.onBuilding(p.id));
      el.addEventListener('pointerenter', () => (this.hovered = p.id));
      el.addEventListener('pointerleave', () => (this.hovered = null));
      this.labelLayer.appendChild(el);
      this.labels.set(p.id, el);
    }
  }

  private updateLabels() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const compact = this.camera.position.distanceTo(this.controls.target) > 260 || this.narrow;
    const cands: { id: PlaceId; el: HTMLElement; x: number; y: number; d: number }[] = [];
    for (const p of PLACES) {
      const el = this.labels.get(p.id)!;
      this.tmp.set(p.x, p.h + 4, p.z).project(this.camera);
      if (this.tmp.z >= 1 || Math.abs(this.tmp.x) > 1.05 || Math.abs(this.tmp.y) > 1.05) {
        el.style.visibility = 'hidden';
        continue;
      }
      const dx = p.x - this.camera.position.x, dz = p.z - this.camera.position.z;
      cands.push({ id: p.id, el, x: ((this.tmp.x + 1) / 2) * w, y: ((1 - this.tmp.y) / 2) * h, d: dx * dx + dz * dz + this.camera.position.y ** 2 });
    }
    const rank = (c: { id: PlaceId; d: number }) => (c.id === this.selected ? -2e9 : c.id === this.hovered ? -1e9 : c.d);
    cands.sort((a, b) => rank(a) - rank(b));
    const placer = new Placer();
    for (const c of cands) {
      const el = c.el;
      if (el.dataset.c !== (compact ? '1' : '0')) {
        el.classList.toggle('compact', compact);
        el.dataset.c = compact ? '1' : '0';
        this.labelSize.delete(el);
      }
      let sz = this.labelSize.get(el);
      if (!sz) {
        sz = [el.offsetWidth, el.offsetHeight];
        if (sz[0] > 0) this.labelSize.set(el, sz);
      }
      const ok = placer.place(c.x, c.y, sz[0] || 90, sz[1] || 30);
      el.style.visibility = ok ? '' : 'hidden';
      if (!ok) continue;
      el.style.transform = `translate3d(${c.x}px, ${c.y}px, 0) translate(-50%, -100%)`;
      el.classList.toggle('hover', this.hovered === c.id);
    }
  }

  /* ---------------------------- loop ---------------------------- */

  private loop = () => {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    if (this.interior) {
      this.interior.tick(this.reduced ? 0 : t);
      if (window.matchMedia('(hover: hover)').matches && !document.querySelector('.ex-label:hover')) {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        this.interior.hovered = this.interior.pick(this.raycaster);
      }
      this.canvas.style.cursor = this.interior.hovered !== -1 ? 'pointer' : '';
      this.controls.update();
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.render(this.interior.scene, this.camera);
      this.interior.updateLabels(this.camera);
      return;
    }
    if (!this.reduced) for (const f of this.ticks) f(t, dt * 60);
    else this.ticks[0]?.(t, 0);
    this.weather.tick(t, dt, this.controls.target, this.night.v > 0.5, this.camera.position.distanceTo(this.controls.target));
    this.adapt(dt);
    this.applyEnv(dt);

    // hover: lift the building a touch
    if (window.matchMedia('(hover: hover)').matches && !document.querySelector('.place-label:hover')) {
      const id = this.pick();
      if (id !== this.hovered) this.hovered = id;
    }
    this.canvas.style.cursor = this.hovered ? 'pointer' : '';
    for (const [id, g] of this.buildings) {
      const up = id === this.hovered || id === this.selected ? 0.9 : 0.4;
      g.position.y += (up - g.position.y) * 0.15;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.updateLabels();
    this.updateBubbles();
  };

  /* ============================== people & cars ============================== */

  private pickActor() {
    const hit = this.raycaster.intersectObjects(this.actors, true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !o.userData.actor) o = o.parent;
    return o;
  }

  private beep(freqs: number[], dur: number, type: OscillatorType = 'square') {
    try {
      this.audio ??= new AudioContext();
      const ctx = this.audio;
      freqs.forEach((f, k) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.value = f;
        const t0 = ctx.currentTime + k * dur * 1.1;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g).connect(ctx.destination);
        o.start(t0);
        o.stop(t0 + dur + 0.02);
      });
    } catch {
      /* sound is optional */
    }
  }

  private poke(actor: THREE.Object3D) {
    const kind = actor.userData.actor;
    if (kind === 'train') {
      this.beep([523, 659], 0.35, 'sine');
      this.say(actor, 'Choo choo! Next stop: the Arcade.');
      return;
    }
    if (kind === 'cow') {
      this.beep([140, 110], 0.4, 'sawtooth');
      gsap.fromTo(actor.scale, { y: 1 }, { y: 1.12, duration: 0.2, yoyo: true, repeat: 1 });
      this.say(actor, 'Moooo. The farm is quieter than the AI Tower.');
      return;
    }
    if (kind === 'duck') {
      this.beep([880, 700], 0.07, 'square');
      gsap.fromTo(actor.position, { y: 0 }, { y: 1.2, duration: 0.18, yoyo: true, repeat: 1 });
      this.say(actor, 'Quack!');
      return;
    }
    if (kind === 'balloon') {
      this.beep([392, 523, 659], 0.15, 'sine');
      this.say(actor, `Great view from up here! It's ${this.weather.mode} today.`);
      return;
    }
    if (actor.userData.actor === 'car') {
      this.beep([392, 392], 0.14);
      gsap.fromTo(actor.userData, { hop: 0 }, { hop: 1.6, duration: 0.22, yoyo: true, repeat: 1, ease: 'power2.out' });
      gsap.fromTo(actor.rotation, { z: 0 }, { z: 0.25, duration: 0.11, yoyo: true, repeat: 3 });
      this.say(actor, 'Beep beep!');
      return;
    }
    this.beep([660, 880], 0.08, 'sine');
    gsap.fromTo(actor.scale, { y: 1 }, { y: 1.25, duration: 0.15, yoyo: true, repeat: 1 });
    const line = this.chatter.length ? this.chatter[this.chatIndex++ % this.chatter.length] : 'Hello!';
    this.say(actor, line);
  }

  private say(obj: THREE.Object3D, text: string) {
    const old = this.bubbles.find((b) => b.obj === obj);
    if (old) {
      old.el.remove();
      this.bubbles.splice(this.bubbles.indexOf(old), 1);
    }
    const el = document.createElement('div');
    el.className = 'bubble';
    el.textContent = text;
    this.labelLayer.appendChild(el);
    this.bubbles.push({ el, obj, until: performance.now() + 4500 });
  }

  private updateBubbles() {
    const now = performance.now();
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.bubbles = this.bubbles.filter((b) => {
      if (now > b.until) {
        b.el.remove();
        return false;
      }
      this.tmp.copy(b.obj.position).add(new THREE.Vector3(0, b.obj.userData.bubbleY ?? 3.4, 0)).project(this.camera);
      b.el.style.transform = `translate3d(${((this.tmp.x + 1) / 2) * w}px, ${((1 - this.tmp.y) / 2) * h}px, 0) translate(-50%, -100%)`;
      b.el.style.display = this.tmp.z < 1 ? '' : 'none';
      return true;
    });
  }

  /* ============================== interiors ============================== */

  private fade(on: boolean) {
    document.body.classList.toggle('fading', on);
    return new Promise((r) => setTimeout(r, this.reduced ? 0 : 380));
  }

  /** Walk up to the building, fade, and step into its room. */
  async enter(interior: Interior, focus = -1) {
    const p = PLACES.find((q) => q.id === interior.place)!;
    if (!this.interior && !this.reduced) {
      const door = new THREE.Vector3(p.x, 2, p.z);
      const toCam = this.camera.position.clone().sub(door).setY(0).normalize();
      gsap.to(this.camera.position, { x: door.x + toCam.x * 8, y: 5, z: door.z + toCam.z * 8, duration: 0.7, ease: 'power2.in' });
      gsap.to(this.controls.target, { x: door.x, y: 3, z: door.z, duration: 0.7, ease: 'power2.in' });
      await new Promise((r) => setTimeout(r, 450));
    }
    await this.fade(true);
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.controls.target);
    this.interior?.setLabels(false);
    this.interior = interior;
    this.weather.setActive(false);
    interior.focused = -1;
    interior.setLabels(true);
    document.body.classList.add('inside');
    this.bubbles.forEach((b) => b.el.remove());
    this.bubbles = [];
    this.controls.autoRotate = false;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 70;
    this.controls.maxPolarAngle = 1.48;
    this.controls.enablePan = false;
    const o = interior.overview(this.narrow);
    this.camera.position.copy(o.pos).add(new THREE.Vector3(0, 3, 12));
    this.controls.target.copy(o.target);
    await this.fade(false);
    if (focus >= 0) this.focusExhibit(focus);
    else this.flyTo(o.pos, o.target);
  }

  focusExhibit(i: number) {
    if (!this.interior) return;
    this.interior.focused = i;
    this.interior.guideTo(i, this.narrow);
    const pose = i >= 0 ? this.interior.focus(i, this.narrow) : this.interior.overview(this.narrow);
    this.flyTo(pose.pos, pose.target);
  }

  async exit() {
    if (!this.interior) return;
    const place = this.interior.place;
    await this.fade(true);
    this.interior.setLabels(false);
    this.interior.focused = -1;
    this.interior = null;
    this.weather.setActive(true);
    document.body.classList.remove('inside');
    this.controls.minDistance = 18;
    this.controls.maxDistance = 330;
    this.controls.maxPolarAngle = 1.32;
    this.controls.enablePan = true;
    const p = PLACES.find((q) => q.id === place)!;
    this.camera.position.set(p.x + 8, 6, p.z + 10);
    this.controls.target.set(p.x, 3, p.z);
    await this.fade(false);
    this.select(place);
  }

}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

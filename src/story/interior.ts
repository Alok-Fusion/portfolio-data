import * as THREE from 'three';
import type { PlaceId } from './town';
import { makeGuide, type GuideRig } from './guide';
import { Ambience } from './ambience';
import { Placer, safeRight } from './layout';

let audio: AudioContext | null = null;
/** Tiny synth blips; sound is optional, so failures are ignored. */
export function blip(freqs: number[], dur = 0.09, type: OscillatorType = 'triangle') {
  try {
    audio ??= new AudioContext();
    const ctx = audio;
    freqs.forEach((f, k) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      const t0 = ctx.currentTime + k * dur;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    });
  } catch {
    /* no sound */
  }
}

export type Kind = 'cabinet' | 'bench' | 'rack' | 'stall' | 'machine' | 'holo' | 'desk' | 'frame' | 'booth' | 'book' | 'sign' | 'pedestal';

/** One thing you can walk up to inside a building. */
export type Exhibit = {
  title: string;
  sub: string;
  html: string;
  badge?: string;
  /** Longer spoken text for the automatic tour. */
  narrate?: string;
  image?: string;
  big?: string;
  kind?: Kind;
};

type Theme = { wall: string; floor: string; floor2: string; accent: string; kind: Kind; light: string; dark?: boolean };

export const THEMES: Record<PlaceId, Theme> = {
  arcade: { wall: '#2a1745', floor: '#1b1030', floor2: '#24163f', accent: '#ff5ec8', kind: 'cabinet', light: '#ffd1f3', dark: true },
  lab: { wall: '#e6f2f3', floor: '#cfe3e6', floor2: '#bfd8dc', accent: '#1f6f6a', kind: 'bench', light: '#ffffff' },
  tower: { wall: '#1d2a55', floor: '#141d3d', floor2: '#1a244a', accent: '#7cc7ff', kind: 'rack', light: '#cfe6ff', dark: true },
  market: { wall: '#ffe7c4', floor: '#d9a86c', floor2: '#cc9a5e', accent: '#d9623b', kind: 'stall', light: '#fff4e0' },
  workshop: { wall: '#d8cbbd', floor: '#8f8173', floor2: '#857769', accent: '#ffb224', kind: 'machine', light: '#fff1d6' },
  observatory: { wall: '#2b2450', floor: '#1f1a3c', floor2: '#262046', accent: '#b9a7e6', kind: 'holo', light: '#e6dcff', dark: true },
  office: { wall: '#e9f1f8', floor: '#a8bdcf', floor2: '#9cb2c5', accent: '#2f6fd1', kind: 'desk', light: '#ffffff' },
  university: { wall: '#f2dcc2', floor: '#a5704a', floor2: '#9a6743', accent: '#7a2f22', kind: 'frame', light: '#fff1dc' },
  tent: { wall: '#f0554a', floor: '#e9d3a6', floor2: '#dfc796', accent: '#ffb224', kind: 'booth', light: '#fff6e4' },
  library: { wall: '#e8d7f0', floor: '#7a5236', floor2: '#704b31', accent: '#6a4a8a', kind: 'book', light: '#fff4e0' },
  post: { wall: '#fff1e0', floor: '#c9b79c', floor2: '#bfad92', accent: '#d43d2f', kind: 'sign', light: '#ffffff' },
  hall: { wall: '#f4e8d0', floor: '#d9cdb6', floor2: '#cfc3ab', accent: '#2f4f7a', kind: 'pedestal', light: '#fffaf0' },
};

const lam = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });

function mesh(geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

function canvasTex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function wrapText(x: CanvasRenderingContext2D, text: string, px: number, py: number, maxW: number, lh: number, maxLines: number) {
  const words = text.split(' ');
  let line = '';
  let n = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (x.measureText(test).width > maxW && line) {
      if (n === maxLines - 1) {
        x.fillText(line + '…', px, py + n * lh);
        return;
      }
      x.fillText(line, px, py + n * lh);
      n++;
      line = w;
    } else line = test;
  }
  if (line) x.fillText(line, px, py + n * lh);
}

/** The picture shown on each exhibit's screen, frame or sign. */
function drawScreen(ex: Exhibit, theme: Theme, img?: HTMLImageElement, paper = false) {
  const W = 640, H = 480;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!;
  x.fillStyle = paper ? '#fffaf0' : '#15131a';
  x.fillRect(0, 0, W, H);
  const fg = paper ? '#1f1d19' : '#ffffff';
  const sub = paper ? '#6b655a' : '#b8b2c4';
  if (img && img.naturalWidth) {
    const ih = 300;
    const s = Math.max(W / img.naturalWidth, ih / img.naturalHeight);
    x.drawImage(img, (W - img.naturalWidth * s) / 2, (ih - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    const g = x.createLinearGradient(0, 200, 0, 300);
    g.addColorStop(0, 'rgba(21,19,26,0)');
    g.addColorStop(1, paper ? '#fffaf0' : '#15131a');
    x.fillStyle = g;
    x.fillRect(0, 200, W, 100);
    x.fillStyle = fg;
    x.font = '800 46px "Bricolage Grotesque", Manrope, sans-serif';
    wrapText(x, ex.title, 30, 350, W - 60, 48, 1);
    x.fillStyle = sub;
    x.font = '500 24px Manrope, sans-serif';
    wrapText(x, ex.sub, 30, 400, W - 60, 30, 2);
  } else {
    x.textAlign = 'center';
    if (ex.big) {
      x.fillStyle = theme.accent;
      x.font = `800 ${ex.big.length > 6 ? 96 : 140}px "Bricolage Grotesque", Manrope, sans-serif`;
      x.fillText(ex.big, W / 2, 200);
    }
    x.fillStyle = fg;
    x.font = '800 44px "Bricolage Grotesque", Manrope, sans-serif';
    wrapText(x, ex.title, W / 2, ex.big ? 300 : 170, W - 70, 50, ex.big ? 1 : 3);
    x.fillStyle = sub;
    x.font = '500 24px Manrope, sans-serif';
    wrapText(x, ex.sub, W / 2, ex.big ? 350 : 340, W - 80, 30, 3);
    x.textAlign = 'left';
  }
  if (ex.badge) {
    x.font = '700 20px Manrope, sans-serif';
    const w = x.measureText(ex.badge).width + 28;
    x.fillStyle = theme.accent;
    x.beginPath();
    x.roundRect(20, 20, w, 38, 19);
    x.fill();
    x.fillStyle = '#fff';
    x.fillText(ex.badge, 34, 46);
  }
  return c;
}

type Item = { ex: Exhibit; obj: THREE.Group; label: HTMLElement; height: number; screen?: THREE.Mesh; anim: (t: number, hot: boolean) => void };

export class Interior {
  scene = new THREE.Scene();
  items: Item[] = [];
  hovered = -1;
  focused = -1;
  private R: number;
  private center: THREE.Vector3;
  private ticks: ((t: number) => void)[] = [];
  private theme: Theme;
  private tmp = new THREE.Vector3();
  private box = { w: 0, back: 0, front: 0, h: 16, cz: 0 };
  private rig!: GuideRig;
  private guideTarget = new THREE.Vector3();
  private camPos = new THREE.Vector3();
  private bubble!: HTMLElement;
  private talkStart = -10;
  private lastT = 0;
  private ambience!: Ambience;
  private narrow = false;
  private count = 0;

  constructor(public place: PlaceId, public name: string, exhibits: Exhibit[], private labelLayer: HTMLElement) {
    this.theme = THEMES[place];
    const n = exhibits.length;
    this.R = Math.max(9, n * 2.3);
    this.center = new THREE.Vector3(0, 0, this.R * 0.35);
    this.count = n;
    this.buildRoom();
    exhibits.forEach((ex, i) => this.addExhibit(ex, i, n));
    this.ambience = new Ambience(this.scene, place, this.box, !!this.theme.dark, this.theme.accent);

    // the guide who shows visitors around
    this.rig = makeGuide(place);
    this.rig.root.userData.guide = true;
    this.guideHome();
    this.rig.root.position.copy(this.guideTarget);
    this.scene.add(this.rig.root);
    this.bubble = document.createElement('div');
    this.bubble.className = 'guide-bubble';
    this.bubble.style.display = 'none';
    labelLayer.appendChild(this.bubble);
  }

  /* ------------------------------ guide ------------------------------ */

  /** Stand near the entrance, facing the visitor. */
  guideHome() {
    this.guideTarget.set(this.narrow ? 0 : -2.5, 0, this.center.z - 1);
  }

  /** Walk over to stand beside exhibit `i`. */
  guideTo(i: number, narrow: boolean) {
    this.narrow = narrow;
    if (i < 0) return this.guideHome();
    const p = this.items[i].obj.position;
    const face = this.center.clone().sub(p).setY(0).normalize();
    const right = new THREE.Vector3(face.z, 0, -face.x);
    this.guideTarget.copy(p).addScaledVector(right, narrow ? -2.3 : -3.1).addScaledVector(face, narrow ? 1.4 : 0.5);
  }

  /** Show a speech bubble; `html` may contain buttons with data-guide actions. */
  say(html: string) {
    this.bubble.innerHTML = html;
    this.talkStart = this.lastT;
    this.bubble.classList.remove('pop');
    void this.bubble.offsetWidth;
    this.bubble.classList.add('pop');
  }

  /** A clicked exhibit celebrates. */
  activate(i: number) {
    const it = this.items[i];
    if (!it) return;
    it.obj.scale.setScalar(1.22);
    this.ambience.burst(it.obj.position.clone().setY(it.height + 2));
    blip([523, 659, 784, 1047], 0.07);
  }

  private tickGuide(t: number) {
    const dt = Math.min(0.05, Math.max(0, t - this.lastT));
    this.lastT = t;
    const g = this.rig.root;
    const dx = this.guideTarget.x - g.position.x;
    const dz = this.guideTarget.z - g.position.z;
    const dist = Math.hypot(dx, dz);
    const walking = dist > 0.15;
    let face: number;
    if (walking) {
      const step = Math.min(dist, dt * 8);
      g.position.x += (dx / dist) * step;
      g.position.z += (dz / dist) * step;
      face = Math.atan2(dx, dz);
    } else {
      face = Math.atan2(this.camPos.x - g.position.x, this.camPos.z - g.position.z);
    }
    let d = face - g.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    g.rotation.y += d * Math.min(1, dt * 8);
    const swing = walking ? Math.sin(t * 11) * 0.7 : 0;
    this.rig.legL.rotation.x = swing;
    this.rig.legR.rotation.x = -swing;
    this.rig.armL.rotation.x = -swing * 0.8;
    const talking = t - this.talkStart < 2.2;
    if (talking && !walking) {
      this.rig.armR.rotation.x = -2.6 + Math.sin(t * 10) * 0.25;
      this.rig.armR.rotation.z = 0.3 + Math.sin(t * 12) * 0.35;
    } else {
      this.rig.armR.rotation.x = swing * 0.8 + (walking ? 0 : Math.sin(t * 1.5) * 0.05);
      this.rig.armR.rotation.z = 0;
    }
    this.rig.head.rotation.z = talking ? Math.sin(t * 6) * 0.08 : 0;
    g.position.y = walking ? Math.abs(Math.sin(t * 11)) * 0.15 : Math.sin(t * 2) * 0.03;
  }

  /* ------------------------------ camera poses ------------------------------ */

  overview(narrow: boolean) {
    const k = narrow ? 1.45 : 1;
    // on desktop the panel covers the right side, so slide the room left
    const sx = narrow ? 0 : this.R * 0.28 + 1.5;
    return {
      pos: new THREE.Vector3(sx, (this.R * 0.7 + 7) * k, this.center.z + (this.R * 1.3 + 11) * k),
      target: new THREE.Vector3(sx, narrow ? 0 : 4.5, -this.R * 0.35),
    };
  }

  focus(i: number, narrow: boolean) {
    const it = this.items[i];
    const p = it.obj.position;
    const face = this.center.clone().sub(p).setY(0).normalize();
    const h = it.height;
    const d = narrow ? 13 : 10.5;
    const target = new THREE.Vector3(p.x, h, p.z);
    const pos = target.clone().add(face.clone().multiplyScalar(d)).add(new THREE.Vector3(0, 2.2, 0));
    if (narrow) {
      // screen bottom is covered by the panel: look a bit lower so the object sits high
      target.y -= 2.4;
      pos.y -= 1.2;
    } else {
      // panel on the right: slide the view so the object sits left of centre
      const right = new THREE.Vector3().subVectors(target, pos).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(1.9);
      pos.add(right);
      target.add(right);
    }
    return { pos, target };
  }

  pick(raycaster: THREE.Raycaster) {
    if (raycaster.intersectObject(this.rig.root, true).length) return -2;
    const hit = raycaster.intersectObjects(this.items.map((i) => i.obj), true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && o.userData.item === undefined) o = o.parent;
    return o ? (o.userData.item as number) : -1;
  }

  setLabels(on: boolean) {
    for (const it of this.items) it.label.style.display = on ? '' : 'none';
    this.bubble.style.display = on ? '' : 'none';
  }

  /* ------------------------------ frame ------------------------------ */

  tick(t: number) {
    for (const f of this.ticks) f(t);
    this.ambience.tick(t);
    this.tickGuide(t);
    this.items.forEach((it, i) => {
      const hot = i === this.hovered || i === this.focused;
      const s = hot ? 1.05 : 1;
      it.obj.scale.x += (s - it.obj.scale.x) * 0.2;
      it.obj.scale.y = it.obj.scale.z = it.obj.scale.x;
      it.anim(t, hot);
    });
  }

  private sizes = new Map<HTMLElement, [number, number]>();
  private size(el: HTMLElement): [number, number] {
    let z = this.sizes.get(el);
    if (!z) {
      z = [el.offsetWidth, el.offsetHeight];
      if (z[0] > 0) this.sizes.set(el, z);
    }
    return z;
  }

  updateLabels(camera: THREE.Camera) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camPos.copy(camera.position);
    const placer = new Placer();
    // the guide's speech bubble goes first and stays clear of the side panel
    this.tmp.copy(this.rig.root.position).setY(5.4).project(camera);
    const bv = this.tmp.z < 1 && Math.abs(this.tmp.x) < 1.2 && Math.abs(this.tmp.y) < 1.2 && this.bubble.innerHTML !== '';
    this.bubble.style.visibility = bv ? 'visible' : 'hidden';
    if (bv) {
      const [bw, bh] = this.bubble.innerHTML === this.bubbleHtml ? this.bubbleSize : this.measureBubble();
      const half = bw / 2 + 10;
      const bx = Math.min(safeRight() - half, Math.max(half, ((this.tmp.x + 1) / 2) * w));
      const by = Math.max(bh + 78, ((1 - this.tmp.y) / 2) * h);
      this.bubble.style.transform = `translate3d(${bx}px, ${by}px, 0) translate(-50%, -100%)`;
      placer.reserve({ x0: bx - bw / 2 - 6, y0: by - bh - 10, x1: bx + bw / 2 + 6, y1: by + 6 });
    }
    const order = this.items
      .map((it, i) => ({ it, i, d: it.obj.position.distanceToSquared(camera.position) }))
      .sort((a, b) => (a.i === this.focused ? -1e9 : a.i === this.hovered ? -1e8 : a.d) - (b.i === this.focused ? -1e9 : b.i === this.hovered ? -1e8 : b.d));
    for (const { it, i } of order) {
      this.tmp.copy(it.obj.position).setY(it.height + 2.9).project(camera);
      const x = ((this.tmp.x + 1) / 2) * w;
      const y = ((1 - this.tmp.y) / 2) * h;
      const onScreen = this.tmp.z < 1 && Math.abs(this.tmp.x) < 1.05 && Math.abs(this.tmp.y) < 1.05 && (this.focused < 0 || this.focused === i);
      const [lw, lh] = this.size(it.label);
      const ok = onScreen && placer.place(x, y, lw || 90, lh || 30);
      it.label.style.opacity = ok ? '1' : '0';
      it.label.style.pointerEvents = ok ? 'auto' : 'none';
      it.label.classList.toggle('hover', i === this.hovered);
      if (ok) it.label.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
    }
  }

  private bubbleHtml = '';
  private bubbleSize: [number, number] = [220, 90];
  private measureBubble(): [number, number] {
    this.bubbleHtml = this.bubble.innerHTML;
    this.bubbleSize = [this.bubble.offsetWidth, this.bubble.offsetHeight];
    return this.bubbleSize;
  }

  /* ------------------------------ room ------------------------------ */

  private buildRoom() {
    const th = this.theme;
    const R = this.R;
    const W = R + 7;
    const back = -R * 0.75 - 6;
    const front = this.center.z + R * 1.2 + 12;
    this.box = { w: W, back, front, h: 16, cz: this.center.z };
    this.scene.background = new THREE.Color(th.dark ? '#0c0a14' : '#2b2925');

    // floor: large polished tiles with grout lines
    const len = front - back;
    const fc = document.createElement('canvas');
    fc.width = fc.height = 256;
    const fx = fc.getContext('2d')!;
    fx.fillStyle = th.floor;
    fx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        fx.fillStyle = (i + j) % 2 ? th.floor2 : th.floor;
        fx.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
        const g = fx.createLinearGradient(i * 128, j * 128, i * 128 + 128, j * 128 + 128);
        g.addColorStop(0, 'rgba(255,255,255,0.12)');
        g.addColorStop(1, 'rgba(0,0,0,0.12)');
        fx.fillStyle = g;
        fx.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
      }
    }
    fx.strokeStyle = 'rgba(0,0,0,0.3)';
    fx.lineWidth = 3;
    fx.strokeRect(0, 0, 256, 256);
    fx.beginPath();
    fx.moveTo(128, 0); fx.lineTo(128, 256); fx.moveTo(0, 128); fx.lineTo(256, 128);
    fx.stroke();
    const ft = canvasTex(fc);
    ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
    ft.repeat.set(W / 5, len / 5);
    const floor = mesh(new THREE.PlaneGeometry(W * 2, len), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.38, metalness: 0.08 }), 0, 0, (front + back) / 2);
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    // walls with a darker band and a trim
    const wc = document.createElement('canvas');
    wc.width = 64;
    wc.height = 256;
    const wx = wc.getContext('2d')!;
    wx.fillStyle = th.wall;
    wx.fillRect(0, 0, 64, 256);
    wx.fillStyle = 'rgba(0,0,0,0.16)';
    wx.fillRect(0, 180, 64, 76);
    wx.fillStyle = th.accent;
    wx.fillRect(0, 174, 64, 6);
    const wt = canvasTex(wc);
    wt.wrapS = THREE.RepeatWrapping;
    const wallH = 16;
    const wallMat = (len: number) => {
      const t = wt.clone();
      t.needsUpdate = true;
      t.repeat.set(len / 4, 1);
      return lam('#fff', { map: t });
    };
    const bw = mesh(new THREE.PlaneGeometry(W * 2, wallH), wallMat(W * 2), 0, wallH / 2, back);
    this.scene.add(bw);
    for (const s of [-1, 1]) {
      const sw = mesh(new THREE.PlaneGeometry(front - back, wallH), wallMat(front - back), s * W, wallH / 2, (front + back) / 2);
      sw.rotation.y = -s * Math.PI / 2;
      this.scene.add(sw);
    }

    // sign on the back wall: dark board, gold edge, name and a small subtitle
    const bc = document.createElement('canvas');
    bc.width = 1200;
    bc.height = 300;
    const bx = bc.getContext('2d')!;
    const bg = bx.createLinearGradient(0, 0, 0, 300);
    bg.addColorStop(0, '#26201a');
    bg.addColorStop(1, '#13100c');
    bx.fillStyle = bg;
    bx.beginPath();
    bx.roundRect(0, 0, 1200, 300, 40);
    bx.fill();
    bx.strokeStyle = '#d9b25a';
    bx.lineWidth = 8;
    bx.beginPath();
    bx.roundRect(14, 14, 1172, 272, 30);
    bx.stroke();
    bx.fillStyle = th.accent;
    bx.fillRect(420, 218, 360, 6);
    bx.textAlign = 'center';
    bx.textBaseline = 'middle';
    bx.fillStyle = '#ffffff';
    bx.font = '800 110px "Bricolage Grotesque", Manrope, sans-serif';
    bx.fillText(this.name.toUpperCase(), 600, 120);
    bx.fillStyle = '#d9b25a';
    bx.font = '700 40px Manrope, sans-serif';
    bx.fillText(`${this.count} ${this.count === 1 ? 'THING' : 'THINGS'} TO EXPLORE`, 600, 252);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshBasicMaterial({ map: canvasTex(bc), toneMapped: false }));
    banner.position.set(0, wallH - 3.6, back + 0.14);
    this.scene.add(banner);
    this.scene.add(mesh(new THREE.BoxGeometry(16.4, 4.4, 0.18), lam('#0d0b08'), 0, wallH - 3.6, back + 0.04));

    // rug with an accent border
    const rugZ = this.center.z - R * 0.45;
    const rug = mesh(new THREE.CircleGeometry(R * 0.62, 64), lam(th.accent, { transparent: true, opacity: 0.2 }), 0, 0.02, rugZ);
    rug.rotation.x = -Math.PI / 2;
    const rugRing = mesh(new THREE.RingGeometry(R * 0.52, R * 0.58, 64), lam(th.accent, { transparent: true, opacity: 0.5 }), 0, 0.03, rugZ);
    rugRing.rotation.x = -Math.PI / 2;
    this.scene.add(rug, rugRing);

    // plants in the back corners
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.9, 0.7, 1.6, 12), lam('#c86b3c'), 0, 0.8, 0));
      for (let k = 0; k < 5; k++) {
        const leaf = mesh(new THREE.SphereGeometry(0.9, 8, 6), lam(k % 2 ? '#3f9d4f' : '#5cb85c'), Math.cos(k * 1.3) * 0.6, 2.4 + (k % 3) * 0.5, Math.sin(k * 1.3) * 0.6);
        leaf.scale.y = 1.4;
        g.add(leaf);
      }
      g.position.set(s * (W - 2), 0, back + 2);
      this.scene.add(g);
    }

    // hanging lamps
    const lampMat = lam(th.light, { emissive: th.light, emissiveIntensity: 0.9 });
    for (const lx of [-R * 0.5, 0, R * 0.5]) {
      this.scene.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 4), lam('#333'), lx, wallH - 2, this.center.z - R * 0.4));
      const shade = mesh(new THREE.ConeGeometry(1, 1, 16, 1, true), lam(th.accent, { side: THREE.DoubleSide }), lx, wallH - 4.3, this.center.z - R * 0.4);
      this.scene.add(shade, mesh(new THREE.SphereGeometry(0.35, 10, 8), lampMat, lx, wallH - 4.8, this.center.z - R * 0.4));
    }

    // neon strips for the night-time rooms
    if (th.dark) {
      const neon = lam(th.accent, { emissive: th.accent, emissiveIntensity: 1.4 });
      this.scene.add(mesh(new THREE.BoxGeometry(W * 2, 0.15, 0.15), neon, 0, 4.4, back + 0.1));
      for (const s of [-1, 1]) {
        const strip = mesh(new THREE.BoxGeometry(0.15, 0.15, front - back), neon, s * (W - 0.1), 4.4, (front + back) / 2);
        this.scene.add(strip);
      }
    }
    this.polish(back, front, W, wallH);
    if (this.place === 'library') this.addShelves(back, W);

    // light
    this.scene.add(new THREE.HemisphereLight(th.light, th.floor, th.dark ? 0.9 : 1.3));
    const sun = new THREE.DirectionalLight('#fff4e0', th.dark ? 0.7 : 1.4);
    sun.position.set(8, 22, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const s = sun.shadow.camera;
    s.left = -W; s.right = W; s.top = W; s.bottom = -W;
    sun.shadow.bias = -0.0008;
    this.scene.add(sun);
    if (th.dark) {
      const p = new THREE.PointLight(th.accent, 60, 40, 1.6);
      p.position.set(0, 8, 0);
      this.scene.add(p);
    }
  }

  /** Wall trim, windows with light shafts, ceiling beams and depth fog. */
  private polish(back: number, front: number, W: number, wallH: number) {
    const th = this.theme;
    const len = front - back;
    const midZ = (front + back) / 2;
    const bg = this.scene.background as THREE.Color;
    this.scene.fog = new THREE.Fog(bg.clone(), 75, 190);
    const trim = lam(new THREE.Color(th.wall).lerp(new THREE.Color('#ffffff'), th.dark ? 0.12 : 0.6));
    const base = lam(new THREE.Color(th.wall).lerp(new THREE.Color('#000000'), 0.5));
    const rail = lam(th.accent);
    const add = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => this.scene.add(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z));
    // skirting, dado rail (matches the wall band) and crown moulding
    add(W * 2, 0.9, 0.35, base, 0, 0.45, back + 0.18);
    add(W * 2, 0.22, 0.3, rail, 0, 4.9, back + 0.15);
    add(W * 2, 0.6, 0.45, trim, 0, wallH - 0.3, back + 0.22);
    for (const s of [-1, 1]) {
      add(0.35, 0.9, len, base, s * (W - 0.18), 0.45, midZ);
      add(0.3, 0.22, len, rail, s * (W - 0.15), 4.9, midZ);
      add(0.45, 0.6, len, trim, s * (W - 0.22), wallH - 0.3, midZ);
    }

    // windows on both side walls
    const gc = document.createElement('canvas');
    gc.width = 128;
    gc.height = 192;
    const gx = gc.getContext('2d')!;
    const sky = gx.createLinearGradient(0, 0, 0, 192);
    if (th.dark) {
      sky.addColorStop(0, '#05081f');
      sky.addColorStop(1, '#2b2a6e');
    } else {
      sky.addColorStop(0, '#79c2f5');
      sky.addColorStop(1, '#f4fbff');
    }
    gx.fillStyle = sky;
    gx.fillRect(0, 0, 128, 192);
    if (th.dark) {
      gx.fillStyle = '#ffffff';
      for (let i = 0; i < 26; i++) gx.fillRect((i * 53) % 126, (i * 97) % 150, i % 4 ? 2 : 3, i % 4 ? 2 : 3);
      gx.fillStyle = '#f3f0d8';
      gx.beginPath();
      gx.arc(92, 38, 13, 0, Math.PI * 2);
      gx.fill();
    } else {
      gx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [cx, cy, r] of [[34, 48, 20], [58, 42, 16], [96, 92, 22], [74, 98, 15]]) {
        gx.beginPath();
        gx.ellipse(cx, cy, r * 1.5, r * 0.7, 0, 0, Math.PI * 2);
        gx.fill();
      }
    }
    const glassTex = canvasTex(gc);
    const frame = lam(th.dark ? '#2a2540' : '#f4eee2');
    const shaft = document.createElement('canvas');
    shaft.width = 64;
    shaft.height = 128;
    const sx = shaft.getContext('2d')!;
    const sg = sx.createLinearGradient(0, 0, 0, 128);
    sg.addColorStop(0, 'rgba(255,244,214,0.9)');
    sg.addColorStop(1, 'rgba(255,244,214,0)');
    sx.fillStyle = sg;
    sx.fillRect(0, 0, 64, 128);
    const shaftTex = canvasTex(shaft);
    for (const s of [-1, 1]) {
      for (const f of [-0.3, 0, 0.3]) {
        const z = midZ + f * len;
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.6), new THREE.MeshBasicMaterial({ map: glassTex, toneMapped: false })));
        for (const [w, h, x, y] of [[4.8, 0.35, 0, 3.4], [4.8, 0.35, 0, -3.4], [0.35, 7.1, -2.4, 0], [0.35, 7.1, 2.4, 0], [0.18, 6.6, 0, 0], [4.4, 0.18, 0, 0.3]] as number[][]) {
          g.add(mesh(new THREE.BoxGeometry(w, h, 0.4), frame, x, y, 0.1));
        }
        g.add(mesh(new THREE.BoxGeometry(5.4, 0.3, 0.9), frame, 0, -3.7, 0.3));
        g.position.set(s * (W - 0.05), 10, z);
        g.rotation.y = -s * Math.PI / 2;
        this.scene.add(g);
        if (!th.dark) {
          // soft light shaft from each window, leaning into the room
          const beam = new THREE.Mesh(
            new THREE.PlaneGeometry(4.2, 15),
            new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
          );
          beam.position.set(s * (W - 5), 6.4, z);
          beam.rotation.z = s * 0.52;
          this.scene.add(beam);
        }
      }
    }

    // ceiling beams over the back of the room
    const wood = lam(th.dark ? '#1c1830' : '#5b4331');
    for (const z of [back + 4, back + len * 0.3]) add(W * 2, 0.8, 1, wood, 0, wallH - 0.6, z);
    for (const x of [-W * 0.5, W * 0.5]) add(0.8, 0.7, len * 0.3, wood, x, wallH - 1.35, back + len * 0.15);
  }

  /** A low stage with a glowing ring, a spotlight beam and a brass name plate. */
  private addPodium(obj: THREE.Group, ex: Exhibit) {
    const th = this.theme;
    const p = obj.position;
    obj.position.y = 0.2;
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = obj.rotation.y;
    const stone = new THREE.MeshStandardMaterial({ color: th.dark ? '#25213a' : '#e9e2d3', roughness: 0.5, metalness: 0.1 });
    g.add(mesh(new THREE.CylinderGeometry(3.9, 4.1, 0.2, 40), stone, 0, 0.1, 0));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.09, 8, 64), new THREE.MeshBasicMaterial({ color: th.accent, toneMapped: false }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.21;
    g.add(ring);
    // spotlight beam from above
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(4, 15, 28, 1, true).translate(0, -7.5, 0),
      new THREE.MeshBasicMaterial({ color: th.dark ? th.accent : '#fff4d6', transparent: true, opacity: th.dark ? 0.1 : 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    );
    beam.position.y = 15.6;
    g.add(beam);
    // brass plate in front, tilted towards the visitor
    const pc = document.createElement('canvas');
    pc.width = 512;
    pc.height = 160;
    const px = pc.getContext('2d')!;
    const bg = px.createLinearGradient(0, 0, 512, 160);
    bg.addColorStop(0, '#e6c872');
    bg.addColorStop(0.5, '#f6e3a4');
    bg.addColorStop(1, '#c9a24e');
    px.fillStyle = bg;
    px.fillRect(0, 0, 512, 160);
    px.strokeStyle = 'rgba(80,55,10,0.55)';
    px.lineWidth = 5;
    px.strokeRect(8, 8, 496, 144);
    px.fillStyle = '#3a2808';
    px.textAlign = 'center';
    px.textBaseline = 'middle';
    let size = 52;
    px.font = `800 ${size}px "Bricolage Grotesque", Manrope, sans-serif`;
    while (px.measureText(ex.title).width > 450 && size > 24) {
      size -= 3;
      px.font = `800 ${size}px "Bricolage Grotesque", Manrope, sans-serif`;
    }
    px.fillText(ex.title, 256, ex.sub ? 62 : 80);
    if (ex.sub) {
      px.font = '600 25px Manrope, sans-serif';
      let sub = ex.sub;
      while (px.measureText(sub).width > 450 && sub.length > 8) sub = sub.slice(0, -2);
      px.fillText(sub === ex.sub ? sub : sub + '…', 256, 114);
    }
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.125), new THREE.MeshBasicMaterial({ map: canvasTex(pc), toneMapped: false }));
    plate.position.set(0, 0.62, 5.1);
    plate.rotation.x = -1.0;
    g.add(plate);
    g.add(mesh(new THREE.BoxGeometry(3.8, 0.34, 0.5), lam('#4a3515'), 0, 0.17, 5.3));
    this.scene.add(g);
  }

  private addShelves(back: number, W: number) {
    const cols = ['#c0392b', '#2f6fd1', '#2fbf71', '#ffb224', '#8a6cff', '#ff8fb1', '#1f6f6a'];
    for (let sx = -W + 4; sx < W - 3; sx += 5) {
      const shelf = new THREE.Group();
      shelf.add(mesh(new THREE.BoxGeometry(4.6, 9, 1.2), lam('#5a3a24'), 0, 4.5, 0));
      for (let row = 0; row < 4; row++) {
        let x = -2;
        let k = row * 3 + Math.round(sx);
        while (x < 1.9) {
          const w = 0.25 + ((k * 37) % 5) * 0.06;
          const h = 1.2 + ((k * 13) % 4) * 0.15;
          shelf.add(mesh(new THREE.BoxGeometry(w, h, 0.9), lam(cols[Math.abs(k) % cols.length]), x + w / 2, 1 + row * 2.1 + h / 2, 0.2));
          x += w + 0.04;
          k++;
        }
      }
      shelf.position.set(sx, 0, back + 0.8);
      this.scene.add(shelf);
    }
  }

  /* ------------------------------ exhibits ------------------------------ */

  private screenMesh(ex: Exhibit, w: number, h: number, paper = false, transparent = false) {
    const tex = canvasTex(drawScreen(ex, this.theme, undefined, paper));
    const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent, opacity: transparent ? 0.92 : 1, side: transparent ? THREE.DoubleSide : THREE.FrontSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    if (ex.image) {
      const img = new Image();
      img.onload = () => {
        tex.image = drawScreen(ex, this.theme, img, paper);
        tex.needsUpdate = true;
      };
      img.src = ex.image;
    }
    return m;
  }

  private addExhibit(ex: Exhibit, i: number, n: number) {
    const kind = ex.kind ?? this.theme.kind;
    const spread = n === 1 ? 0 : Math.min(2.4, 0.62 * (n - 1));
    const a = n === 1 ? 0 : -spread / 2 + (i * spread) / (n - 1);
    const obj = new THREE.Group();
    obj.position.set(Math.sin(a) * this.R, 0, this.center.z - Math.cos(a) * this.R);
    obj.lookAt(this.center.x, 0, this.center.z);
    obj.userData.item = i;
    const { height, anim, screen } = this.build(kind, ex, obj, i);
    obj.traverse((o) => (o.userData.item ??= i));
    this.scene.add(obj);
    this.addPodium(obj, ex);

    const label = document.createElement('button');
    label.className = 'ex-label';
    label.textContent = ex.title;
    label.dataset.item = String(i);
    this.labelLayer.appendChild(label);
    this.items.push({ ex, obj, label, height, screen, anim });
  }

  private build(kind: Kind, ex: Exhibit, g: THREE.Group, i: number): { height: number; anim: (t: number, hot: boolean) => void; screen?: THREE.Mesh } {
    const ac = this.theme.accent;
    switch (kind) {
      case 'cabinet': {
        const body = lam('#3b1d63');
        g.add(mesh(new THREE.BoxGeometry(3.2, 5.6, 2.4), body, 0, 2.8, 0));
        g.add(mesh(new THREE.BoxGeometry(3.3, 0.2, 2.5), lam(ac, { emissive: ac, emissiveIntensity: 0.8 }), 0, 0.1, 0));
        const marquee = mesh(new THREE.BoxGeometry(3.3, 0.9, 2.6), lam(ac, { emissive: ac, emissiveIntensity: 1 }), 0, 6, 0.1);
        g.add(marquee);
        const scr = this.screenMesh(ex, 2.6, 1.95);
        scr.position.set(0, 4.15, 1.22);
        scr.rotation.x = -0.18;
        g.add(scr);
        const panel = mesh(new THREE.BoxGeometry(3.2, 0.35, 1.2), lam('#2a1245'), 0, 2.7, 1.55);
        panel.rotation.x = 0.35;
        g.add(panel);
        const stick = new THREE.Group();
        stick.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7), lam('#ddd'), 0, 0.35, 0), mesh(new THREE.SphereGeometry(0.22, 10, 8), lam('#ff3b3b'), 0, 0.75, 0));
        stick.position.set(-0.8, 2.85, 1.65);
        g.add(stick);
        for (let b = 0; b < 3; b++) g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.15, 12), lam(['#ffd24d', '#4dc3ff', '#7cf57c'][b], { emissive: ['#ffd24d', '#4dc3ff', '#7cf57c'][b], emissiveIntensity: 0.5 }), 0.2 + b * 0.5, 2.95, 1.62));
        const mm = marquee.material as THREE.MeshLambertMaterial;
        return {
          height: 3.6,
          screen: scr,
          anim: (t, hot) => {
            stick.rotation.z = hot ? Math.sin(t * 14) * 0.4 : Math.sin(t * 2 + i) * 0.08;
            stick.rotation.x = hot ? Math.cos(t * 11) * 0.3 : 0;
            mm.emissiveIntensity = 0.8 + Math.sin(t * 6 + i) * 0.3;
          },
        };
      }
      case 'bench': {
        g.add(mesh(new THREE.BoxGeometry(4.4, 0.3, 2.4), lam('#f5f5f5'), 0, 2.5, 0));
        for (const [x, z] of [[-2, -1], [2, -1], [-2, 1], [2, 1]]) g.add(mesh(new THREE.BoxGeometry(0.2, 2.5, 0.2), lam('#9aa'), x, 1.25, z));
        const scr = this.screenMesh(ex, 2.8, 2.1);
        scr.position.set(-0.4, 4.4, -0.3);
        g.add(scr, mesh(new THREE.BoxGeometry(3, 2.3, 0.2), lam('#333'), -0.4, 4.4, -0.42), mesh(new THREE.BoxGeometry(0.2, 1.2, 0.2), lam('#555'), -0.4, 3, -0.45));
        const glass = lam('#9fe8ff', { transparent: true, opacity: 0.55 });
        const liquid = lam(ac, { emissive: '#7cf5c8', emissiveIntensity: 0.8 });
        g.add(mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.1, 12), glass, 1.6, 3.2, 0.5), mesh(new THREE.CylinderGeometry(0.33, 0.46, 0.6, 12), liquid, 1.6, 2.98, 0.5));
        const bubbles: THREE.Mesh[] = [];
        for (let b = 0; b < 4; b++) {
          const bb = mesh(new THREE.SphereGeometry(0.09, 6, 5), lam('#e6fff6', { emissive: '#bfffe9', emissiveIntensity: 0.6 }), 1.6, 3, 0.5);
          bubbles.push(bb);
          g.add(bb);
        }
        return {
          height: 4.2,
          screen: scr,
          anim: (t, hot) => {
            bubbles.forEach((b, k) => {
              const p = (t * (hot ? 1.2 : 0.5) + k / 4) % 1;
              b.position.set(1.6 + Math.sin(p * 9 + k) * 0.12, 3 + p * 1.6, 0.5);
              b.scale.setScalar(1 - p * 0.6);
            });
          },
        };
      }
      case 'rack': {
        g.add(mesh(new THREE.BoxGeometry(2.8, 7, 2), lam('#22283a'), 0, 3.5, 0));
        const leds = [0, 1, 2].map((k) => lam(['#7cf57c', '#7cc7ff', '#ffb224'][k], { emissive: ['#7cf57c', '#7cc7ff', '#ffb224'][k], emissiveIntensity: 1 }));
        for (let r = 0; r < 5; r++) {
          g.add(mesh(new THREE.BoxGeometry(2.5, 0.5, 0.1), lam('#11151f'), 0, 0.8 + r * 0.7, 1.02));
          for (let c = 0; c < 6; c++) g.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), leds[(r + c * 2) % 3], -1 + c * 0.25, 0.8 + r * 0.7, 1.08));
        }
        const scr = this.screenMesh(ex, 2.5, 1.9);
        scr.position.set(0, 5.4, 1.02);
        g.add(scr);
        return {
          height: 5.2,
          screen: scr,
          anim: (t, hot) => leds.forEach((m, k) => (m.emissiveIntensity = Math.sin(t * (hot ? 18 : 6) + k * 2.1) > 0 ? 1.6 : 0.15)),
        };
      }
      case 'stall': {
        g.add(mesh(new THREE.BoxGeometry(4.2, 1.8, 2), lam('#8a5a35'), 0, 0.9, 0.4));
        for (const x of [-2, 2]) g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.4), lam('#eee'), x, 2.7, -0.6));
        const st = document.createElement('canvas');
        st.width = 64;
        st.height = 8;
        const sx = st.getContext('2d')!;
        for (let k = 0; k < 8; k++) {
          sx.fillStyle = k % 2 ? ac : '#fff';
          sx.fillRect(k * 8, 0, 8, 8);
        }
        const aw = mesh(new THREE.BoxGeometry(4.8, 0.2, 2.8), lam('#fff', { map: canvasTex(st) }), 0, 5.5, 0);
        aw.rotation.x = 0.22;
        g.add(aw);
        const scr = this.screenMesh(ex, 3.4, 2.55);
        scr.position.set(0, 3.5, -0.55);
        g.add(scr);
        const fruit: THREE.Mesh[] = [];
        for (let k = 0; k < 5; k++) {
          const f = mesh(new THREE.SphereGeometry(0.3, 8, 6), lam(['#ff4d4d', '#ffcc33', '#7ad14a', '#ff8a3d', '#c04dff'][k]), -1.6 + k * 0.8, 2.1, 0.9);
          fruit.push(f);
          g.add(f);
        }
        return { height: 3.5, screen: scr, anim: (t, hot) => fruit.forEach((f, k) => (f.position.y = 2.1 + (hot ? Math.abs(Math.sin(t * 8 + k)) * 0.4 : 0))) };
      }
      case 'machine': {
        g.add(mesh(new THREE.BoxGeometry(4.4, 2.2, 2.2), lam('#6b5a4c'), 0, 1.1, 0));
        g.add(mesh(new THREE.BoxGeometry(3, 2.9, 1.8), lam('#e0d3c3'), 0, 3.65, -0.1));
        const scr = this.screenMesh(ex, 2.5, 1.9);
        scr.position.set(0, 3.7, 0.81);
        g.add(scr);
        const gear = new THREE.Group();
        gear.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 20), lam(ac)));
        for (let k = 0; k < 8; k++) {
          const tth = mesh(new THREE.BoxGeometry(0.35, 0.3, 0.4), lam(ac));
          const a = (k / 8) * Math.PI * 2;
          tth.position.set(Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05);
          tth.rotation.y = -a;
          gear.add(tth);
        }
        gear.rotation.z = Math.PI / 2;
        gear.position.set(1.7, 4.2, -0.1);
        g.add(gear);
        const piston = mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.2, 10), lam('#aaa'), -1.8, 5.4, -0.1);
        g.add(piston);
        return {
          height: 3.7,
          screen: scr,
          anim: (t, hot) => {
            gear.rotation.x = t * (hot ? 4 : 1);
            piston.position.y = 5.4 + Math.abs(Math.sin(t * (hot ? 8 : 3))) * 0.6;
          },
        };
      }
      case 'holo': {
        g.add(mesh(new THREE.CylinderGeometry(1.3, 1.6, 1.6, 24), lam('#3a3166'), 0, 0.8, 0));
        const ring = mesh(new THREE.TorusGeometry(1.25, 0.08, 8, 40), lam(ac, { emissive: ac, emissiveIntensity: 1.5 }), 0, 1.65, 0);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.1, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: ac, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
        beam.position.y = 3.1;
        g.add(beam);
        const scr = this.screenMesh(ex, 3.2, 2.4, false, true);
        scr.position.set(0, 4.2, 0);
        g.add(scr);
        return {
          height: 4.2,
          screen: scr,
          anim: (t, hot) => {
            scr.position.y = 4.2 + Math.sin(t * 1.5 + i) * 0.2;
            scr.rotation.y = hot ? 0 : Math.sin(t * 0.6 + i) * 0.25;
            ring.rotation.z = t;
          },
        };
      }
      case 'desk': {
        g.add(mesh(new THREE.BoxGeometry(4.6, 0.25, 2.2), lam('#c99a6b'), 0, 2.3, 0));
        for (const [x, z] of [[-2.1, -0.9], [2.1, -0.9], [-2.1, 0.9], [2.1, 0.9]]) g.add(mesh(new THREE.BoxGeometry(0.18, 2.3, 0.18), lam('#8a6a48'), x, 1.15, z));
        const scr = this.screenMesh(ex, 2.8, 2.1);
        scr.position.set(0, 3.9, -0.4);
        g.add(scr, mesh(new THREE.BoxGeometry(3, 2.3, 0.15), lam('#2b2925'), 0, 3.9, -0.5), mesh(new THREE.BoxGeometry(0.2, 0.8, 0.2), lam('#2b2925'), 0, 2.7, -0.5));
        g.add(mesh(new THREE.BoxGeometry(1.8, 0.08, 0.6), lam('#eee'), 0, 2.47, 0.5));
        const mug = mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.45, 12), lam(ac), 1.6, 2.65, 0.4);
        g.add(mug);
        const chair = new THREE.Group();
        chair.add(mesh(new THREE.BoxGeometry(1.6, 0.25, 1.5), lam('#2f2f3a'), 0, 1.5, 0), mesh(new THREE.BoxGeometry(1.6, 1.8, 0.2), lam('#2f2f3a'), 0, 2.4, 0.7), mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4), lam('#888'), 0, 0.7, 0));
        chair.position.set(0, 0, 1.9);
        g.add(chair);
        const steam: THREE.Mesh[] = [];
        for (let k = 0; k < 3; k++) {
          const s = mesh(new THREE.SphereGeometry(0.12, 6, 5), lam('#fff', { transparent: true, opacity: 0.6 }), 1.6, 3, 0.4);
          steam.push(s);
          g.add(s);
        }
        return {
          height: 3.9,
          screen: scr,
          anim: (t, hot) => {
            chair.rotation.y = hot ? Math.sin(t * 3) * 0.5 : Math.sin(t * 0.5 + i) * 0.1;
            steam.forEach((s, k) => {
              const p = (t * 0.4 + k / 3) % 1;
              s.position.set(1.6 + Math.sin(p * 6) * 0.1, 2.9 + p * 1.2, 0.4);
              (s.material as THREE.MeshLambertMaterial).opacity = 0.6 * (1 - p);
            });
          },
        };
      }
      case 'frame': {
        for (const x of [-1.4, 1.4]) {
          const leg = mesh(new THREE.BoxGeometry(0.2, 5.6, 0.2), lam('#6b4a2f'), x, 2.6, -0.3);
          leg.rotation.x = -0.08;
          g.add(leg);
        }
        g.add(mesh(new THREE.BoxGeometry(4.2, 3.3, 0.25), lam('#c9a14a', { emissive: '#4a3510', emissiveIntensity: 0.2 }), 0, 4.2, 0));
        const scr = this.screenMesh(ex, 3.7, 2.8, true);
        scr.position.set(0, 4.2, 0.14);
        g.add(scr);
        const ribbon = mesh(new THREE.CircleGeometry(0.45, 20), lam(ac, { emissive: ac, emissiveIntensity: 0.4 }), 1.6, 2.9, 0.16);
        g.add(ribbon);
        return { height: 4.2, screen: scr, anim: (t, hot) => (ribbon.rotation.z = hot ? t * 3 : 0) };
      }
      case 'booth': {
        g.add(mesh(new THREE.BoxGeometry(4.6, 0.5, 3), lam('#3b302a'), 0, 0.25, 0));
        g.add(mesh(new THREE.BoxGeometry(4.2, 3.4, 0.2), lam('#2b2925'), 0, 2.9, -1.3));
        const scr = this.screenMesh(ex, 3.8, 2.85);
        scr.position.set(0, 2.95, -1.18);
        g.add(scr);
        const trophy = new THREE.Group();
        const gold = lam('#ffcc33', { emissive: '#7a5500', emissiveIntensity: 0.4 });
        trophy.add(mesh(new THREE.BoxGeometry(0.6, 0.3, 0.6), lam('#333'), 0, 0.15, 0), mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.6), gold, 0, 0.6, 0), mesh(new THREE.CylinderGeometry(0.45, 0.18, 0.7, 14), gold, 0, 1.2, 0));
        trophy.position.set(1.7, 0.5, 0.6);
        g.add(trophy);
        return { height: 3, screen: scr, anim: (t, hot) => (trophy.rotation.y = t * (hot ? 4 : 0.8)) };
      }
      case 'book': {
        const stand = mesh(new THREE.BoxGeometry(1.2, 3, 1.2), lam('#5a3a24'), 0, 1.5, 0);
        g.add(stand);
        const scr = this.screenMesh(ex, 3.6, 2.7, true);
        scr.position.set(0, 3.9, 0.3);
        scr.rotation.x = -0.55;
        g.add(scr);
        g.add(mesh(new THREE.BoxGeometry(3.9, 0.15, 2.4), lam('#6a4a8a'), 0, 3.25, 0.05));
        const page = mesh(new THREE.PlaneGeometry(1.7, 2.5), lam('#fffaf0', { side: THREE.DoubleSide }), 0, 3.45, 0.2);
        page.geometry.translate(0.85, 0, 0);
        page.rotation.x = -Math.PI / 2 + 0.25;
        g.add(page);
        return { height: 3.6, screen: scr, anim: (t, hot) => (page.rotation.z = hot ? -Math.abs(Math.sin(t * 2)) * 3 : 0) };
      }
      case 'sign': {
        g.add(mesh(new THREE.CylinderGeometry(0.15, 0.2, 5), lam('#6b4a2f'), 0, 2.5, -0.2));
        g.add(mesh(new THREE.BoxGeometry(3.6, 2.8, 0.25), lam(ac), 0, 3.8, 0));
        const scr = this.screenMesh(ex, 3.3, 2.5, true);
        scr.position.set(0, 3.8, 0.14);
        g.add(scr);
        const env = mesh(new THREE.BoxGeometry(1, 0.65, 0.08), lam('#fffaf0'), 1.4, 1.2, 0.6);
        g.add(env);
        return {
          height: 3.8,
          screen: scr,
          anim: (t, hot) => {
            env.position.y = 1.2 + (hot ? Math.abs(Math.sin(t * 5)) * 1.2 : Math.sin(t + i) * 0.1);
            env.rotation.z = hot ? Math.sin(t * 5) * 0.4 : 0;
          },
        };
      }
      case 'pedestal':
      default: {
        g.add(mesh(new THREE.CylinderGeometry(1.2, 1.4, 2.4, 20), lam('#efe6d2'), 0, 1.2, 0));
        g.add(mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 20), lam(ac), 0, 2.5, 0));
        const scr = this.screenMesh(ex, 3.2, 2.4, true);
        scr.position.set(0, 4.4, 0);
        g.add(scr);
        return {
          height: 4.4,
          screen: scr,
          anim: (t, hot) => {
            scr.position.y = 4.4 + Math.sin(t * 1.4 + i) * 0.15;
            scr.rotation.y = hot ? 0 : Math.sin(t * 0.7 + i) * 0.2;
          },
        };
      }
    }
  }
}

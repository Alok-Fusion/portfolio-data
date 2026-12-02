import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Where the extra scenery sits, so trees can keep clear of it. */
export const SPOTS = {
  trainRadius: 124,
  farm: { x: -150, z: -100, r: 34 },
  windmill: { x: -106, z: -132 },
  playground: { x: -104, z: 34, r: 16 },
  pond: { x: 112, z: -108 },
};

type Tick = (t: number, dt: number) => void;
type Api = {
  tick: (f: Tick) => void;
  actor: (o: THREE.Object3D, kind: string, bubbleY?: number) => void;
  snowy: <M extends THREE.MeshLambertMaterial>(m: M) => M;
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

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Puts many copies of one shape in one draw call. */
function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, items: { p: THREE.Vector3; r?: number; s?: THREE.Vector3 }[]) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  const o = new THREE.Object3D();
  items.forEach((it, i) => {
    o.position.copy(it.p);
    o.rotation.set(0, it.r ?? 0, 0);
    o.scale.copy(it.s ?? new THREE.Vector3(1, 1, 1));
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  });
  im.castShadow = true;
  im.receiveShadow = true;
  return im;
}

export class TownDetails {
  /** Traffic light lamps; Town lights them by phase. */
  constructor(private scene: THREE.Scene, private api: Api) {
    this.crosswalks();
    this.trafficLights();
    this.streetFurniture();
    this.hedges();
    this.busStop();
    this.train();
    this.farm();
    this.playground();
    this.pondLife();
    this.balloon();
    this.meadows();
  }

  /* ------------------------------ streets ------------------------------ */

  private crosswalks() {
    const items: { p: THREE.Vector3; r?: number }[] = [];
    for (const ix of [-34, 34]) {
      for (const iz of [-34, 34]) {
        for (const side of [-1, 1]) {
          for (let k = -2; k <= 2; k++) {
            // across the road running along x, beside the junction
            items.push({ p: new THREE.Vector3(ix + side * 6.5 + k * 0.01, 0.47, iz + k * 1.1), r: Math.PI / 2 });
            // across the road running along z
            items.push({ p: new THREE.Vector3(ix + k * 1.1, 0.47, iz + side * 6.5) });
          }
        }
      }
    }
    // the stripe is long across the road and thin along it
    const stripes = items.map((it) => ({ p: it.p, r: it.r }));
    this.scene.add(instanced(new THREE.BoxGeometry(0.6, 0.04, 5), lam('#f4f1e6'), stripes));
  }

  private trafficLights() {
    const lamps: { m: THREE.MeshLambertMaterial; c: string; phase: number }[][] = [];
    for (const ix of [-34, 34]) {
      for (const iz of [-34, 34]) {
        for (const [sx, sz, rot] of [[-1, -1, 0], [1, 1, Math.PI]] as [number, number, number][]) {
          const g = new THREE.Group();
          g.add(mesh(new THREE.CylinderGeometry(0.15, 0.18, 6, 8), lam('#3c3f48'), 0, 3, 0));
          g.add(mesh(new RoundedBoxGeometry(0.9, 2.4, 0.7, 2, 0.15), lam('#2b2d33'), 0, 6.2, 0.2));
          const set: { m: THREE.MeshLambertMaterial; c: string; phase: number }[] = [];
          ['#ff3b30', '#ffcc00', '#34c759'].forEach((c, k) => {
            const m = lam('#333333', { emissive: c, emissiveIntensity: 0 });
            g.add(mesh(new THREE.SphereGeometry(0.26, 10, 8), m, 0, 7 - k * 0.75, 0.58));
            set.push({ m, c, phase: k });
          });
          lamps.push(set);
          g.position.set(ix + sx * 4.2, 0.4, iz + sz * 4.2);
          g.rotation.y = rot + Math.PI / 4;
          this.scene.add(g);
        }
      }
    }
    // green 6 s, yellow 1.5 s, red 6 s; opposite corners run opposite phases
    this.api.tick((t) => {
      lamps.forEach((set, i) => {
        const cyc = (t + (i % 2) * 6.75) % 13.5;
        const on = cyc < 6 ? 2 : cyc < 7.5 ? 1 : 0;
        set.forEach((l) => {
          l.m.emissiveIntensity = l.phase === on ? 2.2 : 0;
          l.m.color.set(l.phase === on ? l.c : '#333333');
        });
      });
    });
  }

  private streetFurniture() {
    const r = rng(71);
    const hydrants: { p: THREE.Vector3; r?: number }[] = [];
    const bins: { p: THREE.Vector3; r?: number }[] = [];
    const mailboxes: { p: THREE.Vector3; r?: number }[] = [];
    for (const v of [-37.5, 37.5]) {
      for (let k = -60; k <= 60; k += 20) {
        hydrants.push({ p: new THREE.Vector3(v, 0.4, k + 3) });
        hydrants.push({ p: new THREE.Vector3(k - 3, 0.4, v) });
        bins.push({ p: new THREE.Vector3(v, 0.4, k - 6), r: r() * 6 });
        bins.push({ p: new THREE.Vector3(k + 6, 0.4, v), r: r() * 6 });
      }
    }
    for (const [x, z] of [[-30.5, 22], [30.5, 22], [-30.5, -22], [30.5, -22]]) mailboxes.push({ p: new THREE.Vector3(x, 0.4, z) });
    const hyd = new THREE.CylinderGeometry(0.32, 0.38, 1.1, 10);
    hyd.translate(0, 0.55, 0);
    this.scene.add(instanced(hyd, lam('#d62f2f'), hydrants));
    const cap = new THREE.SphereGeometry(0.3, 8, 6);
    cap.translate(0, 1.15, 0);
    this.scene.add(instanced(cap, lam('#b02020'), hydrants));
    const bin = new THREE.CylinderGeometry(0.5, 0.42, 1.3, 12);
    bin.translate(0, 0.65, 0);
    this.scene.add(instanced(bin, lam('#2f7d4f'), bins));
    const lid = new THREE.CylinderGeometry(0.55, 0.55, 0.12, 12);
    lid.translate(0, 1.35, 0);
    this.scene.add(instanced(lid, lam('#245f3c'), bins));
    const mb = new RoundedBoxGeometry(0.9, 1.4, 0.8, 2, 0.2);
    mb.translate(0, 1.1, 0);
    this.scene.add(instanced(mb, lam('#2f5fd1'), mailboxes));
  }

  private hedges() {
    const items: { p: THREE.Vector3; s: THREE.Vector3 }[] = [];
    const r = rng(83);
    // along the edges of the outer blocks, leaving gaps for paths
    for (const bx of [-56, 0, 56]) {
      for (const bz of [-56, 0, 56]) {
        if (bx === 0 && bz === 0) continue;
        const hx = bx === 0 ? 29 : 17.5;
        const hz = bz === 0 ? 29 : 17.5;
        for (let x = -hx + 2; x <= hx - 2; x += 1.6) {
          if (Math.abs(x) < 4) continue;
          for (const sz of [-1, 1]) {
            if (r() < 0.25) continue;
            const k = 0.8 + r() * 0.5;
            items.push({ p: new THREE.Vector3(bx + x, 1, bz + sz * hz), s: new THREE.Vector3(k, k * 0.85, k) });
          }
        }
      }
    }
    this.scene.add(instanced(new THREE.IcosahedronGeometry(0.95, 1), this.api.snowy(lam('#4f9e4a')), items));
  }

  private busStop() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(6, 0.2, 2.6), lam('#2f6fd1'), 0, 3.4, 0));
    for (const x of [-2.8, 2.8]) g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.3), lam('#9aa0a8'), x, 1.7, -1));
    g.add(mesh(new THREE.BoxGeometry(5.6, 2.6, 0.1), lam('#bfe4ff', { transparent: true, opacity: 0.45 }), 0, 1.8, -1.1));
    g.add(mesh(new THREE.BoxGeometry(4.6, 0.25, 0.8), lam('#8a5a35'), 0, 0.9, -0.6));
    const sign = new THREE.Group();
    sign.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2), lam('#9aa0a8'), 0, 2.1, 0));
    sign.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 18), lam('#ffcc00'), 0, 4.2, 0).rotateX(Math.PI / 2));
    sign.position.set(3.8, 0, 0);
    g.add(sign);
    g.position.set(-14, 0.4, 30);
    this.scene.add(g);
  }

  /* ------------------------------ outskirts ------------------------------ */

  private train() {
    const R = SPOTS.trainRadius;
    // rails and sleepers
    for (const rr of [R - 0.75, R + 0.75]) {
      const rail = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.12, 4, 240), lam('#7d7f86'));
      rail.rotation.x = Math.PI / 2;
      rail.position.y = 0.35;
      this.scene.add(rail);
    }
    const sleepers: { p: THREE.Vector3; r: number }[] = [];
    for (let i = 0; i < 300; i++) {
      const a = (i / 300) * Math.PI * 2;
      sleepers.push({ p: new THREE.Vector3(Math.cos(a) * R, 0.15, Math.sin(a) * R), r: -a });
    }
    this.scene.add(instanced(new THREE.BoxGeometry(0.4, 0.2, 2.6), lam('#6b4a2f'), sleepers));
    const bed = new THREE.Mesh(new THREE.RingGeometry(R - 2, R + 2, 200), lam('#b9ab96'));
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = 0.06;
    bed.receiveShadow = true;
    this.scene.add(bed);

    // engine + carriages
    const cars: THREE.Group[] = [];
    const engine = new THREE.Group();
    engine.add(mesh(new RoundedBoxGeometry(2.4, 1, 6.5, 2, 0.2), lam('#2b2d33'), 0, 0.9, 0));
    engine.add(mesh(new THREE.CylinderGeometry(1.05, 1.05, 4, 16), lam('#c0392b'), 0, 2.2, 0.9).rotateX(Math.PI / 2));
    engine.add(mesh(new RoundedBoxGeometry(2.4, 2.4, 2, 2, 0.2), lam('#c0392b'), 0, 2.4, -2.1));
    engine.add(mesh(new THREE.BoxGeometry(2.6, 0.25, 2.3), lam('#2b2d33'), 0, 3.7, -2.1));
    engine.add(mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.4, 12), lam('#2b2d33'), 0, 3.6, 2.2));
    engine.add(mesh(new THREE.SphereGeometry(0.3, 10, 8), lam('#fff6c8', { emissive: '#fff6c8', emissiveIntensity: 0.6 }), 0, 2.2, 3));
    cars.push(engine);
    for (const c of ['#2f6fd1', '#ffb224', '#2fbf71', '#8a6cff']) {
      const car = new THREE.Group();
      car.add(mesh(new RoundedBoxGeometry(2.4, 2.2, 5.6, 2, 0.25), lam(c), 0, 1.7, 0));
      car.add(mesh(new THREE.BoxGeometry(2.46, 0.7, 4.4), lam('#2b3a4a', { emissive: '#ffd58a', emissiveIntensity: 0.15 }), 0, 2.1, 0));
      car.add(mesh(new RoundedBoxGeometry(2.6, 0.3, 5.8, 2, 0.12), lam('#3c3f48'), 0, 2.95, 0));
      cars.push(car);
    }
    const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12).rotateZ(Math.PI / 2);
    for (const car of cars) {
      for (const z of [-1.8, 1.8]) for (const x of [-1.15, 1.15]) car.add(mesh(wheelGeo, lam('#1f1f1f'), x, 0.45, z));
      this.scene.add(car);
    }
    this.api.actor(engine, 'train', 6);
    const puffs: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), lam('#f5f5f5', { transparent: true, opacity: 0.7 }));
      p.userData.o = i / 8;
      puffs.push(p);
      this.scene.add(p);
    }
    let ang = 0;
    const chimney = new THREE.Vector3();
    this.api.tick((t, dt) => {
      ang += dt * 0.0011;
      cars.forEach((car, k) => {
        const a = ang - k * 0.052;
        car.position.set(Math.cos(a) * R, 0.35, Math.sin(a) * R);
        car.rotation.y = -a; // face along the track
      });
      engine.localToWorld(chimney.set(0, 4.3, 2.2));
      puffs.forEach((p) => {
        const k = (t * 0.5 + p.userData.o) % 1;
        if (k < 0.05) p.userData.start = chimney.clone();
        const s0: THREE.Vector3 = p.userData.start ?? chimney;
        p.position.set(s0.x, s0.y + k * 7, s0.z);
        p.scale.setScalar(0.5 + k * 2.2);
        (p.material as THREE.MeshLambertMaterial).opacity = 0.7 * (1 - k);
      });
    });
  }

  private farm() {
    const { x: fx, z: fz } = SPOTS.farm;
    // crop rows
    const rows: { p: THREE.Vector3; s: THREE.Vector3 }[] = [];
    const rows2: { p: THREE.Vector3; s: THREE.Vector3 }[] = [];
    for (let i = 0; i < 14; i++) {
      (i % 2 ? rows : rows2).push({ p: new THREE.Vector3(fx - 18 + i * 2.6, 0.45, fz + 8), s: new THREE.Vector3(1, 1, 1) });
    }
    this.scene.add(instanced(new THREE.BoxGeometry(1.6, 0.9, 22), this.api.snowy(lam('#e2c24a')), rows));
    this.scene.add(instanced(new THREE.BoxGeometry(1.6, 0.9, 22), this.api.snowy(lam('#6fbf4a')), rows2));
    const soil = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), lam('#8a6a48'));
    soil.rotation.x = -Math.PI / 2;
    soil.position.set(fx - 1, 0.03, fz + 8);
    soil.receiveShadow = true;
    this.scene.add(soil);

    // barn
    const barn = new THREE.Group();
    barn.add(mesh(new THREE.BoxGeometry(12, 8, 10), lam('#b83a2e'), 0, 4, 0));
    const s = new THREE.Shape();
    s.moveTo(-6.6, 0); s.lineTo(-4.5, 3.2); s.lineTo(0, 5); s.lineTo(4.5, 3.2); s.lineTo(6.6, 0); s.closePath();
    const roof = new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: false });
    roof.translate(0, 0, -5.5);
    barn.add(mesh(roof, this.api.snowy(lam('#5a3a2a')), 0, 8, 0));
    barn.add(mesh(new THREE.BoxGeometry(5, 5.5, 0.2), lam('#ffffff'), 0, 2.75, 5.05));
    barn.add(mesh(new THREE.BoxGeometry(4.4, 5, 0.25), lam('#8a2a20'), 0, 2.6, 5.1));
    for (const r of [0.8, -0.8]) barn.add(mesh(new THREE.BoxGeometry(0.3, 6.4, 0.3), lam('#ffffff'), 0, 2.7, 5.25).rotateZ(r));
    barn.position.set(fx + 14, 0, fz - 14);
    barn.rotation.y = 0.3;
    this.scene.add(barn);

    // hay bales
    for (let i = 0; i < 5; i++) {
      const bale = mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.6, 14), lam('#e8c870'), fx + 2 + i * 2.6, 1.1, fz - 6 + (i % 2) * 2.4);
      bale.rotation.z = Math.PI / 2;
      this.scene.add(bale);
    }

    // scarecrow
    const sc = new THREE.Group();
    sc.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 5), lam('#8a5a35'), 0, 2.5, 0));
    sc.add(mesh(new THREE.BoxGeometry(3.4, 0.15, 0.15), lam('#8a5a35'), 0, 3.6, 0));
    sc.add(mesh(new THREE.BoxGeometry(1.4, 1.8, 0.6), lam('#3f7fc9'), 0, 3.4, 0));
    sc.add(mesh(new THREE.SphereGeometry(0.5, 10, 8), lam('#e8c870'), 0, 4.8, 0));
    sc.add(mesh(new THREE.ConeGeometry(0.8, 0.8, 12), lam('#8a5a35'), 0, 5.4, 0));
    sc.position.set(fx - 2, 0.4, fz + 8);
    this.scene.add(sc);
    this.api.tick((t) => (sc.rotation.z = Math.sin(t * 1.3) * 0.05));

    // cows wander around the pasture
    const cows: { g: THREE.Group; home: THREE.Vector3; a: number; v: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const cow = new THREE.Group();
      const white = lam('#f7f4ee');
      cow.add(mesh(new RoundedBoxGeometry(1.6, 1.3, 2.8, 2, 0.35), white, 0, 1.5, 0));
      cow.add(mesh(new THREE.SphereGeometry(0.42, 8, 6), lam('#2b2925'), 0.55, 1.9, 0.4), mesh(new THREE.SphereGeometry(0.35, 8, 6), lam('#2b2925'), -0.5, 1.4, -0.7));
      cow.add(mesh(new RoundedBoxGeometry(0.9, 0.9, 1, 2, 0.25), white, 0, 2, 1.7));
      cow.add(mesh(new THREE.BoxGeometry(0.7, 0.4, 0.3), lam('#f2b6b6'), 0, 1.75, 2.25));
      for (const [x, z] of [[-0.5, -0.9], [0.5, -0.9], [-0.5, 0.9], [0.5, 0.9]]) cow.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 1), white, x, 0.5, z));
      const home = new THREE.Vector3(fx - 10 + i * 5, 0.4, fz - 22 + (i % 2) * 4);
      cow.position.copy(home);
      this.scene.add(cow);
      this.api.actor(cow, 'cow', 3.8);
      cows.push({ g: cow, home, a: i * 1.3, v: 0.2 + i * 0.04 });
    }
    this.api.tick((t) => {
      for (const c of cows) {
        const a = c.a + t * c.v * 0.25;
        c.g.position.x = c.home.x + Math.cos(a) * 3;
        c.g.position.z = c.home.z + Math.sin(a) * 2;
        c.g.rotation.y = -a;
      }
    });
  }

  private playground() {
    const { x: px, z: pz } = SPOTS.playground;
    const g = new THREE.Group();
    const sand = new THREE.Mesh(new THREE.CircleGeometry(15, 32), lam('#e9d6a6'));
    sand.rotation.x = -Math.PI / 2;
    sand.position.y = 0.05;
    sand.receiveShadow = true;
    g.add(sand);
    // fence posts
    const posts: { p: THREE.Vector3 }[] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      if (Math.abs(a - Math.PI / 2) < 0.2) continue;
      posts.push({ p: new THREE.Vector3(Math.cos(a) * 15, 0.7, Math.sin(a) * 15) });
    }
    g.add(instanced(new THREE.BoxGeometry(0.3, 1.4, 0.3), lam('#ffffff'), posts));

    // swings
    const frame = lam('#e0533d');
    for (const x of [-2.6, 2.6]) {
      const leg = mesh(new THREE.CylinderGeometry(0.15, 0.15, 6.2), frame, x, 2.9, -6);
      g.add(leg);
    }
    g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 5.6), frame, 0, 5.9, -6).rotateZ(Math.PI / 2));
    const swings: THREE.Group[] = [];
    for (const x of [-1.2, 1.2]) {
      const s = new THREE.Group();
      s.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.4), lam('#666'), -0.45, -2.2, 0), mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.4), lam('#666'), 0.45, -2.2, 0));
      s.add(mesh(new THREE.BoxGeometry(1.1, 0.12, 0.6), lam('#2f6fd1'), 0, -4.4, 0));
      s.add(mesh(new THREE.CapsuleGeometry(0.28, 0.5, 4, 8), lam(x < 0 ? '#ffcc33' : '#2fbf71'), 0, -3.85, 0));
      s.add(mesh(new THREE.SphereGeometry(0.26, 8, 6), lam('#f1c27d'), 0, -3.2, 0));
      s.position.set(x, 5.9, -6);
      g.add(s);
      swings.push(s);
    }
    // seesaw
    const see = new THREE.Group();
    see.add(mesh(new THREE.BoxGeometry(7, 0.2, 0.7), lam('#ffb224')));
    for (const x of [-3.2, 3.2]) see.add(mesh(new THREE.CapsuleGeometry(0.28, 0.4, 4, 8), lam('#ff6b8a'), x, 0.6, 0));
    see.position.set(-6, 1.1, 4);
    g.add(see, mesh(new THREE.ConeGeometry(0.6, 1, 4), lam('#666'), -6, 0.5, 4));
    // slide
    g.add(mesh(new THREE.BoxGeometry(2, 4, 2), lam('#2fbf71'), 6, 2, -1));
    const ramp = mesh(new THREE.BoxGeometry(1.6, 0.2, 6), lam('#ffcc33'), 6, 2, 3.2);
    ramp.rotation.x = 0.62;
    g.add(ramp);
    // merry-go-round
    const mgr = new THREE.Group();
    mgr.add(mesh(new THREE.CylinderGeometry(3, 3, 0.3, 20), lam('#8a6cff')));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      mgr.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6), lam('#ffcc33'), Math.cos(a) * 2.4, 0.9, Math.sin(a) * 2.4));
    }
    mgr.position.set(4, 0.5, 8);
    g.add(mgr);
    g.position.set(px, 0.4, pz);
    this.scene.add(g);
    this.api.tick((t) => {
      swings.forEach((s, i) => (s.rotation.x = Math.sin(t * 2.2 + i * 1.5) * 0.6));
      see.rotation.z = Math.sin(t * 1.4) * 0.25;
      mgr.rotation.y = t * 0.9;
    });
  }

  private pondLife() {
    const { x, z } = SPOTS.pond;
    const ducks: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const d = new THREE.Group();
      d.add(mesh(new THREE.SphereGeometry(0.6, 10, 8), lam(i === 0 ? '#f2f2f2' : '#ffd24d'), 0, 0.35, 0));
      d.add(mesh(new THREE.SphereGeometry(0.38, 10, 8), lam(i === 0 ? '#f2f2f2' : '#ffd24d'), 0, 0.85, 0.45));
      d.add(mesh(new THREE.ConeGeometry(0.14, 0.4, 6), lam('#ff8a3d'), 0, 0.8, 0.9).rotateX(Math.PI / 2));
      d.scale.setScalar(1.2);
      this.scene.add(d);
      this.api.actor(d, 'duck', 2.6);
      ducks.push(d);
    }
    const boat = new THREE.Group();
    boat.add(mesh(new RoundedBoxGeometry(2.2, 0.9, 5, 2, 0.35), lam('#8a5a35'), 0, 0.4, 0));
    boat.add(mesh(new THREE.BoxGeometry(1.8, 0.2, 4.4), lam('#c9a06a'), 0, 0.85, 0));
    boat.add(mesh(new THREE.CapsuleGeometry(0.4, 0.6, 4, 8), lam('#3aa0ff'), 0, 1.6, 0), mesh(new THREE.SphereGeometry(0.35, 8, 6), lam('#c68642'), 0, 2.4, 0));
    boat.position.set(x + 6, 0, z + 4);
    this.scene.add(boat);
    // a small wooden dock
    this.scene.add(mesh(new THREE.BoxGeometry(3, 0.3, 9), lam('#8a6a48'), x - 20, 0.4, z + 4));
    this.api.tick((t) => {
      ducks.forEach((d, i) => {
        const a = t * 0.25 + i * 1.5;
        const r = 7 + i * 2;
        d.position.set(x + Math.cos(a) * r * 1.2, 0.05 + Math.sin(t * 3 + i) * 0.05, z + Math.sin(a) * r * 0.8);
        d.rotation.y = -a;
      });
      boat.rotation.z = Math.sin(t * 1.1) * 0.06;
      boat.rotation.x = Math.sin(t * 0.8) * 0.04;
      boat.position.y = Math.sin(t * 1.3) * 0.12;
    });
  }

  private balloon() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 16;
    const x = c.getContext('2d')!;
    ['#ff5a4f', '#ffcc33', '#3aa0ff', '#2fbf71', '#ff8fb1', '#8a6cff', '#ff8a3d', '#ffffff'].forEach((col, i) => {
      x.fillStyle = col;
      x.fillRect(i * 32, 0, 32, 16);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    const b = new THREE.Group();
    const env = mesh(new THREE.SphereGeometry(6, 24, 18), lam('#ffffff', { map: tex }), 0, 9, 0);
    env.scale.y = 1.2;
    b.add(env);
    b.add(mesh(new THREE.ConeGeometry(3.2, 4, 16, 1, true), lam('#ffffff', { map: tex, side: THREE.DoubleSide }), 0, 2.6, 0).rotateX(Math.PI));
    b.add(mesh(new RoundedBoxGeometry(2, 1.4, 2, 2, 0.2), lam('#8a5a35'), 0, 0, 0));
    const flame = mesh(new THREE.ConeGeometry(0.4, 1.2, 8), lam('#ffb224', { emissive: '#ff8a00', emissiveIntensity: 2 }), 0, 1.7, 0);
    b.add(flame);
    this.scene.add(b);
    this.api.actor(b, 'balloon', 17);
    this.api.tick((t) => {
      const a = t * 0.02;
      b.position.set(Math.cos(a) * 110, 62 + Math.sin(t * 0.3) * 6, Math.sin(a) * 80 - 20);
      b.rotation.y = t * 0.05;
      flame.scale.setScalar(0.7 + Math.abs(Math.sin(t * 7)) * 0.6);
    });
  }

  private meadows() {
    const r = rng(97);
    const items: { p: THREE.Vector3; s: THREE.Vector3 }[] = [];
    const colors = ['#ff6b8a', '#ffd24d', '#ffffff', '#b36bff', '#ff8a3d'];
    const groups = colors.map(() => [] as { p: THREE.Vector3; s: THREE.Vector3 }[]);
    for (let k = 0; k < 18; k++) {
      const a = r() * Math.PI * 2;
      const d = 95 + r() * 90;
      const cx = Math.cos(a) * d;
      const cz = Math.sin(a) * d;
      if (Math.abs(d - SPOTS.trainRadius) < 10) continue;
      for (let i = 0; i < 26; i++) {
        const p = new THREE.Vector3(cx + (r() - 0.5) * 12, 0.25, cz + (r() - 0.5) * 12);
        groups[i % colors.length].push({ p, s: new THREE.Vector3(1, 1, 1) });
      }
    }
    groups.forEach((g, i) => this.scene.add(instanced(new THREE.SphereGeometry(0.28, 6, 4), lam(colors[i]), g)));
    void items;
  }
}

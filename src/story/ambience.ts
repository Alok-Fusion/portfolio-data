import * as THREE from 'three';
import type { PlaceId } from './town';

type Mode = 'fall' | 'rise' | 'orbit';
type Spec = { mode: Mode; count: number; geo: () => THREE.BufferGeometry; colors: string[]; speed: number; emissive?: boolean };

/** What drifts through the air in each room. */
const SPECS: Record<PlaceId, Spec[]> = {
  arcade: [{ mode: 'fall', count: 70, geo: () => new THREE.BoxGeometry(0.35, 0.35, 0.35), colors: ['#ff5ec8', '#00d4ff', '#ffe36b', '#7cf57c'], speed: 1.2, emissive: true }],
  lab: [{ mode: 'orbit', count: 26, geo: () => new THREE.IcosahedronGeometry(0.35, 1), colors: ['#7cf5c8', '#ffffff', '#2f9ad1'], speed: 0.35, emissive: true }],
  tower: [{ mode: 'rise', count: 90, geo: () => new THREE.BoxGeometry(0.18, 0.5, 0.18), colors: ['#7cc7ff', '#7cf5ff', '#ffffff'], speed: 2.4, emissive: true }],
  observatory: [
    { mode: 'orbit', count: 5, geo: () => new THREE.SphereGeometry(0.9, 16, 12), colors: ['#ffb224', '#ff6b5b', '#6cc4ff', '#b9a7e6', '#9be36b'], speed: 0.15 },
    { mode: 'fall', count: 60, geo: () => new THREE.OctahedronGeometry(0.12), colors: ['#ffffff', '#ffe9a0'], speed: 0.15, emissive: true },
  ],
  market: [{ mode: 'fall', count: 50, geo: () => new THREE.PlaneGeometry(0.4, 0.4), colors: ['#ff8fb1', '#ffd24d', '#ffffff', '#ff8a3d'], speed: 0.6 }],
  workshop: [{ mode: 'rise', count: 60, geo: () => new THREE.SphereGeometry(0.08, 5, 4), colors: ['#ffb224', '#ff6b3d', '#ffe36b'], speed: 3.5, emissive: true }],
  office: [{ mode: 'orbit', count: 8, geo: () => paperPlane(), colors: ['#ffffff', '#e6f0ff'], speed: 0.45 }],
  university: [{ mode: 'orbit', count: 10, geo: () => new THREE.BoxGeometry(1, 0.1, 1), colors: ['#1b1b1b', '#3b2a6b'], speed: 0.3 }],
  tent: [{ mode: 'fall', count: 90, geo: () => new THREE.PlaneGeometry(0.3, 0.18), colors: ['#ff5a4f', '#ffb224', '#3aa0ff', '#2fbf71', '#ff8fb1'], speed: 1 }],
  library: [{ mode: 'orbit', count: 14, geo: () => new THREE.BoxGeometry(0.8, 1.1, 0.25), colors: ['#c0392b', '#2f6fd1', '#2fbf71', '#ffb224', '#8a6cff'], speed: 0.4 }],
  post: [{ mode: 'orbit', count: 14, geo: () => new THREE.BoxGeometry(0.9, 0.55, 0.05), colors: ['#fffaf0', '#ffe3d6'], speed: 0.5 }],
  hall: [{ mode: 'rise', count: 50, geo: () => new THREE.OctahedronGeometry(0.12), colors: ['#ffcc33', '#fff1b8'], speed: 0.8, emissive: true }],
};

function paperPlane() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.6);
  s.lineTo(-0.4, -0.5);
  s.lineTo(0, -0.3);
  s.lineTo(0.4, -0.5);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  return g;
}

type Field = { mesh: THREE.InstancedMesh; spec: Spec; seeds: Float32Array };

/** Floating particles, sweeping spotlights and confetti bursts for one room. */
export class Ambience {
  private fields: Field[] = [];
  private beams: THREE.Mesh[] = [];
  private confetti!: THREE.InstancedMesh;
  private bursts: { origin: THREE.Vector3; t0: number }[] = [];
  private confettiVel: THREE.Vector3[] = [];
  private dummy = new THREE.Object3D();
  private time = 0;

  constructor(private scene: THREE.Scene, place: PlaceId, private box: { w: number; back: number; front: number; h: number; cz: number }, dark: boolean, accent: string) {
    for (const spec of SPECS[place]) this.addField(spec);
    if (dark || place === 'tent') {
      for (const [k, col] of [[0, accent], [1, '#ffffff']] as [number, string][]) {
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(3.2, box.h + 2, 24, 1, true),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
        beam.geometry.translate(0, -(box.h + 2) / 2, 0);
        beam.position.set(k ? box.w * 0.5 : -box.w * 0.5, box.h, box.cz - 6);
        this.beams.push(beam);
        scene.add(beam);
      }
    }
    // confetti pool for bursts
    const n = 80;
    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.16), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n);
    const cols = ['#ff5a4f', '#ffb224', '#3aa0ff', '#2fbf71', '#ff8fb1', '#b36bff'];
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      this.confetti.setColorAt(i, c.set(cols[i % cols.length]));
      this.confettiVel.push(new THREE.Vector3());
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.confetti.setMatrixAt(i, this.dummy.matrix);
    }
    this.confetti.frustumCulled = false;
    scene.add(this.confetti);
  }

  private addField(spec: Spec) {
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    if (spec.emissive) {
      mat.emissive.set('#ffffff');
      mat.emissiveIntensity = 0.35;
    }
    const mesh = new THREE.InstancedMesh(spec.geo(), mat, spec.count);
    const c = new THREE.Color();
    const seeds = new Float32Array(spec.count * 4);
    for (let i = 0; i < spec.count; i++) {
      mesh.setColorAt(i, c.set(spec.colors[i % spec.colors.length]));
      seeds.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.fields.push({ mesh, spec, seeds });
  }

  /** Confetti from a point, e.g. the top of a clicked exhibit. */
  burst(origin: THREE.Vector3) {
    const n = this.confettiVel.length;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = 5 + Math.random() * 6;
      const out = 2 + Math.random() * 4;
      this.confettiVel[i].set(Math.cos(a) * out, up, Math.sin(a) * out);
    }
    this.bursts = [{ origin: origin.clone(), t0: this.time }];
  }

  tick(t: number) {
    this.time = t;
    const { w, back, front, h, cz } = this.box;
    const d = this.dummy;
    for (const f of this.fields) {
      const s = f.seeds;
      for (let i = 0; i < f.spec.count; i++) {
        const a = s[i * 4], b = s[i * 4 + 1], c = s[i * 4 + 2], e = s[i * 4 + 3];
        const sp = f.spec.speed * (0.6 + e * 0.8);
        if (f.spec.mode === 'orbit') {
          const r = 5 + a * (w - 7);
          const ang = t * sp * (b > 0.5 ? 1 : -1) * (6 / r) + c * Math.PI * 2;
          d.position.set(Math.cos(ang) * r, 5 + e * (h - 7) + Math.sin(t + i) * 0.5, cz - 6 + Math.sin(ang) * r * 0.6);
          d.rotation.set(0, -ang + (b > 0.5 ? 0 : Math.PI), Math.sin(t * 2 + i) * 0.2);
        } else {
          const span = h + 2;
          const k = (t * sp / span + c) % 1;
          const y = f.spec.mode === 'fall' ? h - k * span : k * span - 1;
          d.position.set(-w + a * w * 2, y, back + b * (front - back) * 0.75);
          d.rotation.set(t * (1 + e) + i, t * (0.5 + a) + i, 0);
        }
        d.scale.setScalar(1);
        d.updateMatrix();
        f.mesh.setMatrixAt(i, d.matrix);
      }
      f.mesh.instanceMatrix.needsUpdate = true;
    }
    this.beams.forEach((beam, k) => {
      beam.rotation.z = Math.sin(t * 0.6 + k * 2) * 0.45;
      beam.rotation.x = Math.cos(t * 0.45 + k) * 0.3;
    });
    // confetti physics
    const burst = this.bursts[0];
    if (burst) {
      const age = t - burst.t0;
      const n = this.confettiVel.length;
      for (let i = 0; i < n; i++) {
        const v = this.confettiVel[i];
        d.position.set(burst.origin.x + v.x * age, burst.origin.y + v.y * age - 7 * age * age, burst.origin.z + v.z * age);
        d.rotation.set(age * 8 + i, age * 6, i);
        d.scale.setScalar(age > 2.2 || d.position.y < 0 ? 0 : 1);
        d.updateMatrix();
        this.confetti.setMatrixAt(i, d.matrix);
      }
      this.confetti.instanceMatrix.needsUpdate = true;
      if (age > 2.3) this.bursts = [];
    }
  }
}

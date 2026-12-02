import * as THREE from 'three';
import type { PlaceId } from './town';

/** Fictional guides, one per building, each dressed for the job. */
export const GUIDES: Record<PlaceId, { name: string; role: string }> = {
  hall: { name: 'Mayor Mehra', role: 'the mayor' },
  lab: { name: 'Dr. Ada', role: 'the lab scientist' },
  tower: { name: 'Unit-7', role: 'the tower robot' },
  observatory: { name: 'Stella', role: 'the astronomer' },
  arcade: { name: 'Pixel', role: 'the arcade keeper' },
  market: { name: 'Raju', role: 'the market vendor' },
  workshop: { name: 'Bolt', role: 'the mechanic' },
  office: { name: 'Priya', role: 'the office manager' },
  university: { name: 'Prof. Iyer', role: 'the professor' },
  tent: { name: 'Captain Hack', role: 'the ringmaster' },
  library: { name: 'Ms. Page', role: 'the librarian' },
  post: { name: 'Dev', role: 'the postman' },
};

const lam = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });

function m(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}

export type GuideRig = {
  root: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  head: THREE.Group;
};

type Look = {
  shirt: string; pants: string; skin: string; hair: string; shoes?: string;
  robe?: string; coat?: string; robot?: boolean;
};

const LOOKS: Record<PlaceId, Look> = {
  hall: { shirt: '#2b2d42', pants: '#2b2d42', skin: '#c68642', hair: '#2b1d14' },
  lab: { shirt: '#9fd3e6', pants: '#3c4a5c', skin: '#f1c27d', hair: '#bbbbbb', coat: '#ffffff' },
  tower: { shirt: '#b8c2d6', pants: '#8f9bb3', skin: '#cfd6e6', hair: '#8f9bb3', robot: true },
  observatory: { shirt: '#5b3f9e', pants: '#3b2a6b', skin: '#8d5524', hair: '#1b1b1b', robe: '#5b3f9e' },
  arcade: { shirt: '#ff5ec8', pants: '#2a2a3a', skin: '#e0ac69', hair: '#1b1b1b', shoes: '#ffffff' },
  market: { shirt: '#ff8a3d', pants: '#5a4632', skin: '#c68642', hair: '#2b1d14' },
  workshop: { shirt: '#2f5fa8', pants: '#2f5fa8', skin: '#ffdbac', hair: '#6b3e1e' },
  office: { shirt: '#ffffff', pants: '#30364a', skin: '#e0ac69', hair: '#1b1b1b' },
  university: { shirt: '#8a6a48', pants: '#4a3a2a', skin: '#f1c27d', hair: '#dddddd', coat: '#8a6a48' },
  tent: { shirt: '#c0392b', pants: '#ffffff', skin: '#ffdbac', hair: '#3b2414', coat: '#c0392b' },
  library: { shirt: '#3f8f5f', pants: '#5a4a6a', skin: '#8d5524', hair: '#1b1b1b' },
  post: { shirt: '#2f6fd1', pants: '#1f3f7a', skin: '#c68642', hair: '#1b1b1b' },
};

/** A small low-poly person (or robot) with the outfit for `place`. Height about 4.6 units. */
export function makeGuide(place: PlaceId): GuideRig {
  const L = LOOKS[place];
  const root = new THREE.Group();
  const skin = lam(L.skin);
  const shirt = lam(L.shirt);
  const pants = lam(L.pants);
  const shoes = lam(L.shoes ?? '#2b2925');
  const metal = L.robot ? lam('#b8c2d6') : null;

  const leg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 1.7, 0);
    g.add(m(new THREE.CylinderGeometry(0.24, 0.22, 1.5, 10), metal ?? pants, 0, -0.75, 0));
    g.add(m(new THREE.BoxGeometry(0.42, 0.25, 0.7), shoes, 0, -1.55, 0.12));
    root.add(g);
    return g;
  };
  const legL = leg(-0.32);
  const legR = leg(0.32);

  // body
  if (L.robe) {
    root.add(m(new THREE.CylinderGeometry(0.55, 1.05, 2.6, 16), lam(L.robe), 0, 2.2, 0));
  } else if (L.robot) {
    root.add(m(new THREE.BoxGeometry(1.4, 1.6, 0.9), metal!, 0, 2.6, 0));
    root.add(m(new THREE.CircleGeometry(0.28, 16), lam('#7cc7ff', { emissive: '#7cc7ff', emissiveIntensity: 1.2 }), 0, 2.75, 0.46));
  } else {
    root.add(m(new THREE.CapsuleGeometry(0.62, 1.1, 4, 12), shirt, 0, 2.65, 0));
  }
  if (L.coat) {
    // long coat over the shirt, open at the front
    const coat = m(new THREE.CylinderGeometry(0.72, 0.85, 2.1, 16, 1, true, 0.5, Math.PI * 2 - 1), lam(L.coat, { side: THREE.DoubleSide }), 0, 2.2, 0);
    coat.rotation.y = 0;
    root.add(coat);
  }

  const arm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 3.25, 0);
    g.add(m(new THREE.CylinderGeometry(0.17, 0.15, 1.35, 8), metal ?? lam(L.coat ?? L.robe ?? L.shirt), 0, -0.65, 0));
    g.add(m(new THREE.SphereGeometry(0.19, 8, 6), metal ?? skin, 0, -1.38, 0));
    root.add(g);
    return g;
  };
  const armL = arm(-0.82);
  const armR = arm(0.82);

  // head
  const head = new THREE.Group();
  head.position.set(0, 4.05, 0);
  if (L.robot) {
    head.add(m(new THREE.BoxGeometry(1, 0.85, 0.85), metal!));
    const eye = lam('#7cf5ff', { emissive: '#7cf5ff', emissiveIntensity: 1.5 });
    head.add(m(new THREE.BoxGeometry(0.2, 0.12, 0.05), eye, -0.22, 0.05, 0.44), m(new THREE.BoxGeometry(0.2, 0.12, 0.05), eye, 0.22, 0.05, 0.44));
    head.add(m(new THREE.CylinderGeometry(0.03, 0.03, 0.6), lam('#888'), 0, 0.7, 0));
    head.add(m(new THREE.SphereGeometry(0.1, 8, 6), lam('#ff4d4d', { emissive: '#ff4d4d', emissiveIntensity: 1.5 }), 0, 1.02, 0));
  } else {
    head.add(m(new THREE.SphereGeometry(0.55, 16, 12), skin));
    const eye = lam('#1b1b1b');
    head.add(m(new THREE.SphereGeometry(0.07, 6, 5), eye, -0.19, 0.06, 0.5), m(new THREE.SphereGeometry(0.07, 6, 5), eye, 0.19, 0.06, 0.5));
    const smile = m(new THREE.TorusGeometry(0.14, 0.03, 6, 12, Math.PI), lam('#7a2a2a'), 0, -0.15, 0.5);
    smile.rotation.z = Math.PI;
    head.add(smile);
    const hair = m(new THREE.SphereGeometry(0.58, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), lam(L.hair), 0, 0.03, -0.03);
    head.add(hair);
  }
  root.add(head);

  const glasses = () => {
    const f = lam('#1b1b1b');
    for (const x of [-0.19, 0.19]) {
      const r = m(new THREE.TorusGeometry(0.13, 0.025, 6, 16), f, x, 0.06, 0.53);
      head.add(r);
    }
  };
  const topHat = (color: string, band: string) => {
    head.add(m(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 20), lam(color), 0, 0.5, 0));
    head.add(m(new THREE.CylinderGeometry(0.42, 0.45, 0.9, 20), lam(color), 0, 0.95, 0));
    head.add(m(new THREE.CylinderGeometry(0.455, 0.455, 0.15, 20), lam(band), 0, 0.6, 0));
  };
  const hold = (obj: THREE.Object3D) => {
    obj.position.y = -1.45;
    obj.position.z = 0.2;
    armR.add(obj);
  };

  switch (place) {
    case 'hall': {
      topHat('#1b1b1b', '#c0392b');
      const sash = m(new THREE.BoxGeometry(0.25, 1.9, 0.08), lam('#c0392b'), 0, 2.75, 0.64);
      sash.rotation.z = 0.7;
      root.add(sash);
      root.add(m(new THREE.CircleGeometry(0.16, 12), lam('#ffcc33', { emissive: '#7a5500', emissiveIntensity: 0.4 }), -0.25, 3.05, 0.66));
      break;
    }
    case 'lab': {
      const g = m(new THREE.TorusGeometry(0.42, 0.06, 6, 20), lam('#2f6fd1'), 0, 0.32, 0.2);
      g.rotation.x = -0.4;
      head.add(g);
      const flask = new THREE.Group();
      flask.add(m(new THREE.SphereGeometry(0.28, 10, 8), lam('#7cf5c8', { emissive: '#3fbf9a', emissiveIntensity: 0.8, transparent: true, opacity: 0.85 })));
      flask.add(m(new THREE.CylinderGeometry(0.08, 0.08, 0.3), lam('#dff'), 0, 0.3, 0));
      hold(flask);
      break;
    }
    case 'observatory': {
      const hat = m(new THREE.ConeGeometry(0.62, 1.4, 16), lam('#2b2450'), 0, 1.05, 0);
      head.add(hat);
      head.add(m(new THREE.OctahedronGeometry(0.16), lam('#ffd24d', { emissive: '#ffd24d', emissiveIntensity: 1 }), 0, 1.85, 0));
      hold(m(new THREE.CylinderGeometry(0.1, 0.16, 1.1, 10), lam('#c9a14a')));
      break;
    }
    case 'arcade': {
      const band = m(new THREE.TorusGeometry(0.6, 0.06, 6, 20, Math.PI), lam('#1b1b1b'), 0, 0.15, 0);
      band.rotation.z = 0;
      head.add(band);
      for (const x of [-0.6, 0.6]) head.add(m(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 14), lam('#00d4ff'), x, 0.1, 0).rotateZ(Math.PI / 2));
      head.add(m(new THREE.SphereGeometry(0.58, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), lam('#7a3fd1'), 0, 0.12, 0));
      const brim = m(new THREE.BoxGeometry(0.7, 0.06, 0.5), lam('#7a3fd1'), 0, 0.32, -0.7);
      head.add(brim);
      const pad = new THREE.Group();
      pad.add(m(new THREE.BoxGeometry(0.7, 0.12, 0.4), lam('#2a2a3a')));
      pad.add(m(new THREE.SphereGeometry(0.06, 6, 5), lam('#ff3b3b'), 0.2, 0.08, 0));
      hold(pad);
      break;
    }
    case 'market': {
      head.add(m(new THREE.CylinderGeometry(1.05, 1.05, 0.06, 20), lam('#e8c870'), 0, 0.42, 0));
      head.add(m(new THREE.CylinderGeometry(0.5, 0.55, 0.45, 16), lam('#e8c870'), 0, 0.65, 0));
      root.add(m(new THREE.BoxGeometry(1.05, 1.6, 0.06), lam('#fffaf0'), 0, 2.2, 0.64));
      hold(m(new THREE.SphereGeometry(0.25, 10, 8), lam('#ff4d4d')));
      break;
    }
    case 'workshop': {
      head.add(m(new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam('#ffcc00'), 0, 0.12, 0));
      head.add(m(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 18), lam('#ffcc00'), 0, 0.13, 0));
      for (const x of [-0.3, 0.3]) root.add(m(new THREE.BoxGeometry(0.16, 1.2, 0.06), lam('#244c8a'), x, 2.9, 0.62));
      hold(m(new THREE.BoxGeometry(0.14, 0.9, 0.08), lam('#9aa0a8')));
      break;
    }
    case 'office': {
      glasses();
      root.add(m(new THREE.BoxGeometry(0.18, 1.1, 0.06), lam('#c0392b'), 0, 2.75, 0.66));
      hold(m(new THREE.CylinderGeometry(0.17, 0.15, 0.35, 12), lam('#2f6fd1')));
      break;
    }
    case 'university': {
      glasses();
      head.add(m(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), lam('#1b1b1b'), 0, 0.5, 0));
      head.add(m(new THREE.BoxGeometry(1.3, 0.08, 1.3), lam('#1b1b1b'), 0, 0.68, 0));
      head.add(m(new THREE.CylinderGeometry(0.02, 0.02, 0.5), lam('#ffcc33'), 0.55, 0.45, 0.55));
      hold(m(new THREE.BoxGeometry(0.7, 0.5, 0.1), lam('#7a2f22')));
      break;
    }
    case 'tent': {
      topHat('#1b1b1b', '#ffcc33');
      for (let k = 0; k < 3; k++) root.add(m(new THREE.SphereGeometry(0.07, 6, 5), lam('#ffcc33'), 0, 2.4 + k * 0.4, 0.66));
      hold(m(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), lam('#1b1b1b')));
      break;
    }
    case 'library': {
      glasses();
      head.add(m(new THREE.SphereGeometry(0.3, 10, 8), lam(LOOKS.library.hair), 0, 0.4, -0.45));
      hold(m(new THREE.BoxGeometry(0.6, 0.8, 0.18), lam('#6a4a8a')));
      break;
    }
    case 'post': {
      head.add(m(new THREE.CylinderGeometry(0.58, 0.6, 0.35, 16), lam('#1f3f7a'), 0, 0.45, 0));
      head.add(m(new THREE.BoxGeometry(0.7, 0.06, 0.5), lam('#1b1b1b'), 0, 0.3, 0.6));
      const bag = m(new THREE.BoxGeometry(0.4, 0.8, 0.9), lam('#8a5a35'), 0.85, 2.1, 0);
      root.add(bag);
      const strap = m(new THREE.BoxGeometry(0.1, 2, 0.08), lam('#6b4428'), 0.2, 3, 0.62);
      strap.rotation.z = -0.55;
      root.add(strap);
      hold(m(new THREE.BoxGeometry(0.6, 0.4, 0.04), lam('#fffaf0')));
      break;
    }
    case 'tower':
    default:
      break;
  }
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return { root, armL, armR, legL, legR, head };
}

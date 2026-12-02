import * as THREE from 'three';
import gsap from 'gsap';

export type WeatherMode = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog';

export const WEATHER_LABEL: Record<WeatherMode, string> = {
  sunny: '☀️ Sunny', cloudy: '☁️ Cloudy', rain: '🌧️ Rain', storm: '⛈️ Storm', snow: '❄️ Snow', fog: '🌫️ Fog',
};

/** How strong each ingredient is for a weather mode (0..1). */
const TARGETS: Record<WeatherMode, { cloud: number; rain: number; storm: number; snow: number; fog: number }> = {
  sunny: { cloud: 0, rain: 0, storm: 0, snow: 0, fog: 0 },
  cloudy: { cloud: 1, rain: 0, storm: 0, snow: 0, fog: 0.15 },
  rain: { cloud: 0.85, rain: 1, storm: 0, snow: 0, fog: 0.3 },
  storm: { cloud: 1, rain: 1, storm: 1, snow: 0, fog: 0.4 },
  snow: { cloud: 0.6, rain: 0, storm: 0, snow: 1, fog: 0.35 },
  fog: { cloud: 0.35, rain: 0, storm: 0, snow: 0, fog: 1 },
};

const AUTO_ORDER: WeatherMode[] = ['sunny', 'cloudy', 'rain', 'sunny', 'storm', 'sunny', 'snow', 'fog', 'sunny'];

/**
 * Rain streaks, snowflakes, lightning, thunder and a rainbow, all following
 * the area the camera looks at. Town reads `state` every frame to tint the sky.
 */
export class Weather {
  state = { cloud: 0, rain: 0, storm: 0, snow: 0, fog: 0, flash: 0, snowCover: 0, rainbow: 0, wind: 1 };
  mode: WeatherMode = 'sunny';
  auto = true;
  onChange: (mode: WeatherMode, auto: boolean) => void = () => {};

  private rainCanvas: HTMLCanvasElement;
  private rctx: CanvasRenderingContext2D;
  private drops: { x: number; y: number; d: number; v: number }[] = [];
  private rainDrawn = false;
  private active = true;
  private ripples: THREE.Mesh;
  private rippleMat: THREE.ShaderMaterial;
  private snow: THREE.Points;
  private snowMat: THREE.ShaderMaterial;
  private bolt: THREE.Line;
  private rainbowGroup = new THREE.Group();
  private nextAuto = 35;
  private autoIndex = 0;
  private nextBolt = 3;
  private wasWet = false;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private scene: THREE.Scene, private pixelRatio: number, private sound: () => AudioContext | null) {
    // rain: layered streaks drawn in screen space, so it looks the same from any camera distance
    this.rainCanvas = document.createElement('canvas');
    this.rainCanvas.id = 'rain-overlay';
    this.rainCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:1;display:none';
    document.body.appendChild(this.rainCanvas);
    this.rctx = this.rainCanvas.getContext('2d')!;
    const fit = () => {
      this.rainCanvas.width = window.innerWidth;
      this.rainCanvas.height = window.innerHeight;
    };
    fit();
    window.addEventListener('resize', fit);
    for (let k = 0; k < 560; k++) {
      const d = Math.random();
      this.drops.push({ x: Math.random() * (window.innerWidth + 200) - 100, y: Math.random() * window.innerHeight, d, v: 0.55 + d * 0.75 });
    }

    // ripples that spread on the ground where drops land
    const nr = 420;
    const base = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const rg = new THREE.InstancedBufferGeometry();
    rg.index = base.index;
    rg.setAttribute('position', base.attributes.position);
    rg.setAttribute('uv', base.attributes.uv);
    const rs = new Float32Array(nr * 3);
    for (let k = 0; k < nr * 3; k++) rs[k] = Math.random();
    rg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(rs, 3));
    rg.instanceCount = nr;
    this.rippleMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uAmount: { value: 0 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        uniform float uTime; uniform vec3 uCenter; uniform float uAmount; uniform float uScale;
        varying vec2 vUv; varying float vA;
        void main() {
          vUv = uv;
          float t = uTime * (0.6 + aSeed.z * 0.6) + aSeed.z * 9.0;
          float life = fract(t);
          float cyc = floor(t);
          vec2 off = (fract(aSeed.xy + vec2(cyc * 0.618, cyc * 0.382)) - 0.5) * 120.0;
          float size = (0.12 + life * 0.62) * uScale;
          vec3 p = vec3(uCenter.x + off.x, 0.58, uCenter.z + off.y) + position * size;
          vA = (1.0 - life) * (1.0 - life) * step(aSeed.z, uAmount);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying float vA;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float ring = smoothstep(0.55, 0.78, d) * (1.0 - smoothstep(0.84, 1.0, d));
          gl_FragColor = vec4(0.9, 0.95, 1.0, ring * vA * 0.55);
        }`,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.ripples = new THREE.Mesh(rg, this.rippleMat);
    this.ripples.frustumCulled = false;
    this.ripples.visible = false;
    scene.add(this.ripples);

    // snow: soft round flakes that sway as they fall
    const sn = 7000;
    const ss = new Float32Array(sn * 3);
    for (let i = 0; i < sn; i++) ss.set([Math.random(), Math.random(), Math.random()], i * 3);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sn * 3), 3));
    sg.setAttribute('aSeed', new THREE.BufferAttribute(ss, 3));
    this.snowMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uOpacity: { value: 0 }, uPR: { value: pixelRatio }, uWind: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        uniform float uTime;
        uniform vec3 uCenter;
        uniform float uPR;
        uniform float uWind;
        void main() {
          float H = 120.0;
          vec3 p;
          p.y = mod(aSeed.y * H - uTime * (5.0 + aSeed.x * 4.0), H) - 2.0;
          p.x = uCenter.x + (aSeed.x - 0.5) * 280.0 + sin(uTime * 0.7 + aSeed.z * 30.0) * 2.5 + uTime * uWind * 0.5 * (aSeed.z - 0.3);
          p.z = uCenter.z + (aSeed.z - 0.5) * 280.0 + cos(uTime * 0.6 + aSeed.x * 30.0) * 2.0;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uPR * (0.9 + aSeed.z) * 140.0 / -mv.z, 1.0, 14.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.1, d) * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    this.snow = new THREE.Points(sg, this.snowMat);
    this.snow.frustumCulled = false;
    this.snow.visible = false;
    scene.add(this.snow);

    // lightning bolt, rebuilt for every strike
    this.bolt = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#f4f2ff', fog: false, transparent: true }));
    this.bolt.visible = false;
    scene.add(this.bolt);

    // rainbow: seven thin arcs, shown after rain on a sunny day
    const cols = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#30b0ff', '#3b5bff', '#9b59ff'];
    cols.forEach((c, i) => {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(170 - i * 3.2, 1.7, 6, 80, Math.PI),
        new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false, depthWrite: false }),
      );
      this.rainbowGroup.add(arc);
    });
    this.rainbowGroup.position.set(-40, -20, -300);
    this.rainbowGroup.rotation.y = 0.35;
    scene.add(this.rainbowGroup);
  }

  set(mode: WeatherMode | 'auto') {
    if (mode === 'auto') {
      this.auto = true;
      this.nextAuto = 0;
      return;
    }
    this.auto = false;
    this.go(mode);
  }

  private go(mode: WeatherMode) {
    const wet = this.mode === 'rain' || this.mode === 'storm';
    this.mode = mode;
    if (wet && mode === 'sunny') gsap.to(this.state, { rainbow: 1, duration: 6, delay: 3 });
    gsap.to(this.state, { ...TARGETS[mode], duration: this.reduced ? 0 : 5, ease: 'sine.inOut' });
    this.onChange(mode, this.auto);
  }

  /** Hide the rain while the visitor is inside a building. */
  setActive(on: boolean) {
    this.active = on;
    if (!on) {
      this.rainCanvas.style.display = 'none';
      this.rainDrawn = false;
    }
  }

  tick(t: number, dt: number, center: THREE.Vector3, isNight: boolean, camDist = 100) {
    const s = this.state;
    if (this.auto) {
      this.nextAuto -= dt;
      if (this.nextAuto <= 0) {
        this.autoIndex = (this.autoIndex + 1) % AUTO_ORDER.length;
        this.go(AUTO_ORDER[this.autoIndex]);
        this.nextAuto = AUTO_ORDER[this.autoIndex] === 'sunny' ? 30 : 40;
      }
    }
    s.wind = 1 + s.rain * 1.5 + s.storm * 2.5;

    // rain and snow follow the camera's focus
    this.drawRain(dt, isNight);
    this.ripples.visible = s.rain > 0.02 && this.active;
    this.rippleMat.uniforms.uTime.value = t;
    this.rippleMat.uniforms.uCenter.value.copy(center);
    this.rippleMat.uniforms.uAmount.value = s.rain * (0.45 + s.storm * 0.35);
    this.rippleMat.uniforms.uScale.value = Math.min(1.7, 0.8 + camDist / 300);
    this.snow.visible = s.snow > 0.01;
    this.snowMat.uniforms.uTime.value = t;
    this.snowMat.uniforms.uCenter.value.copy(center);
    this.snowMat.uniforms.uOpacity.value = s.snow * 0.9;
    this.snowMat.uniforms.uWind.value = s.wind;

    // snow settles while it falls and melts afterwards
    s.snowCover = Math.min(1, Math.max(0, s.snowCover + (s.snow > 0.5 ? dt * 0.05 : -dt * 0.07)));

    // rainbow fades out on its own, and never at night
    const wet = s.rain > 0.5;
    if (this.wasWet && !wet) this.wasWet = false;
    if (wet) this.wasWet = true;
    if (s.rainbow > 0 && !gsap.isTweening(this.state)) s.rainbow = Math.max(0, s.rainbow - dt * 0.03);
    const rb = isNight ? 0 : s.rainbow * (1 - s.cloud) * 0.55;
    this.rainbowGroup.children.forEach((a) => ((a as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.opacity = rb));
    this.rainbowGroup.visible = rb > 0.01;

    // lightning
    s.flash = Math.max(0, s.flash - dt * 4.5);
    this.bolt.visible = s.flash > 0.4;
    if (s.storm > 0.6) {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) {
        this.strike(center);
        this.nextBolt = 3 + Math.random() * 6;
      }
    }
  }

  private drawRain(dt: number, night: boolean) {
    const s = this.state;
    const cv = this.rainCanvas;
    const ctx = this.rctx;
    if (!this.active || s.rain < 0.015) {
      if (this.rainDrawn) {
        ctx.clearRect(0, 0, cv.width, cv.height);
        cv.style.display = 'none';
        this.rainDrawn = false;
      }
      return;
    }
    if (!this.rainDrawn) {
      cv.style.display = 'block';
      this.rainDrawn = true;
    }
    const w = cv.width;
    const h = cv.height;
    ctx.clearRect(0, 0, w, h);
    const amount = s.rain * (0.55 + s.storm * 0.45);
    const count = Math.floor(this.drops.length * Math.min(1, amount * 1.15));
    const slant = Math.min(0.5, 0.08 + (s.wind - 1) * 0.1);
    const scale = h / 800;
    const buckets: [number, number, number, number][] = [
      [0, 0.38, 1, 0.22],
      [0.38, 0.72, 1.5, 0.34],
      [0.72, 1.01, 2.2, 0.5],
    ];
    ctx.lineCap = 'round';
    const col = night ? '190,208,240' : '214,228,248';
    for (const [lo, hi, width, alpha] of buckets) {
      ctx.beginPath();
      for (let k = 0; k < count; k++) {
        const d = this.drops[k];
        if (d.d < lo || d.d >= hi) continue;
        const len = (12 + d.d * 40) * scale * (1 + s.storm * 0.35);
        d.y += d.v * 1250 * scale * dt * (1 + s.storm * 0.25);
        d.x += d.v * 1250 * scale * dt * slant;
        if (d.y > h + len) {
          d.y = -len - Math.random() * 60;
          d.x = Math.random() * (w + 240) - 120;
        }
        if (d.x > w + 120) d.x -= w + 240;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - slant * len, d.y - len);
      }
      ctx.lineWidth = width;
      ctx.strokeStyle = `rgba(${col},${(alpha * (0.65 + 0.35 * s.rain)).toFixed(3)})`;
      ctx.stroke();
    }
    // a faint cool haze that grows with the rain, heaviest at the bottom
    const g = ctx.createLinearGradient(0, h * 0.4, 0, h);
    g.addColorStop(0, 'rgba(170,190,215,0)');
    g.addColorStop(1, `rgba(170,190,215,${(0.1 * s.rain + 0.08 * s.storm).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.4, w, h * 0.6);
  }

  private strike(center: THREE.Vector3) {
    const pts: THREE.Vector3[] = [];
    let x = center.x + (Math.random() - 0.5) * 220;
    let z = center.z - 60 - Math.random() * 120;
    for (let y = 130; y > 0; y -= 8 + Math.random() * 6) {
      pts.push(new THREE.Vector3(x, y, z));
      x += (Math.random() - 0.5) * 10;
      z += (Math.random() - 0.5) * 6;
    }
    pts.push(new THREE.Vector3(x, 0, z));
    this.bolt.geometry.dispose();
    this.bolt.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    this.state.flash = 1;
    if (!this.reduced) setTimeout(() => (this.state.flash = Math.max(this.state.flash, 0.7)), 120);
    this.thunder(0.4 + Math.random() * 1.2);
  }

  /** Low rumble made from filtered noise. */
  private thunder(delay: number) {
    const ctx = this.sound();
    if (!ctx) return;
    try {
      const len = 2.2;
      const buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.6);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 220;
      const g = ctx.createGain();
      const t0 = ctx.currentTime + delay;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      src.connect(lp).connect(g).connect(ctx.destination);
      src.start(t0);
    } catch {
      /* no sound */
    }
  }
}

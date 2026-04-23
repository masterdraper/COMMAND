'use client';

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  createContext,
  useContext,
  type ReactNode,
} from 'react';
import * as THREE from 'three';

// ============================================================
// Calyx Command — React / TypeScript port of the live preview.
// Faithful 1:1 port of the single-file Babel preview; kept in
// one module for now and can be split later.
// ============================================================

const LOGO_URL = '/calyx-logo.svg';

// ------------ types ------------
type Tone = 'cool' | 'steel' | 'cyan';
type ReticleMode = 'on' | 'off';

interface Tweaks {
  accentHue: number;
  scanDensity: number;
  warpDurationSec: number;
  reticle: ReticleMode;
  tone: Tone;
}
const DEFAULT_TWEAKS: Tweaks = {
  accentHue: 237, scanDensity: 155, warpDurationSec: 5, reticle: 'on', tone: 'cyan',
};

type NavView = 'dashboard'|'orders'|'products'|'quote'|'artwork'|'approvals'|'preview'|'store'|'account';
type IconKey =
  'dashboard'|'orders'|'products'|'quote'|'artwork'|'approvals'|'preview'|'store'|'account'|
  'copilot'|'bell'|'comms'|'alert'|'chevron';
interface NavItemT { id: NavView; label: string; icon: IconKey; }
const NAV_ITEMS: readonly NavItemT[] = [
  { id:'dashboard', label:'Bridge',                 icon:'dashboard' },
  { id:'orders',    label:'Orders',                 icon:'orders' },
  { id:'products',  label:'Products',               icon:'products' },
  { id:'quote',     label:'Request Quote',          icon:'quote' },
  { id:'artwork',   label:'Artwork Intelligence Hub', icon:'artwork' },
  { id:'approvals', label:'Approvals',              icon:'approvals' },
  { id:'preview',   label:'3D Preview',             icon:'preview' },
  { id:'store',     label:'Store Builder',          icon:'store' },
  { id:'account',   label:'Account',                icon:'account' },
];

// ---- SVG glyph fallback (used if WebGL is unavailable) ----
function GlyphPath({ icon }: { icon: IconKey }) {
  switch (icon) {
    case 'dashboard':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="square">
        <rect x="3" y="3" width="6" height="6" fill="currentColor" />
        <rect x="11" y="3" width="6" height="6" />
        <rect x="3" y="11" width="6" height="6" />
        <rect x="11" y="11" width="6" height="6" />
      </g>;
    case 'orders':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M5 5 V16.5 A1.5 1.5 0 0 0 6.5 18 H13.5 A1.5 1.5 0 0 0 15 16.5 V5 Z"/>
        <path d="M8 3.5 H12 V6 H8 Z" fill="currentColor" stroke="none"/>
        <line x1="7.5" y1="10" x2="12.5" y2="10"/>
        <line x1="7.5" y1="13" x2="11" y2="13"/>
      </g>;
    case 'products':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="miter">
        <path d="M10 3 L16 6 V13 L10 16 L4 13 V6 Z"/>
        <path d="M4 6 L10 9 L16 6" />
        <line x1="10" y1="9" x2="10" y2="16"/>
      </g>;
    case 'quote':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M3 5 H17 V13 H11 L8 16 V13 H3 Z"/>
        <path d="M10 7 V12 M8.5 8.2 Q8.5 7.4 10 7.4 Q11.5 7.4 11.5 8.4 Q11.5 9.2 10 9.4 Q8.5 9.6 8.5 10.4 Q8.5 11.4 10 11.4 Q11.5 11.4 11.5 10.6" strokeLinecap="round"/>
      </g>;
    case 'artwork':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M10 2 L16.5 6 V14 L10 18 L3.5 14 V6 Z"/>
        <circle cx="7" cy="8" r="1" fill="currentColor"/>
        <circle cx="13" cy="8" r="1" fill="currentColor"/>
        <circle cx="10" cy="13" r="1" fill="currentColor"/>
        <path d="M7 8 L10 13 M13 8 L10 13 M7 8 L13 8"/>
      </g>;
    case 'approvals':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M10 2 L16 4.5 V11 Q16 15 10 18 Q4 15 4 11 V4.5 Z"/>
        <path d="M7 10.5 L9 12.5 L13 8.5" strokeLinecap="round" strokeLinejoin="round"/>
      </g>;
    case 'preview':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="miter">
        <path d="M10 2 L17 6 V14 L10 18 L3 14 V6 Z"/>
        <path d="M3 6 L10 10 L17 6 M10 10 V18"/>
        <path d="M3 10 L10 14 L17 10" opacity=".55" strokeDasharray="1.2 1.6"/>
      </g>;
    case 'store':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M3 6 L5 3 H15 L17 6 V8 H3 Z"/>
        <path d="M4 8 V17 H16 V8"/>
        <path d="M8 17 V12 H12 V17"/>
      </g>;
    case 'account':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="10" cy="7.5" r="2.8"/>
        <path d="M4 17 Q4 12.5 10 12.5 Q16 12.5 16 17"/>
      </g>;
    case 'copilot':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
        <path d="M10 3 L11.6 8.4 L17 10 L11.6 11.6 L10 17 L8.4 11.6 L3 10 L8.4 8.4 Z" fill="currentColor" fillOpacity=".3"/>
        <circle cx="15.5" cy="4.5" r="1" fill="currentColor"/>
      </g>;
    case 'bell':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
        <path d="M10 3 V4.5 M5.5 15 Q4 14 4.5 11 L5 9 Q5 5 10 5 Q15 5 15 9 L15.5 11 Q16 14 14.5 15 Z"/>
        <path d="M8.5 17 Q10 18.2 11.5 17"/>
      </g>;
    case 'comms':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M3 5 H17 V13 H10 L7 16 V13 H3 Z"/>
        <circle cx="7" cy="9" r=".8" fill="currentColor"/>
        <circle cx="10" cy="9" r=".8" fill="currentColor"/>
        <circle cx="13" cy="9" r=".8" fill="currentColor"/>
      </g>;
    case 'alert':
      return <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="miter">
        <path d="M10 3 L17 16 H3 Z"/>
        <line x1="10" y1="8" x2="10" y2="12" strokeLinecap="round"/>
        <circle cx="10" cy="14" r=".7" fill="currentColor"/>
      </g>;
    case 'chevron':
      return <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="7,6 13,10 7,14"/>
      </g>;
  }
  return null;
}

// ============================================================
// HoloIcon 3D — one shared WebGL canvas, N scissor viewports.
// Lazy-initialized on first register() call (SSR-safe).
// ============================================================
type HoloEntry = {
  el: HTMLElement;
  icon: string;
  active: boolean;
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  root: THREE.Group;
  glyph: THREE.LineSegments;
  phase: number;
};

interface HoloGLApi {
  register(el: HTMLElement, icon: string, active: boolean): number;
  unregister(id: number): void;
  update(id: number, icon: string, active: boolean): void;
}

let holoGL: HoloGLApi | null = null;
let holoGLInitTried = false;

function initHoloGL(): HoloGLApi | null {
  if (holoGL || holoGLInitTried) return holoGL;
  holoGLInitTried = true;
  if (typeof window === 'undefined') return null;

  let canvas: HTMLCanvasElement | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const registry = new Map<number, HoloEntry>();
  let nextId = 1;
  let running = false;
  const t0 = performance.now();

  const geomCache = new Map<string, THREE.BufferGeometry>();
  type Poly = [number, number][];
  const hex = (r: number): Poly => {
    const p: Poly = [];
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return p;
  };
  const circ = (cx: number, cy: number, r: number, seg = 28): Poly => {
    const p: Poly = [];
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return p;
  };
  const rectP = (x: number, y: number, w: number, h: number): Poly =>
    [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];

  function polysFor(icon: string): Poly[] {
    switch (icon) {
      case 'dashboard':
        return [
          rectP(-1.5, 0.2, 1.2, 1.2),
          rectP(0.3, 0.2, 1.2, 1.2),
          rectP(-1.5, -1.4, 1.2, 1.2),
          rectP(0.3, -1.4, 1.2, 1.2),
        ];
      case 'orders':
        return [
          rectP(-1.2, -1.6, 2.4, 3.0),
          rectP(-0.55, 1.2, 1.1, 0.55),
          [[-0.7, -0.3], [0.7, -0.3]],
          [[-0.7, -0.8], [0.4, -0.8]],
        ];
      case 'products':
        return [
          [[-1.4, -0.2], [0, 0.9], [1.4, -0.2], [0, -1.3], [-1.4, -0.2]],
          [[-1.4, -0.2], [-1.4, -1.5], [0, -2.2], [0, -1.3]],
          [[1.4, -0.2], [1.4, -1.5], [0, -2.2]],
          [[0, 0.9], [0, -1.3]],
        ];
      case 'quote':
        return [
          [[-1.6, -0.4], [-1.6, 1.3], [1.6, 1.3], [1.6, -0.4], [-0.3, -0.4], [-0.7, -1.1], [-0.7, -0.4]],
          [[-0.15, 0.9], [-0.15, -0.05]],
          [[0.15, 0.9], [0.15, -0.05]],
          [[-0.4, 0.5], [0.4, 0.5]],
        ];
      case 'artwork':
        return [
          hex(1.6),
          [[-0.7, 0.55], [0, -0.7]],
          [[0.7, 0.55], [0, -0.7]],
          [[-0.7, 0.55], [0.7, 0.55]],
          circ(-0.7, 0.55, 0.18, 14),
          circ(0.7, 0.55, 0.18, 14),
          circ(0, -0.7, 0.18, 14),
        ];
      case 'approvals':
        return [
          [[0, 1.6], [1.4, 1.0], [1.4, -0.3], [0, -1.7], [-1.4, -0.3], [-1.4, 1.0], [0, 1.6]],
          [[-0.6, 0.1], [-0.1, -0.5], [0.8, 0.6]],
        ];
      case 'preview':
        return [
          [[-1.4, 0.2], [0, 1.1], [1.4, 0.2], [0, -0.7], [-1.4, 0.2]],
          [[-1.4, 0.2], [-1.4, -1.3], [0, -2.2], [0, -0.7]],
          [[1.4, 0.2], [1.4, -1.3], [0, -2.2]],
        ];
      case 'store':
        return [
          [[-1.6, 0.4], [-1.2, 1.1], [1.2, 1.1], [1.6, 0.4], [-1.6, 0.4]],
          [[-1.4, 0.4], [-1.4, -1.5], [1.4, -1.5], [1.4, 0.4]],
          [[-0.4, -1.5], [-0.4, -0.3], [0.4, -0.3], [0.4, -1.5]],
        ];
      case 'account':
        return [
          circ(0, 0.8, 0.65, 28),
          [[-1.3, -1.4], [-1.3, -0.4], [-0.6, -0.1], [0.6, -0.1], [1.3, -0.4], [1.3, -1.4]],
        ];
      case 'copilot':
        return [
          [[0, 1.6], [0.35, 0.35], [1.6, 0], [0.35, -0.35], [0, -1.6], [-0.35, -0.35], [-1.6, 0], [-0.35, 0.35], [0, 1.6]],
          circ(1.1, 1.0, 0.15, 10),
        ];
      case 'bell':
        return [
          [[-1.1, -0.9], [-1.1, 0.4], [-0.8, 1.0], [-0.3, 1.3], [0.3, 1.3], [0.8, 1.0], [1.1, 0.4], [1.1, -0.9], [-1.1, -0.9]],
          circ(0, -1.3, 0.22, 14),
          [[-0.3, 1.3], [-0.3, 1.55], [0.3, 1.55], [0.3, 1.3]],
        ];
      default: return [rectP(-1, -1, 2, 2)];
    }
  }

  function linesFor(icon: string) {
    const cached = geomCache.get(icon);
    if (cached) return cached;
    const polys = polysFor(icon);
    const Z = 0.18;
    const positions: number[] = [];
    for (const poly of polys) {
      for (let i = 0; i < poly.length - 1; i++) {
        const [x1, y1] = poly[i]; const [x2, y2] = poly[i + 1];
        positions.push(x1, y1, Z, x2, y2, Z);
        positions.push(x1, y1, -Z, x2, y2, -Z);
      }
      for (const [x, y] of poly) {
        positions.push(x, y, Z, x, y, -Z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geomCache.set(icon, g);
    return g;
  }

  let lineMat: THREE.LineBasicMaterial | null = null;
  let lineMatActive: THREE.LineBasicMaterial | null = null;
  let ringMat: THREE.LineBasicMaterial | null = null;
  function mats() {
    if (lineMat) return;
    lineMat = new THREE.LineBasicMaterial({ color: new THREE.Color('#8fb0e6'), transparent: true, opacity: 0.95 });
    lineMatActive = new THREE.LineBasicMaterial({ color: new THREE.Color('#ffffff'), transparent: true, opacity: 1.0 });
    ringMat = new THREE.LineBasicMaterial({ color: new THREE.Color('#6a8ec8'), transparent: true, opacity: 0.55 });
  }

  function ringLines(r: number, tilt: number, yaw: number) {
    const pts: number[] = [];
    const seg = 56;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2;
      pts.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const line = new THREE.Line(g, ringMat!);
    line.rotation.x = tilt;
    line.rotation.z = yaw;
    return line;
  }

  function buildScene(icon: string, active: boolean) {
    mats();
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    cam.position.set(0, 0, 8);
    const root = new THREE.Group();
    const r1 = ringLines(2.0, Math.PI / 2 - 0.35, 0);
    const r2 = ringLines(2.3, Math.PI / 2 - 0.15, 0.5);
    root.add(r1, r2);
    const geom = linesFor(icon);
    const glyph = new THREE.LineSegments(geom, active ? lineMatActive! : lineMat!);
    glyph.scale.setScalar(0.95);
    root.add(glyph);
    scene.add(root);
    return { scene, cam, root, glyph };
  }

  function ensureCanvas() {
    if (canvas) return true;
    try {
      canvas = document.createElement('canvas');
      canvas.id = 'holoGL';
      document.body.appendChild(canvas);
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);
      renderer.setScissorTest(true);
      resize();
      window.addEventListener('resize', resize);
      return true;
    } catch (e) {
      console.warn('WebGL unavailable, falling back to 2D', e);
      return false;
    }
  }
  function resize() {
    if (!canvas || !renderer) return;
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  function tick() {
    if (!renderer || !canvas || registry.size === 0) { running = false; return; }
    const now = performance.now();
    const t = (now - t0) / 1000;
    const canvasH = canvas.clientHeight;
    renderer.clear();
    for (const [, entry] of registry) {
      const el = entry.el;
      if (!el.isConnected) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.bottom < 0 || r.top > window.innerHeight) continue;
      const x = Math.round(r.left);
      const y = Math.round(canvasH - r.bottom);
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      const ph = entry.phase;
      if (entry.active) {
        entry.root.rotation.y = t * 1.2 + ph;
        entry.root.rotation.x = 0.18 + Math.sin(t * 0.6 + ph) * 0.05;
      } else {
        entry.root.rotation.y = Math.sin(t * 0.9 + ph) * 0.26;
        entry.root.rotation.x = 0.18 + Math.sin(t * 0.5 + ph * 1.3) * 0.04;
      }
      renderer.render(entry.scene, entry.cam);
    }
    requestAnimationFrame(tick);
  }
  function start() { if (running) return; running = true; requestAnimationFrame(tick); }

  function register(el: HTMLElement, icon: string, active: boolean) {
    if (!ensureCanvas()) return -1;
    const id = nextId++;
    const built = buildScene(icon, active);
    registry.set(id, { el, icon, active, ...built, phase: Math.random() * Math.PI * 2 });
    start();
    return id;
  }
  function unregister(id: number) {
    registry.delete(id);
  }
  function update(id: number, icon: string, active: boolean) {
    const e = registry.get(id);
    if (!e) return;
    if (e.icon !== icon || e.active !== active) {
      const built = buildScene(icon, active);
      registry.set(id, { ...e, icon, active, ...built });
    }
  }

  holoGL = { register, unregister, update };
  return holoGL;
}

function HoloIcon({ icon, size = 18, active = false }: { icon: IconKey; size?: number; active?: boolean }) {
  const s = size;
  const mountRef = useRef<HTMLSpanElement | null>(null);
  const idRef = useRef<number>(-1);
  const [hasGL, setHasGL] = useState(false);
  useEffect(() => {
    const gl = initHoloGL();
    if (!gl || !mountRef.current) return;
    setHasGL(true);
    idRef.current = gl.register(mountRef.current, icon, active);
    return () => { if (idRef.current > 0) gl.unregister(idRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const gl = holoGL;
    if (gl && idRef.current > 0) gl.update(idRef.current, icon, active);
  }, [icon, active]);
  return (
    <span className={`holo ${active ? 'holoOn' : ''}`} style={{ width: s, height: s }} aria-hidden>
      <span ref={mountRef} className="holo3dMount" />
      {!hasGL && (
        <svg viewBox="0 0 20 20" width={s} height={s} style={{ position: 'absolute', inset: 0 }}>
          <circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" strokeWidth=".5" opacity=".5" />
          <GlyphPath icon={icon} />
        </svg>
      )}
    </span>
  );
}

// ------------ TweaksContext ------------
interface TweaksCtx {
  tweaks: Tweaks;
  setTweak: <K extends keyof Tweaks>(k: K, v: Tweaks[K]) => void;
  replayIntro: () => void;
  introKey: number;
}
const TweaksContext = createContext<TweaksCtx | null>(null);

function TweaksProvider({ children }: { children: ReactNode }) {
  const [tweaks, setTweaks] = useState<Tweaks>(DEFAULT_TWEAKS);
  const [introKey, setIntroKey] = useState(0);
  const setTweak = useCallback(<K extends keyof Tweaks>(k: K, v: Tweaks[K]) => {
    setTweaks((p) => ({ ...p, [k]: v }));
  }, []);
  const replayIntro = useCallback(() => setIntroKey((k) => k + 1), []);
  useEffect(() => {
    const root = document.documentElement;
    const toneHue: Record<Tone, number> = { cool: 215, steel: 235, cyan: 195 };
    const hue = tweaks.accentHue || toneHue[tweaks.tone];
    root.style.setProperty('--hue', String(hue));
    root.style.setProperty('--warp-duration', `${tweaks.warpDurationSec}s`);
    root.style.setProperty('--grid-size', `${240 - tweaks.scanDensity}px`);
  }, [tweaks]);
  return <TweaksContext.Provider value={{ tweaks, setTweak, replayIntro, introKey }}>{children}</TweaksContext.Provider>;
}
function useTweaks(): TweaksCtx {
  const ctx = useContext(TweaksContext);
  if (!ctx) throw new Error('useTweaks outside provider');
  return ctx;
}

// ------------ HyperspaceCanvas ------------
function HyperspaceCanvas({ durationSec }: { durationSec: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;
    interface Star { x: number; y: number; z: number; pz: number; }
    const stars: Star[] = Array.from({ length: 220 }, () => ({
      x: (Math.random() - 0.5) * W, y: (Math.random() - 0.5) * H, z: Math.random() * W, pz: 0,
    }));
    const onResize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; };
    window.addEventListener('resize', onResize);
    const t0 = performance.now();
    const ms = durationSec * 1000;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min((now - t0) / ms, 1);
      const speed = 18 * (1 - Math.pow(p, 2.4)) + 0.4;
      ctx.fillStyle = 'rgba(4,7,15,0.35)'; ctx.fillRect(0, 0, W, H);
      ctx.lineCap = 'round';
      for (const s of stars) {
        s.pz = s.z; s.z -= speed;
        if (s.z < 1) { s.x = (Math.random() - 0.5) * W * 2; s.y = (Math.random() - 0.5) * H * 2; s.z = W; s.pz = s.z; continue; }
        const sx = (s.x / s.z) * W + W / 2, sy = (s.y / s.z) * H + H / 2;
        const px = (s.x / s.pz) * W + W / 2, py = (s.y / s.pz) * H + H / 2;
        const d = 1 - s.z / W;
        ctx.strokeStyle = `rgba(${(180 + d * 75) | 0},${(200 + d * 55) | 0},255,${Math.min(0.2 + d * 0.9, 1)})`;
        ctx.lineWidth = 0.4 + d * 1.8;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  }, [durationSec]);
  return <canvas ref={ref} className="hyperspace" aria-hidden />;
}

// ------------ StarfieldCanvas ------------
interface Star {
  x: number; y: number; r: number; a: number; tw: number; sp: number;
  sparkleT: number; vx: number; bright: boolean; hue: number;
}
function StarfieldCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let W = 0, H = 0;
    let stars: Star[] = [];
    let raf = 0;
    const seed = () => {
      const r = c.getBoundingClientRect();
      W = c.width = r.width * devicePixelRatio;
      H = c.height = r.height * devicePixelRatio;
      const n = Math.floor((r.width * r.height) / 1400);
      stars = Array.from({ length: n }, () => {
        const cls = Math.random();
        const bright = cls < 0.08;
        const mid = cls < 0.35;
        return {
          x: Math.random() * W,
          y: Math.random() * H * 0.78,
          r: bright ? (Math.random() * 1.6 + 1.3) : mid ? (Math.random() * 1.0 + 0.6) : (Math.random() * 0.8 + 0.25),
          a: bright ? 0.95 : mid ? 0.8 : 0.55,
          tw: Math.random() * Math.PI * 2,
          sp: Math.random() * 0.05 + 0.015,
          sparkleT: Math.random() * 120,
          vx: (Math.random() - 0.5) * 0.12,
          bright,
          hue: bright ? (Math.random() < .3 ? 40 : (Math.random() < .5 ? 210 : 0)) : 210,
        };
      });
    };
    seed();
    const ro = new ResizeObserver(seed); ro.observe(c);
    const paint = () => {
      ctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        s.tw += s.sp; s.x += s.vx; s.sparkleT -= 1;
        if (s.x < -5) s.x = W + 5; if (s.x > W + 5) s.x = -5;
        let flicker = 0.35 + 0.65 * Math.sin(s.tw);
        if (s.bright && s.sparkleT < 0) {
          const t = -s.sparkleT;
          if (t < 12) flicker = Math.min(1.8, flicker + (12 - t) / 12 * 1.2);
          if (t > 30) s.sparkleT = 80 + Math.random() * 200;
        }
        const a = Math.min(1, s.a * flicker);
        if (s.hue === 40) ctx.fillStyle = `rgba(255,230,180,${a})`;
        else if (s.hue === 0) ctx.fillStyle = `rgba(255,210,210,${a})`;
        else ctx.fillStyle = `rgba(210,230,255,${a})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        if (s.bright) {
          const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 6);
          g.addColorStop(0, `rgba(210,230,255,${a * 0.35})`);
          g.addColorStop(1, 'rgba(210,230,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 6, 0, Math.PI * 2); ctx.fill();
        }
      }
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} className="starfield" aria-hidden />;
}

// ------------ Intro ------------
const STATUS_LINES = [
  'INITIALIZING CORE SYSTEMS', 'CALIBRATING NAV ARRAY', 'SYNCING FLEET REGISTRY',
  'DROPPING OUT OF WARP', 'ESTABLISHING BRIDGE LINK', 'WELCOME, CAPTAIN',
] as const;

function Intro({ onComplete }: { onComplete: () => void }) {
  const { tweaks } = useTweaks();
  const ms = tweaks.warpDurationSec * 1000;
  const [idx, setIdx] = useState(0);
  const [hiding, setHiding] = useState(false);
  useEffect(() => {
    const cy = setInterval(() => setIdx(i => Math.min(i + 1, STATUS_LINES.length - 1)), ms / STATUS_LINES.length);
    const hT = setTimeout(() => setHiding(true), ms + 600);
    const dT = setTimeout(onComplete, ms + 1600);
    return () => { clearInterval(cy); clearTimeout(hT); clearTimeout(dT); };
  }, [ms, onComplete]);
  return (
    <div className={`intro ${hiding ? 'hiding' : ''}`}>
      <HyperspaceCanvas durationSec={tweaks.warpDurationSec} />
      <div className="logoWrap">
        <div className="cornerFrame">
          <span className="corner tl" /><span className="corner tr" />
          <span className="corner bl" /><span className="corner br" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_URL} alt="Calyx" className="introLogo" />
        </div>
        <div className="introSub"><span className="dot" />COMMAND · FLEET OPS<span className="dot" /></div>
        <div className="introStatus">
          <span className="bar"><span className="barFill" /></span>
          <span>{STATUS_LINES[idx]}</span>
        </div>
        <div className="introMeta">
          <span>VESSEL · CX-0419</span><span>SECTOR · Ø7-NORTH</span><span>CLEARANCE · Ω</span>
        </div>
      </div>
    </div>
  );
}

// ------------ TopNav ------------
function fmtStardate(d: Date): string {
  const jd = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
  return `2604.${String(jd).padStart(3, '0')} · ${d.toTimeString().slice(0, 8)}`;
}
function TopNav({ active, onSelect, compact }: { active: NavView; onSelect: (v: NavView) => void; compact: boolean }) {
  const [sd, setSd] = useState<string>('');
  useEffect(() => {
    setSd(fmtStardate(new Date()));
    const id = setInterval(() => setSd(fmtStardate(new Date())), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <header className={`topnav ${compact ? 'compact' : ''}`}>
      <div className="tnLeft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_URL} alt="Calyx" className="brand" />
        <span className="dividerV" />
        <div className="clock">
          <span className="clockLabel">STARDATE</span>
          <span className="clockValue">{sd || '————.—— · ——:——:——'}</span>
        </div>
      </div>
      <nav className="primaryNav" role="tablist">
        {NAV_ITEMS.map(item => (
          <button key={item.id} role="tab" aria-selected={active === item.id}
            title={item.label}
            className={`navItem ${active === item.id ? 'active' : ''}`}
            onClick={() => onSelect(item.id)}>
            <HoloIcon icon={item.icon} size={36} active={active === item.id} />
            <span className="navLabel">[{item.label.toUpperCase().replace(/ /g, '\n')}]</span>
          </button>
        ))}
      </nav>
      <div className="tnRight">
        <button className="copilotBtn" title="Copilot">
          <HoloIcon icon="copilot" size={26} />
          <span className="copilotText">Copilot</span>
          <span className="badge">10</span>
        </button>
        <button className="iconBtn" title="Notifications">
          <HoloIcon icon="bell" size={24} />
        </button>
      </div>
    </header>
  );
}

// ------------ seeded chaos helpers ------------
function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------ Cartridge + instruments ------------
function Cartridge({ x, y, w, h, children, label }: { x: number; y: number; w: number; h: number; children: ReactNode; label?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {children}
      {label && <text className="panelText" x={0} y={h + 3.2} style={{ fontSize: '3px', letterSpacing: '1.1px', opacity: .45 }}>{label}</text>}
    </g>
  );
}

function OscilloscopeCart({ x, y }: { x: number; y: number }) {
  const w = 46, h = 14;
  const midY = h / 2;
  // Unique clipPath id per instance so the scrolling wave is confined to
  // the cartridge bounds. The original `clipPath="inset(...)"` was not a
  // valid SVG clip and allowed the wave to drift outside the screen.
  const clipId = `oscClip-${x}-${y}`;
  return (
    <Cartridge x={x} y={y} w={w} h={h}>
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={w} height={h} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={w} height={h} fill="rgba(4,10,20,0.5)" stroke="#4a5d7a" strokeWidth={0.25} vectorEffect="non-scaling-stroke" />
      <g clipPath={`url(#${clipId})`}>
        <path
          d={`M0 ${midY} q 2.2 -3 4.4 0 t 4.4 0 t 4.4 0 t 4.4 0 t 4.4 0 t 4.4 0 t 4.4 0 t 4.4 0 t 4.4 0 t 4.4 0`}
          stroke="#6bd47a" strokeWidth={0.6} fill="none" opacity={0.95}
          style={{ animation: 'waveScroll 2.2s linear infinite' }}
        />
      </g>
      <line x1={w / 2} y1={0} x2={w / 2} y2={h} className="panelLineFaint" opacity={0.25} />
      <line x1={0} y1={midY} x2={w} y2={midY} className="panelLineFaint" opacity={0.25} />
    </Cartridge>
  );
}

function LedBarCart({ x, y, seed = 31 }: { x: number; y: number; seed?: number }) {
  const w = 32, h = 8;
  const rng = mulberry32(seed);
  const colors = ['#4de29a', '#ffb84d', '#ff6a3d', '#a6c5f5', '#e8b44a', '#6bd47a'];
  const count = 6;
  const leds = Array.from({ length: count }).map(() => ({
    color: colors[Math.floor(rng() * colors.length)],
    dur: (2 + rng() * 4).toFixed(2) + 's',
    delay: (rng() * 3).toFixed(2) + 's',
  }));
  return (
    <Cartridge x={x} y={y} w={w} h={h}>
      {leds.map((l, i) => (
        <circle key={i} cx={3 + i * ((w - 6) / (count - 1))} cy={h / 2} r={1.2} fill={l.color}
          style={{ animation: `ledBlink ${l.dur} infinite`, animationDelay: l.delay }} />
      ))}
    </Cartridge>
  );
}

function DialKnobCart({ x, y, seed = 47 }: { x: number; y: number; seed?: number }) {
  const w = 28, h = 16;
  const rng = mulberry32(seed);
  const mainAngle = -Math.PI / 3 + rng() * Math.PI * 0.8;
  const k1 = -Math.PI / 2 + rng() * Math.PI * 2;
  const k2 = rng() * Math.PI * 2;
  const cx = 7, cy = h / 2;
  return (
    <Cartridge x={x} y={y} w={w} h={h}>
      <circle cx={cx} cy={cy} r={6} className="panelLine" fill="rgba(4,10,20,0.6)" />
      <circle cx={cx} cy={cy} r={4.2} className="panelLineFaint" fill="none" />
      <circle cx={cx} cy={cy} r={1} className="panelLineFaint" fill="currentColor" opacity={0.6} />
      <line x1={cx} y1={cy} x2={cx + Math.cos(mainAngle) * 5} y2={cy + Math.sin(mainAngle) * 5} className="panelLineHi" strokeWidth={0.8} />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        return <line key={i} x1={cx + Math.cos(a) * 6} y1={cy + Math.sin(a) * 6} x2={cx + Math.cos(a) * 5.5} y2={cy + Math.sin(a) * 5.5} className="panelLineFaint" strokeWidth={0.4} />;
      })}
      <g transform={`translate(19 ${cy - 3.5})`}>
        <circle r={2.2} className="panelLine" fill="rgba(4,10,20,0.7)" />
        <line x1={0} y1={0} x2={Math.cos(k1) * 1.6} y2={Math.sin(k1) * 1.6} className="panelLineHi" strokeWidth={0.5} />
      </g>
      <g transform={`translate(25 ${cy - 3.5})`}>
        <circle r={2.2} className="panelLine" fill="rgba(4,10,20,0.7)" />
        <line x1={0} y1={0} x2={Math.cos(k2) * 1.6} y2={Math.sin(k2) * 1.6} className="panelLineHi" strokeWidth={0.5} />
      </g>
      <circle cx={22} cy={cy + 3} r={0.9} fill="#4de29a" style={{ animation: 'ledBlink 3.1s infinite' }} />
    </Cartridge>
  );
}

function SwitchBankCart({ x, y, seed = 59 }: { x: number; y: number; seed?: number }) {
  const w = 26, h = 12;
  const rng = mulberry32(seed);
  const cols = 3, rows = 2;
  const switches: Array<{ col: number; row: number; on: boolean }> = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) switches.push({ col: c, row: r, on: rng() > 0.4 });
  return (
    <Cartridge x={x} y={y} w={w} h={h}>
      {switches.map((s, i) => {
        const cx = 4 + s.col * ((w - 8) / (cols - 1));
        const cy = 3 + s.row * 5;
        return (
          <g key={i} transform={`translate(${cx} ${cy})`}>
            <rect x={-2} y={-1.6} width={4} height={3.2} className="panelLineFaint" fill="rgba(4,10,20,0.6)" />
            <line x1={0} y1={0} x2={0} y2={s.on ? -1.2 : 1.2} className="panelLineHi" strokeWidth={0.9} />
            <circle cx={0} cy={s.on ? -1.2 : 1.2} r={0.55} fill={s.on ? '#4de29a' : '#7a8ea8'} />
          </g>
        );
      })}
    </Cartridge>
  );
}

function RadarCart({ x, y }: { x: number; y: number }) {
  const w = 18, h = 18;
  const cx = w / 2, cy = h / 2;
  // JS-driven rotation via SVG native `rotate(angle cx cy)` — the CSS
  // `animation + transformOrigin` trick on a translated <g> doesn't
  // rotate around the dish centre reliably across browsers/SVG coords.
  const t = useAnimationTime();
  const angle = (t * 90) % 360; // 4 seconds per full sweep
  const clipId = `radarClip-${x}-${y}`;
  return (
    <Cartridge x={x} y={y} w={w} h={h}>
      <defs>
        <clipPath id={clipId}>
          <circle cx={cx} cy={cy} r={8} />
        </clipPath>
      </defs>
      <circle cx={cx} cy={cy} r={8} className="panelLine" fill="rgba(4,10,20,0.7)" />
      <circle cx={cx} cy={cy} r={5.5} className="panelLineFaint" fill="none" />
      <circle cx={cx} cy={cy} r={3} className="panelLineFaint" fill="none" />
      <line x1={cx - 8} y1={cy} x2={cx + 8} y2={cy} className="panelLineFaint" />
      <line x1={cx} y1={cy - 8} x2={cx} y2={cy + 8} className="panelLineFaint" />
      <g clipPath={`url(#${clipId})`}>
        <g transform={`rotate(${angle.toFixed(2)} ${cx} ${cy})`}>
          <line x1={cx} y1={cy} x2={cx + 8} y2={cy} stroke="#4de29a" strokeWidth={0.6} opacity={0.9} />
        </g>
      </g>
      <circle cx={cx + 3} cy={cy - 3.5} r={0.6} fill="#ff6a3d" style={{ animation: 'ledBlink 2.4s infinite' }} />
    </Cartridge>
  );
}

function SliderCart({ x, y }: { x: number; y: number; seed?: number }) {
  const w = 24, h = 18;
  const sliders = [0.7, 0.4, 0.85];
  return (
    <Cartridge x={x} y={y} w={w} h={h}>
      {sliders.map((v, i) => {
        const cx = 4 + i * ((w - 8) / (sliders.length - 1));
        return (
          <g key={i} transform={`translate(${cx} 0)`}>
            <line x1={0} y1={1} x2={0} y2={h - 1} className="panelLineFaint" />
            <rect x={-1.8} y={1 + (h - 3) * (1 - v) - 0.8} width={3.6} height={1.6} className="panelLine" fill="#a6c5f5" />
          </g>
        );
      })}
    </Cartridge>
  );
}

function DigitCart({ x, y, value }: { x: number; y: number; value: string }) {
  const w = 28, h = 12;
  return (
    <Cartridge x={x} y={y} w={w} h={h}>
      <text x={w / 2} y={h / 2 + 2.3} textAnchor="middle" style={{ fontSize: '6.5px', letterSpacing: '1.3px', fontFamily: 'var(--mono)', fill: '#ff6a3d', fontWeight: 700 }}>{value}</text>
    </Cartridge>
  );
}

// LIVE instruments
function useInstrumentTick(rate = 900) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT(n => n + 1), rate);
    return () => clearInterval(id);
  }, [rate]);
  return t;
}

// Continuous animation time in seconds since mount (rAF-driven, ~60fps).
// Used for smooth non-repeating visuals — combine with incommensurate
// frequencies (e.g. sin(t*1.1) + sin(t*1.73)) for chaotic motion.
function useAnimationTime() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      setT((performance.now() - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return t;
}

function LiveDial({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const t = useInstrumentTick(1400);
  const n = Math.sin(t * 1.61803) * 0.5 + Math.sin(t * 0.7) * 0.3 + Math.cos(t * 2.3) * 0.2;
  const angle = -Math.PI * 0.75 + (n * 0.5 + 0.5) * Math.PI * 1.5;
  const tx = cx + Math.cos(angle) * (r - 0.8);
  const ty = cy + Math.sin(angle) * (r - 0.8);
  const blink = (t + 7) % 11 === 0;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="rgba(4,10,20,0.75)" stroke="color-mix(in oklch, var(--accent-soft) 75%, #fff)" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = -Math.PI * 0.75 + (i / 7) * Math.PI * 1.5;
        return <line key={i} x1={cx + Math.cos(a) * (r - 0.3)} y1={cy + Math.sin(a) * (r - 0.3)} x2={cx + Math.cos(a) * (r - 1)} y2={cy + Math.sin(a) * (r - 1)} stroke="#6b89b8" strokeWidth={0.3} vectorEffect="non-scaling-stroke" />;
      })}
      <line x1={cx} y1={cy} x2={tx} y2={ty} stroke={blink ? '#ff6a3d' : '#a6c5f5'} strokeWidth={0.6} vectorEffect="non-scaling-stroke" style={{ transition: 'all .5s cubic-bezier(.4,1.6,.5,1)' }} />
      <circle cx={cx} cy={cy} r={0.5} fill="#a6c5f5" />
    </g>
  );
}

function LiveMiniSquare({ x, y, w, h, kind, seed }: { x: number; y: number; w: number; h: number; kind: 'bar' | 'dots' | 'text' | 'wave'; seed: number }) {
  const t = useInstrumentTick(900 + (seed * 37) % 700);
  const rng = mulberry32(seed + t);
  const fill = rng();
  const values = ['47', 'Ø3', '12', 'XA', '9F', '∆7', 'PX'];
  const v = values[Math.floor(rng() * values.length)];
  const barN = Math.max(6, Math.floor(w * 1.2));
  const wavePts: string[] = [];
  if (kind === 'wave') {
    for (let i = 0; i < barN; i++) {
      const px = x + 0.5 + (i / (barN - 1)) * (w - 1);
      const py = y + h / 2 + Math.sin(i * 0.8 + t * 1.3 + seed) * (h * 0.28);
      wavePts.push(`${px},${py.toFixed(2)}`);
    }
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="rgba(4,10,20,0.55)" stroke="#4a5d7a" strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
      {kind === 'bar' && <rect x={x + 0.4} y={y + 0.4} width={(w - 0.8) * fill} height={h - 0.8} fill={fill > 0.8 ? '#ff6a3d' : '#4de29a'} opacity={0.85} style={{ transition: 'width .4s' }} />}
      {kind === 'dots' && Array.from({ length: 3 }).map((_, i) => {
        const active = mulberry32(seed + t + i * 13)() > 0.4;
        return <circle key={i} cx={x + 1.2 + i * (w - 2.4) / 2} cy={y + h / 2} r={0.45} fill={active ? '#4de29a' : '#445'} />;
      })}
      {kind === 'text' && <text x={x + w / 2} y={y + h - 0.5} textAnchor="middle" style={{ fontSize: '1.8px', fontFamily: 'var(--mono)', fill: '#a6c5f5', letterSpacing: '0.4px' }}>{v}</text>}
      {kind === 'wave' && <polyline points={wavePts.join(' ')} fill="none" stroke="#6bd47a" strokeWidth={0.4} vectorEffect="non-scaling-stroke" />}
    </g>
  );
}

function LiveReadout({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const t = useInstrumentTick(800);
  const mode = Math.floor(t / 7) % 4;
  const rng = mulberry32(t + 1);
  const values = [
    `2604.${String(110 + (t % 90)).padStart(3, '0')}`,
    `ØX-${String(47 + (t * 3 % 900)).padStart(3, '0')}`,
    `Δ ${(rng() * 9.9).toFixed(2)}`,
    `T-${String(Math.floor(t * 1.6 % 60)).padStart(2, '0')}:${String(Math.floor(t * 13 % 60)).padStart(2, '0')}`,
  ];
  const v = values[mode];
  const hot = mode === 3 && (t % 7 === 0);
  const sparkN = 18;
  const pts: string[] = [];
  for (let i = 0; i < sparkN; i++) {
    const px = x + w - 22 + (i / (sparkN - 1)) * 20;
    const py = y + h * 0.65 + Math.sin(i * 0.9 + t * 0.4) * 1.2 + (rng() - 0.5) * 0.6;
    pts.push(`${px},${py.toFixed(2)}`);
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="rgba(4,10,20,0.7)" stroke="color-mix(in oklch, var(--accent-soft) 60%, #4a5d7a)" strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
      <text x={x + 2} y={y + h * 0.55 + 0.5} style={{ fontSize: '4.5px', fontFamily: 'var(--mono)', fill: hot ? '#ff6a3d' : '#ffb84d', fontWeight: 600, letterSpacing: '0.5px', transition: 'fill .2s' }}>{v}</text>
      <text x={x + 2} y={y + h - 1.2} style={{ fontSize: '1.8px', fontFamily: 'var(--mono)', fill: '#6b89b8', letterSpacing: '0.5px' }}>{['NAV', 'TLM', 'SYS', 'ETA'][mode]}</text>
      <polyline points={pts.join(' ')} fill="none" stroke="#4de29a" strokeWidth={0.4} vectorEffect="non-scaling-stroke" opacity={0.7} />
    </g>
  );
}

function LiveLedRow({ x, y, count, gap }: { x: number; y: number; count: number; gap: number }) {
  const t = useInstrumentTick(500);
  return (
    <g>
      {Array.from({ length: count }).map((_, i) => {
        const phase = i * 1.3;
        const on = (Math.sin((t * 0.5) + phase) > 0.2) || (t % 23 === 0);
        const colors = ['#4de29a', '#ffb84d', '#ff6a3d', '#a6c5f5'];
        const c = colors[i % colors.length];
        return <circle key={i} cx={x + i * gap} cy={y} r={0.85} fill={on ? c : '#1a2a40'} style={{ transition: 'fill .15s' }} />;
      })}
    </g>
  );
}

function LiveTicker({ x, y, textAnchor }: { x: number; y: number; textAnchor: 'start' | 'middle' | 'end' }) {
  const t = useInstrumentTick(700);
  const labels = ['T-07:42', 'CX-0419', '∆047.2°', '87.5%', 'OK·Ø', '2604'];
  const label = labels[t % labels.length];
  return (
    <text x={x} y={y} textAnchor={textAnchor} style={{ fontSize: '2.8px', fontFamily: 'var(--mono)', fill: '#a6c5f5', letterSpacing: '1.2px' }}>{label}</text>
  );
}

function LiveVertRect({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const t = useInstrumentTick(600);
  const rng = mulberry32(t);
  const level = 0.2 + rng() * 0.7;
  const alarm = rng() > 0.92;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="rgba(4,10,20,0.7)" stroke="#4a5d7a" strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
      <rect x={x + 1} y={y + h - (h - 2) * level - 1} width={w - 2} height={(h - 2) * level} fill={alarm ? '#ff6a3d' : '#4de29a'} opacity={0.85} style={{ transition: 'all .3s' }} />
      {Array.from({ length: 4 }).map((_, i) => (
        <line key={i} x1={x + w - 0.8} y1={y + 1.5 + i * ((h - 3) / 3)} x2={x + w - 0.2} y2={y + 1.5 + i * ((h - 3) / 3)} stroke="#6b89b8" strokeWidth={0.2} vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  );
}

function LiveCircle({ cx, cy, r, color, rate }: { cx: number; cy: number; r: number; color: string; rate: number }) {
  const t = useInstrumentTick(Math.round(1000 / rate));
  const rng = mulberry32(t);
  const on = rng() > 0.35;
  const hot = rng() > 0.9;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="rgba(4,10,20,0.65)" stroke="color-mix(in oklch, var(--accent-soft) 60%, #4a5d7a)" strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
      <circle cx={cx} cy={cy} r={r * 0.4} fill={on ? (hot ? '#ff6a3d' : color) : '#1a2a40'} style={{ transition: 'fill .15s' }} />
      {on && <circle cx={cx} cy={cy} r={r * 0.7} fill="none" stroke={color} strokeWidth={0.2} opacity={0.4} vectorEffect="non-scaling-stroke" />}
    </g>
  );
}

// ============================================================
// New top-pod instruments — continuous, non-repeating visuals.
// All driven by useAnimationTime with incommensurate frequencies
// so the combined motion does not cycle within any visible span.
// ============================================================

// Plasma coil — 3 tilted orbit ellipses rotating at different speeds,
// a wandering "lightning" polyline, and a breathing core.
function PlasmaCoil({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const t = useAnimationTime();
  const rings = [
    { radius: r * 0.86, rotSpeed: 40,  tiltSpeed: 0.61, hue: 190, phase: 0 },
    { radius: r * 0.62, rotSpeed: 72,  tiltSpeed: 1.03, hue: 210, phase: 1.7 },
    { radius: r * 0.38, rotSpeed: 120, tiltSpeed: 1.57, hue: 165, phase: 3.3 },
  ];
  // Lightning bolt — irregular polyline, reseeded a few times per second
  // (floor of t makes it change discretely, but within short windows so it
  // reads as continuous chaos rather than a cycling loop).
  const boltSeed = Math.floor(t * 6);
  const rng = mulberry32(boltSeed);
  const N = 10;
  const bolt: string[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2 + t * 0.45;
    const rad = r * (0.15 + rng() * 0.55);
    bolt.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  const coreR = 0.6 + Math.abs(Math.sin(t * 3.2)) * 0.5;
  const haloR = r * 0.22 + Math.sin(t * 1.8) * r * 0.1;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="rgba(4,10,20,0.82)" stroke="color-mix(in oklch, var(--accent-soft) 80%, #fff)" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
      <circle cx={cx} cy={cy} r={r - 1} fill="none" stroke="#4a5d7a" strokeWidth={0.25} vectorEffect="non-scaling-stroke" opacity={0.6} />
      {rings.map((ring, i) => {
        const tiltAbs = Math.abs(Math.sin(t * ring.tiltSpeed + ring.phase));
        const ry = ring.radius * (0.18 + tiltAbs * 0.82);
        const rot = (t * ring.rotSpeed + ring.phase * 30) % 360;
        return (
          <ellipse
            key={i}
            cx={cx}
            cy={cy}
            rx={ring.radius}
            ry={ry}
            fill="none"
            stroke={`hsla(${ring.hue}, 85%, ${68 + i * 4}%, ${0.55 + tiltAbs * 0.35})`}
            strokeWidth={0.5}
            vectorEffect="non-scaling-stroke"
            transform={`rotate(${rot.toFixed(2)} ${cx} ${cy})`}
          />
        );
      })}
      <polyline
        points={bolt.join(' ')}
        fill="none"
        stroke="#dfeaff"
        strokeWidth={0.35}
        opacity={0.55 + Math.sin(t * 11) * 0.25}
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={cx} cy={cy} r={haloR} fill="none" stroke="#a6c5f5" strokeWidth={0.3} opacity={0.5} vectorEffect="non-scaling-stroke" />
      <circle cx={cx} cy={cy} r={coreR} fill="#fff" />
      <circle cx={cx} cy={cy} r={coreR * 2.2} fill="#a6c5f5" opacity={0.35} />
    </g>
  );
}

// Plasma coil base plate — a small rectangular caption bar sitting under
// the dial with a shifting hex + unit label.
function PlasmaBase({ cx, y, w, h }: { cx: number; y: number; w: number; h: number }) {
  const t = useAnimationTime();
  const seed = Math.floor(t * 1.3);
  const rng = mulberry32(seed);
  const hex = Math.floor(rng() * 0xFFF).toString(16).toUpperCase().padStart(3, '0');
  return (
    <g>
      <rect x={cx - w / 2} y={y} width={w} height={h} fill="rgba(4,10,20,0.85)" stroke="color-mix(in oklch, var(--accent-soft) 70%, #fff)" strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
      <text x={cx} y={y + h - 0.5} textAnchor="middle" style={{ fontSize: '1.9px', fontFamily: 'var(--mono)', fill: '#a6c5f5', letterSpacing: '0.6px' }}>Ø{hex}</text>
    </g>
  );
}

// Data stream readout — wide rectangle with several scrolling lines:
//   top: a multi-column hex dump drifting left at varying speed
//   mid: a big headline value that flips modes every few seconds
//   bottom: a live waveform accumulated over time
function DataStream({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const t = useAnimationTime();
  // Hex columns
  const cols = 6;
  const colSeed = Math.floor(t * 4);
  const rng = mulberry32(colSeed);
  const hexes = Array.from({ length: cols }).map(() =>
    Math.floor(rng() * 0xFFFF).toString(16).toUpperCase().padStart(4, '0')
  );
  // Headline value — cycles through modes on a slow schedule
  const modeIdx = Math.floor(t / 2.3) % 4;
  const headlines = [
    `2604.${String(110 + Math.floor(t * 2) % 120).padStart(3, '0')}`,
    `ØX-${(Math.abs(Math.sin(t * 0.9)) * 999).toFixed(0).padStart(3, '0')}`,
    `Δ ${(Math.sin(t * 0.41) * 4.9 + 5).toFixed(2)}`,
    `T-${String(Math.floor(t * 0.6) % 60).padStart(2, '0')}:${String(Math.floor(t * 17) % 60).padStart(2, '0')}`,
  ];
  const label = ['NAV', 'TLM', 'SYS', 'ETA'][modeIdx];
  // Waveform — phase-shifted summed sines (non-repeating)
  const wN = 48;
  const wave: string[] = [];
  const waveY = y + h - 1.8;
  const waveH = h * 0.28;
  for (let i = 0; i < wN; i++) {
    const px = x + 1 + (i / (wN - 1)) * (w - 2);
    const u = i * 0.35;
    const py = waveY - (
      Math.sin(u + t * 2.1) * 0.5 +
      Math.sin(u * 0.7 + t * 1.3) * 0.3 +
      Math.sin(u * 1.71 + t * 0.87) * 0.2
    ) * waveH;
    wave.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }
  const hot = modeIdx === 3 && Math.sin(t * 9) > 0.85;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="rgba(4,10,20,0.85)" stroke="color-mix(in oklch, var(--accent-soft) 75%, #fff)" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
      <rect x={x} y={y} width={w} height={h} fill="url(#dataStreamGrad)" opacity={0.35} />
      {/* Hex column strip along top */}
      <g clipPath={`inset(0 0 0 0)`}>
        {hexes.map((hx, i) => (
          <text
            key={i}
            x={x + 2 + i * ((w - 4) / cols) + Math.sin(t * 1.3 + i) * 0.5}
            y={y + 2.6}
            style={{ fontSize: '1.8px', fontFamily: 'var(--mono)', fill: '#6bd47a', letterSpacing: '0.3px', opacity: 0.75 }}
          >
            {hx}
          </text>
        ))}
      </g>
      {/* Headline */}
      <text
        x={x + 3}
        y={y + h * 0.56 + 1.2}
        style={{
          fontSize: '4.5px',
          fontFamily: 'var(--mono)',
          fill: hot ? '#ff6a3d' : '#ffb84d',
          fontWeight: 600,
          letterSpacing: '0.8px',
          transition: 'fill .15s',
        }}
      >
        {headlines[modeIdx]}
      </text>
      <text x={x + w - 2} y={y + h * 0.56 + 1.2} textAnchor="end" style={{ fontSize: '2px', fontFamily: 'var(--mono)', fill: '#6b89b8', letterSpacing: '0.5px' }}>
        {label}
      </text>
      {/* Waveform at bottom */}
      <polyline points={wave.join(' ')} fill="none" stroke="#4de29a" strokeWidth={0.4} opacity={0.8} vectorEffect="non-scaling-stroke" />
      {/* Scan bar sweeping across */}
      <rect
        x={x + ((t * 18) % (w + 4)) - 2}
        y={y + 0.5}
        width={2}
        height={h - 1}
        fill="url(#dataStreamScan)"
        opacity={0.4}
      />
    </g>
  );
}

// Three small indicator squares under the data stream, each animated
// independently with its own frequency.
function DataStreamIndicators({ x, y, size }: { x: number; y: number; size: number }) {
  const t = useAnimationTime();
  const cells = [
    { phase: 0,    freq: 1.7, color: '#4de29a' },
    { phase: 1.1,  freq: 2.3, color: '#ffb84d' },
    { phase: 2.4,  freq: 3.1, color: '#a6c5f5' },
  ];
  return (
    <g>
      {cells.map((c, i) => {
        const lit = Math.sin(t * c.freq + c.phase) > 0.1;
        return (
          <g key={i} transform={`translate(${x + i * (size + 0.8)} ${y})`}>
            <rect x={0} y={0} width={size} height={size} fill="rgba(4,10,20,0.85)" stroke="#4a5d7a" strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
            <rect x={0.4} y={0.4} width={size - 0.8} height={size - 0.8} fill={lit ? c.color : '#1a2a40'} opacity={lit ? 0.9 : 0.4} style={{ transition: 'fill .1s, opacity .1s' }} />
          </g>
        );
      })}
    </g>
  );
}

// Glitching caption — small text beneath the squares that flips chars.
function GlitchCaption({ x, y, base }: { x: number; y: number; base: string }) {
  const t = useAnimationTime();
  const seed = Math.floor(t * 3.7);
  const rng = mulberry32(seed);
  const chars = base.split('').map(ch => {
    if (ch === ' ' || rng() > 0.08) return ch;
    const pool = '░▓▒░+·∆ØXA3F7';
    return pool[Math.floor(rng() * pool.length)];
  }).join('');
  return (
    <text x={x} y={y} style={{ fontSize: '2.2px', fontFamily: 'var(--mono)', fill: '#a6c5f5', letterSpacing: '0.6px', opacity: 0.75 }}>
      {chars}
    </text>
  );
}

// Signal bar — vertical LED meter with Perlin-ish noise-driven level.
// Ten tall cells; each cell lights up based on the current level plus a
// small per-cell jitter so neighbors flicker against each other.
function SignalBar({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const t = useAnimationTime();
  // Composite level from three sines → aperiodic
  const lvl = 0.5 +
    Math.sin(t * 0.9) * 0.22 +
    Math.sin(t * 2.13 + 1.1) * 0.15 +
    Math.sin(t * 5.7 + 2.3) * 0.08;
  const level = Math.max(0.05, Math.min(0.98, lvl));
  const cells = 10;
  const cellH = (h - 2) / cells;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="rgba(4,10,20,0.85)" stroke="color-mix(in oklch, var(--accent-soft) 70%, #fff)" strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
      {Array.from({ length: cells }).map((_, i) => {
        const cellLevel = 1 - i / cells; // 1 at bottom → 0 at top
        const jitter = Math.sin(t * (3 + i * 0.7) + i * 1.3) * 0.04;
        const lit = level + jitter > cellLevel;
        const hot = i < 2;
        const warn = i < 4;
        const color = hot ? '#ff6a3d' : warn ? '#ffb84d' : '#4de29a';
        return (
          <rect
            key={i}
            x={x + 0.6}
            y={y + 1 + i * cellH}
            width={w - 1.2}
            height={cellH - 0.3}
            fill={lit ? color : '#1a2a40'}
            opacity={lit ? 0.95 : 0.35}
            style={{ transition: 'fill .08s, opacity .08s' }}
          />
        );
      })}
    </g>
  );
}

// Vortex dial — circular instrument with a spinning radial, orbiting
// particles, and pulsing concentric rings.
function VortexDial({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const t = useAnimationTime();
  const radialAngle = t * 180;
  const particles = Array.from({ length: 5 }).map((_, i) => {
    const phase = i * 1.256;
    const orbit = r * (0.5 + i * 0.1);
    const speed = 0.9 + i * 0.37;
    const a = t * speed + phase;
    return {
      x: cx + Math.cos(a) * orbit,
      y: cy + Math.sin(a) * orbit * 0.95,
      size: 0.35 + Math.sin(t * (2 + i) + phase) * 0.15,
    };
  });
  const pulse = 0.5 + Math.sin(t * 2.1) * 0.5;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="rgba(4,10,20,0.85)" stroke="color-mix(in oklch, var(--accent-soft) 75%, #fff)" strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
      <circle cx={cx} cy={cy} r={r * 0.75} fill="none" stroke="#4a5d7a" strokeWidth={0.25} vectorEffect="non-scaling-stroke" opacity={0.7} />
      <circle cx={cx} cy={cy} r={r * 0.45 + pulse * 0.35} fill="none" stroke="#a6c5f5" strokeWidth={0.3} opacity={0.3 + pulse * 0.4} vectorEffect="non-scaling-stroke" />
      {/* Spinning radial with trail */}
      <g transform={`rotate(${radialAngle.toFixed(2)} ${cx} ${cy})`}>
        <defs>
          <linearGradient id={`radialGrad-${cx}-${cy}`} x1="0" x2="1" y1="0.5" y2="0.5">
            <stop offset="0%" stopColor="#a6c5f5" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <rect
          x={cx}
          y={cy - 0.25}
          width={r * 0.92}
          height={0.5}
          fill={`url(#radialGrad-${cx}-${cy})`}
        />
      </g>
      {particles.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.size} fill="#a6c5f5" opacity={0.9} />
      ))}
      <circle cx={cx} cy={cy} r={0.5} fill="#fff" />
    </g>
  );
}

// Mini orbit — small circular indicator with one counter-rotating dot
// and a slow breathing halo. Paired with VortexDial for visual contrast.
function MiniOrbit({ cx, cy, r, color = '#4de29a' }: { cx: number; cy: number; r: number; color?: string }) {
  const t = useAnimationTime();
  const dotA = -t * 2.1;
  const dotX = cx + Math.cos(dotA) * r * 0.58;
  const dotY = cy + Math.sin(dotA) * r * 0.58;
  const blink = Math.sin(t * 5.3) > 0.6;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="rgba(4,10,20,0.85)" stroke="color-mix(in oklch, var(--accent-soft) 65%, #fff)" strokeWidth={0.35} vectorEffect="non-scaling-stroke" />
      <circle cx={cx} cy={cy} r={r * 0.55} fill="none" stroke="#4a5d7a" strokeWidth={0.25} strokeDasharray="0.8 0.6" vectorEffect="non-scaling-stroke" opacity={0.6} />
      <circle cx={cx} cy={cy} r={0.35} fill={blink ? '#ff6a3d' : color} />
      <circle cx={dotX} cy={dotY} r={0.55} fill={color} />
    </g>
  );
}

// Twin sliders — two parallel vertical tracks with pucks that drift
// independently following non-commensurate sinusoids.
function TwinSliders({ x, y, h, gap = 2.4 }: { x: number; y: number; h: number; gap?: number }) {
  const t = useAnimationTime();
  const lvl1 = 0.5 + Math.sin(t * 0.73) * 0.35 + Math.sin(t * 1.91) * 0.1;
  const lvl2 = 0.5 + Math.sin(t * 0.53 + 1.2) * 0.4 + Math.cos(t * 2.11) * 0.08;
  const clamp = (v: number) => Math.max(0.05, Math.min(0.95, v));
  const a = clamp(lvl1);
  const b = clamp(lvl2);
  return (
    <g>
      {[a, b].map((v, i) => (
        <g key={i} transform={`translate(${x + i * gap} ${y})`}>
          <line x1={0} y1={0} x2={0} y2={h} stroke="color-mix(in oklch, var(--accent-soft) 65%, #fff)" strokeWidth={0.35} vectorEffect="non-scaling-stroke" opacity={0.75} />
          <line x1={-0.8} y1={0} x2={0.8} y2={0} stroke="#4a5d7a" strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
          <line x1={-0.8} y1={h} x2={0.8} y2={h} stroke="#4a5d7a" strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
          <rect x={-1.1} y={h * (1 - v) - 0.55} width={2.2} height={1.1} fill={i === 0 ? '#a6c5f5' : '#4de29a'} stroke="#fff" strokeWidth={0.2} vectorEffect="non-scaling-stroke" opacity={0.95} style={{ transition: 'y .2s' }} />
        </g>
      ))}
    </g>
  );
}

// ------------ ShipInteriorPanel — new hull + new instruments ------------
// Hull profile matches the reference mockup:
//   flat wings at UPPER_Y=2, drop diagonally to pod floor at POD_Y=34,
//   pod runs flat across the middle, rises diagonally to a narrow SHELF
//   on the right (at STEP_Y=22), then diagonally up to the right wing.
function ShipInteriorPanel() {
  // Original 3-tier hull profile: flat wings (y=12) → shallow left step
  // (y=24) → deep main pod (y=34) → shallow right step (y=24) → flat
  // right wing (y=12). Upper hull edge at y=2.
  const UPPER_Y = 2;
  const LOWER_Y = 12;      // wing bottom line
  const STEP_Y  = 24;      // shallow step floor (both sides)
  const POD_Y   = 34;      // deep main pod floor

  const upperPath = `M -4 ${UPPER_Y} L 1210 ${UPPER_Y}`;

  const lowerPath = [
    `M -4 ${LOWER_Y}`,
    `L 380 ${LOWER_Y}`,       // left wing ends
    `L 392 ${STEP_Y}`,        // diagonal into shallow left step
    `L 470 ${STEP_Y}`,        // shallow left step floor
    `L 482 ${POD_Y}`,         // diagonal into deep pod
    `L 700 ${POD_Y}`,         // deep pod floor
    `L 712 ${STEP_Y}`,        // diagonal rise to shallow right step
    `L 750 ${STEP_Y}`,        // shallow right step floor
    `L 762 ${LOWER_Y}`,       // diagonal rise to right wing
    `L 1210 ${LOWER_Y}`,
  ].join(' ');

  const hullFill = [
    `M -4 0`, `L 1210 0`,
    `L 1210 ${LOWER_Y}`,
    `L 762 ${LOWER_Y}`, `L 750 ${STEP_Y}`,
    `L 712 ${STEP_Y}`, `L 700 ${POD_Y}`,
    `L 482 ${POD_Y}`, `L 470 ${STEP_Y}`,
    `L 392 ${STEP_Y}`, `L 380 ${LOWER_Y}`,
    `L -4 ${LOWER_Y}`, `Z`,
  ].join(' ');

  // Dense rivet pattern — matches the old version along both wings.
  const wingRivets = [
    30, 70, 110, 150, 190, 230, 270, 320,
    800, 840, 880, 920, 960, 1000, 1040, 1080, 1120, 1160,
  ];
  // Panel-seam ticks between rivet groups.
  const seams = [95, 215, 345, 825, 865, 905, 945, 985, 1025, 1065, 1105, 1145];
  // Shoulder rivets at every kink in the hull profile.
  const shoulders: Array<[number, number]> = [
    [382, LOWER_Y - 0.5], [390, STEP_Y + 0.5],
    [468, STEP_Y - 0.5],  [484, POD_Y + 0.5],
    [698, POD_Y + 0.5],   [714, STEP_Y - 0.5],
    [748, STEP_Y + 0.5],  [764, LOWER_Y - 0.5],
  ];

  const rivetColor   = 'color-mix(in oklch, var(--accent-soft) 80%, #fff)';
  const outlineColor = 'color-mix(in oklch, var(--accent-soft) 90%, #fff)';

  return (
    <div className="shipPanel" aria-label="Ship bridge hull with central instrument pod">
      <svg viewBox="0 0 1200 38" preserveAspectRatio="none">
        <defs>
          <linearGradient id="dataStreamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a2942" stopOpacity="0" />
            <stop offset="100%" stopColor="#0d1828" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="dataStreamScan" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#a6c5f5" stopOpacity="0" />
            <stop offset="50%" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#a6c5f5" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Dark blue-grey hull plate */}
        <path d={hullFill} fill="#1a2942" />

        {/* Upper hull line — continuous across the full width */}
        <path d={upperPath} stroke={outlineColor} strokeWidth={1.2} fill="none" vectorEffect="non-scaling-stroke" />

        {/* Lower hull outline — steps into shallow + deep pod + steps back up */}
        <path d={lowerPath} stroke={outlineColor} strokeWidth={1.4} fill="none" vectorEffect="non-scaling-stroke" />

        {/* Panel-seam ticks across the wing plate */}
        {seams.map(x => (
          <line key={`sm-${x}`} x1={x} y1={UPPER_Y + 1.2} x2={x} y2={LOWER_Y - 1.2}
                stroke={outlineColor} strokeWidth={0.35} opacity={0.4} vectorEffect="non-scaling-stroke" />
        ))}

        {/* Wing rivets — dense pattern, dark centre + light ring */}
        {wingRivets.map(x => (
          <circle key={`rv-${x}`} cx={x} cy={(UPPER_Y + LOWER_Y) / 2} r={1}
                  fill="#0d1828" stroke={rivetColor} strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
        ))}

        {/* Shoulder rivets at every hull kink */}
        {shoulders.map(([rx, ry], i) => (
          <circle key={`sh-${i}`} cx={rx} cy={ry} r={0.7}
                  fill="#0d1828" stroke={rivetColor} strokeWidth={0.25} vectorEffect="non-scaling-stroke" />
        ))}

        {/* ============ SHALLOW LEFT STEP (x=392..470, y=12..24) ============ */}
        {/* Small vortex dial + stacked mini indicators to its right */}
        <VortexDial cx={409} cy={18} r={4.2} />
        <DataStreamIndicators x={423} y={14.5} size={2.4} />
        <GlitchCaption x={424} y={22.5} base="CX·08" />

        {/* Seam divider between left step and deep pod */}
        <line x1={476} y1={STEP_Y + 1} x2={476} y2={POD_Y - 1}
              className="panelLineFaint" strokeWidth={0.5} opacity={0.6} vectorEffect="non-scaling-stroke" />

        {/* ============ DEEP MAIN POD (x=482..700, y=12..34) ============ */}
        {/* Plasma coil — focal dial on the left side of the pod */}
        <PlasmaCoil cx={500} cy={23} r={9} />
        <PlasmaBase cx={500} y={31.8} w={15} h={2} />

        {/* Data stream readout — centre-left, spanning the pod */}
        <DataStream x={520} y={14} w={108} h={9} />
        <GlitchCaption x={522} y={27.6} base="CALYX.OP.7 OK" />

        {/* Tall skinny divider separating data cluster from right cluster */}
        <line x1={634} y1={POD_Y - 20} x2={634} y2={POD_Y - 1}
              className="panelLineFaint" strokeWidth={0.4} opacity={0.5} vectorEffect="non-scaling-stroke" />

        {/* Signal bar — thin vertical LED meter */}
        <SignalBar x={640} y={14} w={4} h={18} />

        {/* Vortex dial + mini orbit stack */}
        <VortexDial cx={656} cy={18} r={4.4} />
        <MiniOrbit cx={656} cy={29} r={3} color="#4de29a" />

        {/* Twin sliders — parallel vertical tracks */}
        <TwinSliders x={672} y={14} h={18} gap={3.6} />

        {/* ============ SHALLOW RIGHT STEP (x=712..750, y=12..24) ============ */}
        <DataStreamIndicators x={717} y={14.5} size={2.4} />
        <GlitchCaption x={718} y={22.5} base="KEEL·04" />
      </svg>
    </div>
  );
}

// ------------ Viewport ------------
function Reticle() {
  return (
    <svg className="reticle" viewBox="-100 -100 200 200" aria-hidden>
      <circle r="70" fill="none" stroke="currentColor" strokeWidth=".5" strokeDasharray="2 4" />
      <circle r="40" fill="none" stroke="currentColor" strokeWidth=".5" />
      <line x1="-90" y1="0" x2="-50" y2="0" stroke="currentColor" strokeWidth=".6" />
      <line x1="50" y1="0" x2="90" y2="0" stroke="currentColor" strokeWidth=".6" />
      <line x1="0" y1="-90" x2="0" y2="-50" stroke="currentColor" strokeWidth=".6" />
      <line x1="0" y1="50" x2="0" y2="90" stroke="currentColor" strokeWidth=".6" />
      <circle r="2" fill="currentColor" />
    </svg>
  );
}
function HorizonGrid() {
  return (
    <svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYEnd slice" aria-hidden
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '55%', color: 'color-mix(in oklch, var(--accent-soft) 60%, #8fb3ea)', opacity: .7 }}>
      <defs>
        <linearGradient id="hfade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
          <stop offset="100%" stopColor="currentColor" stopOpacity=".55" />
        </linearGradient>
      </defs>
      <g stroke="url(#hfade)" strokeWidth=".6" fill="none">
        <line x1="0" y1="380" x2="1000" y2="380" />
        <line x1="0" y1="410" x2="1000" y2="410" />
        <line x1="0" y1="445" x2="1000" y2="445" />
        <line x1="0" y1="485" x2="1000" y2="485" />
        <line x1="500" y1="360" x2="-300" y2="520" />
        <line x1="500" y1="360" x2="150" y2="520" />
        <line x1="500" y1="360" x2="400" y2="520" />
        <line x1="500" y1="360" x2="600" y2="520" />
        <line x1="500" y1="360" x2="850" y2="520" />
        <line x1="500" y1="360" x2="1300" y2="520" />
      </g>
    </svg>
  );
}
type Position = 'tl' | 'tr' | 'bl';
function HudChip({ position, title, rows, extra }: { position: Position; title: string; rows: ReadonlyArray<[string, string]>; extra?: ReactNode }) {
  return (
    <div className={`hud ${position}`}>
      <div className="hudTitle">{title}</div>
      {extra}
      {rows.map(([k, v]) => <div key={k} className="kv"><span>{k}</span><b>{v}</b></div>)}
    </div>
  );
}
function Viewport() {
  const { tweaks } = useTweaks();
  return (
    <main className="viewport">
      <span className="vCorner tl" /><span className="vCorner tr" />
      <span className="vCorner bl" /><span className="vCorner br" />
      <StarfieldCanvas />
      <HorizonGrid />
      {tweaks.reticle === 'on' && <Reticle />}
      <HudChip position="tl" title="FORWARD SCAN"
        rows={[['BEARING', '047.2°'], ['VELOCITY', '0.12 c'], ['DRIFT', '+00.04']]} />
      <HudChip position="tr" title="CONTACTS"
        rows={[['ALLIED', '14'], ['NEUTRAL', '02'], ['UNKNOWN', '00']]} />
      <HudChip position="bl" title="HULL INTEGRITY"
        rows={[['AVG', '87.5%']]}
        extra={<div className="bars">{[92, 88, 96, 78, 91, 84, 99, 72].map((v, i) => (
          <span key={i} style={{ ['--v' as string]: `${v}%` } as React.CSSProperties} />
        ))}</div>} />
      <div className="vcenter">
        <div className="vcLabel">WELCOME ABOARD</div>
        <div className="vcTitle">CALYX COMMAND</div>
        <div className="vcSub">The bridge is yours.</div>
        <div className="vcActions">
          <button className="btn primary">OPEN MISSION</button>
          <button className="btn">PLACE ORDER</button>
          <button className="btn">HAIL COMMAND</button>
        </div>
      </div>
    </main>
  );
}

// ------------ Rail ------------
function MissionCard() {
  return (
    <div className="card">
      <div className="cardTop">
        <span className="tag">ACTIVE</span>
        <span className="mono">T-07:42:11</span>
      </div>
      <div className="cardTitle">Resupply · Sector Ø7</div>
      <div className="progRow">
        <span className="prog"><span style={{ width: '62%' }} /></span>
        <span className="mono small">62%</span>
      </div>
      <div className="cardMeta"><span>6 CRATES</span><span>·</span><span>2 STOPS</span><span>·</span><span>ETA 19:40</span></div>
    </div>
  );
}
interface SysRow { name: string; status: string; warn?: boolean; }
const SYS: readonly SysRow[] = [
  { name: 'Navigation', status: 'OK' },
  { name: 'Life Support', status: 'OK' },
  { name: 'Coolant Loop B', status: '87%', warn: true },
  { name: 'Comms Array', status: 'OK' },
  { name: 'Shields', status: 'OK' },
  { name: 'Cargo Seal', status: 'OK' },
];
function SystemsList() {
  return (
    <ul className="sysList">
      {SYS.map(r => (
        <li key={r.name}>
          <span className={`marker ${r.warn ? 'warn' : ''}`} />
          <span>{r.name}</span><span className="mono">{r.status}</span>
        </li>
      ))}
    </ul>
  );
}
interface FeedItem { time: string; tag: string; body: string; }
const FEED: readonly FeedItem[] = [
  { time: '08:14', tag: 'QUOTE', body: 'Orion Freight — 4 pallets, FOB Houston' },
  { time: '08:02', tag: 'APPROVAL', body: 'Artwork · CX-PKG-221 ready for captain sign-off' },
  { time: '07:48', tag: 'TELEMETRY', body: 'Delivery CX-DEL-1039 cleared customs' },
];
function IncomingFeed() {
  return (
    <ul className="feed">
      {FEED.map(i => (
        <li key={i.time + i.tag}>
          <div className="feedMeta"><span className="mono">{i.time}</span><span className="feedTag">{i.tag}</span></div>
          <div className="feedBody">{i.body}</div>
        </li>
      ))}
    </ul>
  );
}
function Compass() {
  const ticks: React.ReactElement[] = [];
  for (let a = 0; a < 360; a += 15) {
    const rad = (a - 90) * Math.PI / 180;
    const r1 = 52, r2 = a % 45 === 0 ? 47 : 50;
    ticks.push(<line key={a}
      x1={Math.cos(rad) * r1} y1={Math.sin(rad) * r1}
      x2={Math.cos(rad) * r2} y2={Math.sin(rad) * r2}
      stroke="currentColor" strokeWidth={a % 45 === 0 ? 0.8 : 0.4}
      opacity={a % 45 === 0 ? 0.9 : 0.5} />);
  }
  return (
    <div className="compass">
      <svg viewBox="-60 -60 120 120" className="compassSvg">
        <circle r="55" fill="none" stroke="currentColor" strokeWidth=".6" />
        <circle r="40" fill="none" stroke="currentColor" strokeWidth=".4" strokeDasharray="1 3" />
        <g>{ticks}</g>
        <path d="M0,-40 L5,0 L0,8 L-5,0 Z" fill="currentColor" className="needle" />
        <text x="0" y="-43" textAnchor="middle" fontSize="7" fill="currentColor">N</text>
        <text x="43" y="2" textAnchor="middle" fontSize="7" fill="currentColor">E</text>
        <text x="0" y="48" textAnchor="middle" fontSize="7" fill="currentColor">S</text>
        <text x="-43" y="2" textAnchor="middle" fontSize="7" fill="currentColor">W</text>
      </svg>
      <div className="pos">
        <div><span>LAT</span><b className="mono">29.7604°N</b></div>
        <div><span>LON</span><b className="mono">95.3698°W</b></div>
        <div><span>ALT</span><b className="mono">00,042 FT</b></div>
      </div>
    </div>
  );
}
function RailSection({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
  return (
    <div className="rnSection">
      <div className="rnHead">
        <span className="rnTitle">{title}</span>
        {meta && <span className="rnMeta">{meta}</span>}
      </div>
      {children}
    </div>
  );
}
function RightRail() {
  const { replayIntro } = useTweaks();
  return (
    <aside className="rightnav">
      <RailSection title="MISSION PANEL" meta="A-042"><MissionCard /></RailSection>
      <RailSection title="QUICK SYSTEMS" meta="+"><SystemsList /></RailSection>
      <RailSection title="INCOMING" meta="03"><IncomingFeed /></RailSection>
      <RailSection title="POSITION"><Compass /></RailSection>
      <div className="rnFooter">
        <button className="railBtn" onClick={replayIntro}>REPLAY INTRO</button>
      </div>
    </aside>
  );
}

// ------------ ShipFooter ------------
function ShipFooter() {
  const KEEL_Y = 26;
  const INNER_Y = 36;
  const POD_TOP = 4;
  const upperPath = [
    `M -4 ${KEEL_Y}`,
    `L 400 ${KEEL_Y}`,
    `C 428 ${KEEL_Y} 436 ${POD_TOP} 464 ${POD_TOP}`,
    `L 736 ${POD_TOP}`,
    `C 764 ${POD_TOP} 772 ${KEEL_Y} 800 ${KEEL_Y}`,
    `L 1210 ${KEEL_Y}`,
  ].join(' ');
  const floorPath = `M -4 ${INNER_Y} L 1210 ${INNER_Y}`;
  const hullFill = [
    `M -4 38`, `L 1210 38`, `L 1210 ${KEEL_Y}`, `L 800 ${KEEL_Y}`,
    `C 772 ${KEEL_Y} 764 ${POD_TOP} 736 ${POD_TOP}`,
    `L 464 ${POD_TOP}`,
    `C 436 ${POD_TOP} 428 ${KEEL_Y} 400 ${KEEL_Y}`,
    `L -4 ${KEEL_Y}`, `Z`,
  ].join(' ');
  return (
    <footer className="shipFoot" aria-label="Hull readout">
      <svg viewBox="0 0 1200 38" preserveAspectRatio="none">
        <path d={hullFill} fill="#1a2942" />
        <path d={upperPath} stroke="color-mix(in oklch, var(--accent-soft) 90%, #fff)" strokeWidth={1.4} fill="none" vectorEffect="non-scaling-stroke" />
        <path d={floorPath} stroke="color-mix(in oklch, var(--accent-soft) 90%, #fff)" strokeWidth={1.2} fill="none" vectorEffect="non-scaling-stroke" />
        {[30, 70, 110, 150, 190, 230, 270, 310, 350, 390, 810, 850, 890, 930, 970, 1010, 1050, 1090, 1130, 1170].map((x, i) => (
          <circle key={`fbolt-${i}`} cx={x} cy={(KEEL_Y + INNER_Y) / 2} r={1} fill="#0d1828" stroke="color-mix(in oklch, var(--accent-soft) 80%, #fff)" strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
        ))}
        {[[402, KEEL_Y - 0.5], [462, POD_TOP + 0.5], [738, POD_TOP + 0.5], [798, KEEL_Y - 0.5]].map(([rx, ry], i) => (
          <circle key={`fshoulder-${i}`} cx={rx} cy={ry} r={0.7} fill="#0d1828" stroke="color-mix(in oklch, var(--accent-soft) 70%, #fff)" strokeWidth={0.25} vectorEffect="non-scaling-stroke" />
        ))}
        {/* ==== FOOTER POD INSTRUMENTS ==== */}
        {/* Keel radar — kept (already dynamic) */}
        <RadarCart x={478} y={POD_TOP} />
        {/* NEW: Twin sliders replace the static slider cart */}
        <TwinSliders x={502} y={POD_TOP + 2} h={18} gap={3.4} />
        {/* Digit readout + LED bar — kept */}
        <DigitCart x={528} y={POD_TOP} value="047.2°" />
        <LedBarCart x={532} y={POD_TOP + 14} seed={241} />
        {/* NEW: Glitching caption replaces the static KEEL.04 label */}
        <GlitchCaption x={568} y={POD_TOP + 18} base="KEEL·04" />
        {/* Seam divider */}
        <line x1={598} y1={POD_TOP + 2} x2={598} y2={KEEL_Y - 2} className="panelLineFaint" strokeWidth={0.6} opacity={0.55} vectorEffect="non-scaling-stroke" />
        {/* Oscilloscope — clipped to its cartridge (wave no longer drifts out) */}
        <OscilloscopeCart x={608} y={POD_TOP} />
        {/* NEW: Vortex dial sits below the oscilloscope — matches where the
            old DialKnobCart's dial was centred (y = POD_TOP + 16 ≈ 20) */}
        <VortexDial cx={618} cy={POD_TOP + 16} r={4.5} />
        {/* NEW: Mini-orbit pair replaces the stacked static circles */}
        <MiniOrbit cx={660} cy={POD_TOP + 4} r={2.8} color="#ff6a3d" />
        <MiniOrbit cx={660} cy={POD_TOP + 14} r={2.8} color="#a6c5f5" />
        {/* NEW: Thin signal bar between the mini orbits and the digit readout */}
        <SignalBar x={668} y={POD_TOP + 1} w={3.5} h={20} />
        <DigitCart x={676} y={POD_TOP} value="CX-0419" />
        {/* Small glitch caption on the right of the pod (replaces the
            overflowing DataStream that pushed past the pod boundary) */}
        <GlitchCaption x={708} y={POD_TOP + 6} base="TLM·ØK" />
        <text className="panelText" x={1180} y={INNER_Y - 1.5} textAnchor="end" style={{ fontSize: '2.6px', letterSpacing: '1.4px', opacity: .5 }}>CALYX v0.1.0 · BUILD 240419</text>
      </svg>
    </footer>
  );
}

// ------------ CommandDeck ------------
function CommandDeck({ visible }: { visible: boolean }) {
  const [view, setView] = useState<NavView>('dashboard');
  const [compact, setCompact] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = deckRef.current; if (!el) return;
    const ro = new ResizeObserver(es => {
      const w = es[0].contentRect.width;
      setCompact(w < 1100);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={deckRef} className={`deck ${visible ? 'in' : ''}`}>
      <TopNav active={view} onSelect={setView} compact={compact} />
      <div className="deckBody">
        <Viewport />
        <RightRail />
      </div>
      <ShipInteriorPanel />
      <ShipFooter />
    </div>
  );
}

// ------------ TweaksPanel ------------
function TweaksPanel() {
  const { tweaks, setTweak, replayIntro } = useTweaks();
  const [open, setOpen] = useState(false);
  if (!open) return <button className="fab" onClick={() => setOpen(true)}>TWEAKS</button>;
  return (
    <div className="twPanel">
      <div className="twHead"><span>Tweaks</span><button className="twClose" onClick={() => setOpen(false)}>×</button></div>
      <label className="twRow">
        <span>Accent hue</span>
        <span className="twControl">
          <input type="range" min={180} max={260} value={tweaks.accentHue}
            onChange={e => setTweak('accentHue', Number(e.target.value))} />
          <span className="mono">{tweaks.accentHue}</span>
        </span>
      </label>
      <label className="twRow">
        <span>Scan density</span>
        <span className="twControl">
          <input type="range" min={40} max={220} step={5} value={tweaks.scanDensity}
            onChange={e => setTweak('scanDensity', Number(e.target.value))} />
          <span className="mono">{tweaks.scanDensity}</span>
        </span>
      </label>
      <label className="twRow">
        <span>Warp duration (s)</span>
        <span className="twControl">
          <input type="range" min={2} max={9} step={0.5} value={tweaks.warpDurationSec}
            onChange={e => setTweak('warpDurationSec', Number(e.target.value))} />
          <span className="mono">{tweaks.warpDurationSec}</span>
        </span>
      </label>
      <label className="twRow">
        <span>Reticle</span>
        <select value={tweaks.reticle} onChange={e => setTweak('reticle', e.target.value as ReticleMode)}>
          <option value="on">Visible</option><option value="off">Hidden</option>
        </select>
      </label>
      <label className="twRow">
        <span>Tone</span>
        <select value={tweaks.tone} onChange={e => setTweak('tone', e.target.value as Tone)}>
          <option value="cool">Cool blue</option>
          <option value="steel">Steel</option>
          <option value="cyan">Cyan</option>
        </select>
      </label>
      <button className="twReplay" onClick={replayIntro}>Replay intro</button>
    </div>
  );
}

// ------------ Page shell ------------
function Page() {
  const { introKey } = useTweaks();
  const [done, setDone] = useState(false);
  return (
    <>
      <Intro key={introKey} onComplete={() => setDone(true)} />
      <CommandDeck visible={done} />
      <TweaksPanel />
    </>
  );
}

export default function CalyxCommand() {
  return <TweaksProvider><Page /></TweaksProvider>;
}

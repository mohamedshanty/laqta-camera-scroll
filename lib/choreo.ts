// Scroll choreography for the Laqta X1 camera.
// T is a continuous "film position": chapter index + progress inside that chapter (0..1).
// Every visual value (model rotation, zoom, explode amount, dark chapter...) is a pure
// function of T, so scrolling back up reverses everything exactly.

export type Pose = {
  rx: number; // model rotation X
  ry: number; // model rotation Y
  s: number; // model scale
  camZ: number; // virtual camera distance (before the screen-fit factor)
  x: number; // horizontal screen offset of the model, fraction of view width (desktop only)
  y: number; // vertical screen offset, fraction of view height (+ = model higher)
  explode: number; // 0 assembled .. 1 fully exploded along the lens axis
  labels: number; // part labels opacity
  heart: number; // dark sensor chapter (others fade, background black)
  close: number; // lens close-up
  aperture: number; // 0 open .. 1 closed
  strip: number; // details macro strip
};

type Key = { t: number } & Partial<Pose> & { m?: Partial<Pose> };

const BASE: Pose = {
  rx: 0.14, ry: -0.55, s: 1, camZ: 10, x: 0, y: 0,
  explode: 0, labels: 0, heart: 0, close: 0, aperture: 0, strip: 0,
};

// Mobile defaults: the model sits in the upper part of the screen, text below it.
const MOBILE_Y = 0.17;

// Chapters: 0 hero, 1 profile, 2 exploded, 3 heart, 4 lens, 5 slim, 6 details, 7 reassembly, 8 select
const KEYS: Key[] = [
  { t: 0.0, ry: -0.55, rx: 0.14, camZ: 10, m: { y: MOBILE_Y } },
  { t: 0.55, ry: -0.42, rx: 0.12, camZ: 9.6, m: { y: MOBILE_Y } },

  { t: 1.2, ry: -1.35, rx: 0.05, s: 0.82, camZ: 9.4, x: -0.12, m: { y: 0.04, s: 0.9 } },
  { t: 1.8, ry: -1.45, rx: 0.05, s: 0.82, camZ: 9.2, x: -0.12, m: { y: 0.04, s: 0.9 } },

  { t: 2.25, ry: -0.95, rx: 0.2, s: 0.95, camZ: 12, explode: 0.35, labels: 0, y: -0.1, x: -0.05, m: { rx: -0.7, ry: -0.35, y: -0.06, camZ: 14 } },
  { t: 2.52, ry: -0.86, rx: 0.18, s: 0.95, camZ: 12.5, explode: 1, labels: 1, y: -0.12, x: -0.06, m: { rx: -1.05, ry: -0.3, y: -0.1, camZ: 15.5 } },
  { t: 2.92, ry: -0.78, rx: 0.16, s: 0.95, camZ: 12.5, explode: 1, labels: 1, y: -0.12, x: -0.06, m: { rx: -1.1, ry: -0.24, y: -0.1, camZ: 15.5 } },

  { t: 3.22, ry: -0.38, rx: 0.24, s: 1.1, camZ: 7.2, explode: 1, heart: 1, x: -0.14, m: { y: 0.15, camZ: 11.6 } },
  { t: 3.85, ry: -0.12, rx: 0.3, s: 1.1, camZ: 6.6, explode: 1, heart: 1, x: -0.14, m: { y: 0.15, camZ: 11 } },

  { t: 4.22, ry: 0, rx: 0, s: 1, camZ: 7.0, close: 1, aperture: 0, y: 0.07, m: { y: 0.12, camZ: 7.4 } },
  { t: 4.55, ry: 0.04, rx: 0.02, s: 1, camZ: 6.7, close: 1, aperture: 1, y: 0.07, m: { y: 0.12, camZ: 7.1 } },
  { t: 4.88, ry: 0, rx: 0, s: 1, camZ: 6.6, close: 1, aperture: 0.25, y: 0.07, m: { y: 0.12, camZ: 7.0 } },

  { t: 5.22, ry: -Math.PI / 2, rx: 0, s: 1.0, camZ: 9.6, x: -0.1, y: 0.1, m: { y: 0.16, s: 0.78 } },
  { t: 5.85, ry: -Math.PI / 2 - 0.05, rx: 0.03, s: 1.04, camZ: 9.4, x: -0.1, y: 0.1, m: { y: 0.16, s: 0.82 } },

  { t: 6.22, ry: 0, rx: 0.08, s: 1, camZ: 10.5, strip: 1, m: { y: 0.04, camZ: 14 } },
  { t: 6.85, ry: 0, rx: 0.06, s: 1, camZ: 10.2, strip: 1, m: { y: 0.04, camZ: 14 } },

  { t: 7.06, ry: -0.62, rx: 0.16, s: 1, camZ: 11, explode: 0.55, m: { y: MOBILE_Y, camZ: 13.5 } },
  { t: 7.45, ry: -0.5, rx: 0.12, s: 1, camZ: 10, explode: 0, m: { y: MOBILE_Y } },
  { t: 7.95, ry: -0.44, rx: 0.12, s: 1, camZ: 9.8, m: { y: MOBILE_Y } },

  { t: 8.3, ry: -0.6, rx: 0.12, s: 1, camZ: 10, x: -0.16, m: { y: 0.2 } },
  { t: 9.0, ry: -0.8, rx: 0.12, s: 1, camZ: 10, x: -0.16, m: { y: 0.2 } },
];

const FIELDS = Object.keys(BASE) as (keyof Pose)[];

function resolve(mobile: boolean): Pose[] {
  // Keys carry forward any value they don't set, except the "event" values
  // (explode, labels, heart, close, aperture, strip, x) which return to 0.
  const events: (keyof Pose)[] = ["explode", "labels", "heart", "close", "aperture", "strip", "x", "y"];
  let prev: Pose = { ...BASE };
  return KEYS.map((k) => {
    const p: Pose = { ...prev };
    for (const e of events) p[e] = 0;
    for (const f of FIELDS) if (k[f] !== undefined) p[f] = k[f] as number;
    if (mobile && k.m) for (const f of FIELDS) if (k.m[f] !== undefined) p[f] = k.m[f] as number;
    if (mobile) p.x = 0;
    prev = p;
    return p;
  });
}

const DESKTOP = resolve(false);
const MOBILE = resolve(true);

const ease = (u: number) => u * u * (3 - 2 * u); // smoothstep: calm starts and stops

export function poseAt(T: number, mobile: boolean, out: Pose): Pose {
  const list = mobile ? MOBILE : DESKTOP;
  if (T <= KEYS[0].t) return Object.assign(out, list[0]);
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i].t, b = KEYS[i + 1].t;
    if (T <= b) {
      const u = ease((T - a) / (b - a));
      const A = list[i], B = list[i + 1];
      for (const f of FIELDS) out[f] = A[f] + (B[f] - A[f]) * u;
      return out;
    }
  }
  return Object.assign(out, list[list.length - 1]);
}

export const emptyPose = (): Pose => ({ ...BASE });

// Shared scroll state, written by the DOM loop and read by the WebGL render loop.
// Kept outside React so scrolling never triggers a React re-render.
export const scrollState = {
  T: 0, // target film position from the page scroll
  Ts: 0, // damped film position: what the scene and the copy actually show
  mobile: false,
  reduced: false,
  color: 0, // colorway index
};

export const CHAPTER_COUNT = 9;

// The body texture is baked dark, so a finish is a multiplier on it (values above 1 lift it).
export const COLORWAYS: { id: string; ar: string; color: string; tint: [number, number, number] }[] = [
  { id: "charcoal", ar: "أسود فحمي", color: "#26262a", tint: [1, 1, 1] },
  { id: "graphite", ar: "رمادي جرافيت", color: "#8d9096", tint: [2.5, 2.55, 2.7] },
  { id: "olive", ar: "أخضر زيتي", color: "#4b5236", tint: [1.45, 1.7, 1.05] },
  { id: "red", ar: "أحمر داكن", color: "#5c1a1f", tint: [2.3, 0.95, 0.95] },
];

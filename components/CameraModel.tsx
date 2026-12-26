"use client";
// The LAQTA X1 camera, loaded from /models/laqta-x1.glb (see docs/MODEL.md).
// Every moving part is a named GLB node with an exploded offset in its extras.
// Scroll drives: explode amount, the sensor/processor "heart" layout, the lens
// close-up with a working iris, and the details strip. Everything is a pure
// function of the damped scroll pose, so scrolling back reverses it exactly.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Pose } from "@/lib/choreo";
import { COLORWAYS, scrollState } from "@/lib/choreo";

export const MODEL_URL = "/models/laqta-x1.glb";
const SCALE = 2.5; // the GLB body is ~1.3 units wide; the scene is laid out for ~3.3

type Role = "rest" | "heart" | "strip";
type V3 = [number, number, number];

// explode stagger (0..0.35): outer shell first, the heart last
const DELAY: Record<string, number> = {
  body: 0.04, dialsAndButtons: 0.1, shutterButton: 0.14, hotShoe: 0.16, viewfinder: 0.12, strapLugs: 0.12,
  screen: 0.18, batteryDoor: 0.2, battery: 0.24,
  lensBarrel: 0, zoomRing: 0.04, focusRing: 0.07, apertureBlades: 0.12, lensGlassFront: 0.08,
  lensElement0: 0.1, lensElement1: 0.13, lensElement2: 0.16, lensElement3: 0.19, lensElement4: 0.22, lensElementRear: 0.1,
  reflexMirror: 0.26, sensorMount: 0.28, sensor: 0.3, mainBoard: 0.3, processor: 0.32,
};

// site-side tweaks to the GLB's exploded offsets (model units), so a part never reads as a stray line
const EX_OVERRIDE: Record<string, [V3, V3]> = {
  batteryDoor: [[0, -4.4, 1.2], [0.95, 0, 0.25]],
  screen: [[0, -0.6, -4.2], [0.4, 0, 0]],
};

const HEART_PARTS = new Set(["sensor", "processor", "mainBoard"]);
// details strip, in scene units relative to the assembled centre: [position, rotation, scale]
const STRIP: Record<string, [V3, V3, number]> = {
  modeDial: [[-1.02, 0.02, 0.62], [0.95, 0, 0], 1.7],
  commandDial: [[-0.52, 0.02, 0.62], [0.25, 1.57, 0], 2.2],
  shutterButton: [[-0.02, 0.02, 0.62], [1.1, 0, 0], 2.4],
  hotShoe: [[0.48, 0.02, 0.62], [1.05, 0, 0], 1.6],
  focusRing: [[1.05, 0.02, 0.45], [0, -1.05, 0], 0.8],
};
// dark chapter: sensor and processor become the heroes, the board sits behind them
const HERO: Record<string, [V3, V3, number]> = {
  sensor: [[-0.34, 0.03, 0.42], [0, 0.18, 0], 2.25],
  processor: [[0.36, -0.03, 0.5], [0, -0.18, 0], 2.7],
  mainBoard: [[0, 0.02, -0.12], [0, 0, 0], 1.25],
};
const LABELS: Record<string, { ar: string; en: string; minor?: boolean; d: [number, number] }> = {
  lensElement2: { ar: "عناصر العدسة", en: "LENS ELEMENTS", minor: true, d: [30, -70] },
  apertureBlades: { ar: "ريش الفتحة", en: "APERTURE", minor: true, d: [-30, 64] },
  focusRing: { ar: "حلقة التركيز", en: "FOCUS RING", d: [40, -58] },
  sensor: { ar: "الحساس", en: "SENSOR", d: [-56, 60] },
  processor: { ar: "المعالج", en: "PROCESSOR", minor: true, d: [60, 54] },
  mainBoard: { ar: "اللوحة الرئيسية", en: "MAIN BOARD", minor: true, d: [70, -40] },
  body: { ar: "الجسم", en: "BODY", d: [96, 26] },
  screen: { ar: "الشاشة", en: "SCREEN", minor: true, d: [60, 40] },
  hotShoe: { ar: "قاعدة الفلاش", en: "HOT SHOE", minor: true, d: [50, -40] },
  lensGlassFront: { ar: "الزجاج الأمامي", en: "FRONT GLASS", d: [-40, -62] },
};

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

type Part = {
  obj: THREE.Object3D; name: string; delay: number;
  p0: THREE.Vector3; r0: THREE.Euler; s0: THREE.Vector3;
  ex: THREE.Vector3; exr: THREE.Euler;
  alt?: { p: THREE.Vector3; r: THREE.Euler; s: number; kind: "strip" | "hero" };
};

function roleOf(o: THREE.Object3D): Role {
  for (let n: THREE.Object3D | null = o; n; n = n.parent) {
    if (HEART_PARTS.has(n.name)) return "heart";
    if (STRIP[n.name]) return "strip";
  }
  return "rest";
}

// move a node's origin to the centre of its contents, so it can scale and turn in place
function pivotize(node: THREE.Object3D) {
  const c = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
  node.parent!.updateMatrixWorld(true);
  node.parent!.worldToLocal(c);
  const d = c.sub(node.position);
  node.position.add(d);
  node.children.forEach((ch) => ch.position.sub(d));
  node.updateMatrixWorld(true);
}

function useCamera() {
  const gltf = useGLTF(MODEL_URL, false, true);
  return useMemo(() => {
    const scene = gltf.scene;
    scene.updateMatrixWorld(true);
    const nodes: Record<string, THREE.Object3D> = {};
    scene.traverse((o) => { if (o.name) nodes[o.name] = o; });

    // per-role material clones so roles can fade independently
    const mats = new Map<string, THREE.MeshStandardMaterial>();
    const bodyMats: THREE.MeshStandardMaterial[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      const role = roleOf(m);
      let inBody = false;
      for (let n: THREE.Object3D | null = m; n; n = n.parent) if (n.name === "body") inBody = true;
      const key = `${src.uuid}:${role}:${inBody ? "b" : ""}:${m.name === "lensGlassFrontMesh" ? "f" : ""}`;
      let c = mats.get(key);
      if (!c) {
        c = src.clone() as THREE.MeshStandardMaterial;
        c.userData.role = role;
        const phys = c as THREE.MeshPhysicalMaterial;
        if ((phys.transmission ?? 0) > 0) {
          // transmission over a transparent canvas reads as a white plate; use coated clear glass instead
          phys.transmission = 0;
          phys.thickness = 0;
          phys.color.set(src.name === "coverGlass" ? "#6f97a6" : "#24364a");
          phys.metalness = 0.1;
          phys.roughness = 0.04;
          phys.clearcoat = 1;
          phys.clearcoatRoughness = 0.03;
          phys.envMapIntensity = 1.6;
          const front = m.name === "lensGlassFrontMesh";
          phys.userData.baseOpacity = src.name === "coverGlass" ? 0.32 : front ? 0.2 : 0.13;
          phys.transparent = true;
          phys.depthWrite = false;
          phys.opacity = phys.userData.baseOpacity;
          phys.side = THREE.DoubleSide;
        }
        if (inBody && src.name === "cameraBody") bodyMats.push(c);
        mats.set(key, c);
      }
      m.material = c;
    });

    // pivots for parts that scale or turn on their own
    [...Object.keys(STRIP), ...Object.keys(HERO)].forEach((n) => nodes[n] && pivotize(nodes[n]));
    scene.updateMatrixWorld(true);

    const c0 = new THREE.Box3().setFromObject(scene).getCenter(new THREE.Vector3());

    const all: Part[] = [];
    scene.traverse((o) => {
      const ex = (o.userData.explode as V3 | undefined) ?? (STRIP[o.name] || HERO[o.name] ? [0, 0, 0] : undefined);
      if (!ex) return;
      const part: Part = {
        obj: o, name: o.name, delay: DELAY[o.name] ?? 0.15,
        p0: o.position.clone(), r0: o.rotation.clone(), s0: o.scale.clone(),
        ex: new THREE.Vector3(...(EX_OVERRIDE[o.name]?.[0] ?? ex)),
        exr: new THREE.Euler(...(EX_OVERRIDE[o.name]?.[1] ?? (o.userData.explodeRot as V3) ?? [0, 0, 0])),
      };
      const alt = STRIP[o.name] ?? HERO[o.name];
      if (alt) {
        const inv = new THREE.Matrix4().copy(o.parent!.matrixWorld).invert();
        const p = new THREE.Vector3(...alt[0]).add(c0).applyMatrix4(inv);
        part.alt = { p, r: new THREE.Euler(...alt[1]), s: alt[2], kind: STRIP[o.name] ? "strip" : "hero" };
      }
      all.push(part);
    });

    // centre of the exploded layout and of the heart layout, so each stays framed
    all.forEach((pt) => pt.obj.position.copy(pt.p0).add(pt.ex));
    scene.updateMatrixWorld(true);
    const c1 = new THREE.Box3().setFromObject(scene).getCenter(new THREE.Vector3());
    all.forEach((pt) => { if (pt.alt?.kind === "hero") { pt.obj.position.copy(pt.alt.p); pt.obj.scale.copy(pt.s0).multiplyScalar(pt.alt.s); } });
    scene.updateMatrixWorld(true);
    const heroBox = new THREE.Box3();
    HEART_PARTS.forEach((n) => nodes[n] && heroBox.expandByObject(nodes[n]));
    const c2 = heroBox.getCenter(new THREE.Vector3());
    all.forEach((pt) => { pt.obj.position.copy(pt.p0); pt.obj.rotation.copy(pt.r0); pt.obj.scale.copy(pt.s0); });
    scene.updateMatrixWorld(true);

    // lens axis (for the close-up) in scene units
    const front = new THREE.Box3().setFromObject(nodes.lensGlassFront).getCenter(new THREE.Vector3());
    const lensC = new THREE.Vector3(front.x, front.y, c0.z);

    const blades: { o: THREE.Object3D; z: number }[] = [];
    scene.traverse((o) => { if (/^bladePivot\d+$/.test(o.name)) blades.push({ o, z: o.rotation.z }); });

    // label anchors: the top of each labelled part, in that part's own space
    const labels = Object.entries(LABELS).filter(([n]) => nodes[n]).map(([n, l]) => {
      const node = nodes[n];
      const b = new THREE.Box3().setFromObject(node);
      const top = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2);
      node.worldToLocal(top);
      return { node, at: top, ...l };
    });

    return { scene, all, mats: [...mats.values()], bodyMats, c0, c1, c2, lensC, blades, labels };
  }, [gltf]);
}

export default function CameraModel({ pose }: { pose: React.MutableRefObject<Pose> }) {
  const cam = useCamera();
  const inner = useRef<THREE.Group>(null);
  const labelEls = useRef<(HTMLDivElement | null)[]>([]);
  const shift = useMemo(() => new THREE.Vector3(), []);
  const tv = useMemo(() => new THREE.Vector3(), []);
  const tq = useMemo(() => ({ a: new THREE.Quaternion(), b: new THREE.Quaternion() }), []);
  const tint = useMemo(() => new THREE.Color(1, 1, 1), []);
  const tintTarget = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const p = pose.current;
    const heart = p.heart, strip = p.strip, close = p.close;

    // keep the composition centred: assembled, exploded, the heart, the lens axis
    shift.copy(cam.c0).lerp(cam.c1, p.explode * (1 - heart));
    shift.lerp(cam.c2, heart);
    shift.lerp(tv.set(cam.lensC.x, cam.lensC.y, shift.z), close);
    inner.current?.position.copy(shift).multiplyScalar(-SCALE);

    for (const pt of cam.all) {
      const e = smooth(pt.delay, pt.delay + 0.65, p.explode);
      const o = pt.obj;
      o.position.copy(pt.p0).addScaledVector(pt.ex, e);
      o.rotation.set(pt.r0.x + pt.exr.x * e, pt.r0.y + pt.exr.y * e, pt.r0.z + pt.exr.z * e);
      o.scale.copy(pt.s0);
      const k = pt.alt ? (pt.alt.kind === "strip" ? strip : heart) : 0;
      if (pt.alt && k > 0) {
        o.position.lerp(pt.alt.p, k);
        tq.a.setFromEuler(o.rotation);
        tq.b.setFromEuler(pt.alt.r);
        tq.a.slerp(tq.b, k);
        o.quaternion.copy(tq.a);
        o.scale.multiplyScalar(1 + (pt.alt.s - 1) * k);
      }
    }

    // iris: blades turn on their hinges, open at 0, near closed at 1
    const turn = -0.05 + p.aperture * 0.55;
    for (const b of cam.blades) b.o.rotation.z = b.z + turn;

    // fades: the dark chapter keeps the heart, the strip keeps its parts
    for (const m of cam.mats) {
      const role = m.userData.role as Role;
      let o = 1;
      if (role === "rest") o = (1 - heart) * (1 - strip);
      else if (role === "heart") o = 1 - strip;
      else o = 1 - heart;
      const base = m.userData.baseOpacity as number | undefined;
      if (base !== undefined) { m.opacity = base * o; m.visible = o > 0.01; continue; }
      const t = o < 0.999;
      if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; }
      m.opacity = o;
      m.depthWrite = o > 0.6;
      m.visible = o > 0.01;
    }

    // labels: exploded chapter only
    const lo = p.labels * (1 - heart) * (1 - strip);
    labelEls.current.forEach((el) => {
      if (!el) return;
      el.style.opacity = lo.toFixed(3);
      el.style.visibility = lo < 0.02 ? "hidden" : "visible";
    });

    // colorway: tint the body shell towards the selected finish
    const cw = COLORWAYS[scrollState.color] ?? COLORWAYS[0];
    tintTarget.setRGB(cw.tint[0], cw.tint[1], cw.tint[2]);
    tint.lerp(tintTarget, 1 - Math.exp(-dt * 5));
    for (const m of cam.bodyMats) m.color.copy(tint);
  });

  return (
    <group ref={inner}>
      <group scale={SCALE}>
        <primitive object={cam.scene} />
      </group>
      {/* the first Html mounted under this group can be dropped by drei on React 19; keep a blank one first */}
      <Html style={{ display: "none" }}><span /></Html>
      {cam.labels.map((l, i) => (
        <Label key={l.ar} node={l.node} at={l.at} ar={l.ar} en={l.en} minor={l.minor} d={l.d}
          refEl={(el) => { labelEls.current[i] = el; }} />
      ))}
    </group>
  );
}

function Label({ node, at, ar, en, minor, d, refEl }: {
  node: THREE.Object3D; at: THREE.Vector3; ar: string; en: string; minor?: boolean; d: [number, number];
  refEl: (el: HTMLDivElement | null) => void;
}) {
  const anchor = useRef<THREE.Group>(null);
  // follow the part every frame (labels live outside the GLB hierarchy)
  useFrame(() => {
    const a = anchor.current;
    if (!a || !a.parent) return;
    a.position.copy(at);
    node.localToWorld(a.position);
    a.parent.worldToLocal(a.position);
  });
  const len = Math.hypot(d[0], d[1]);
  const ang = (Math.atan2(d[1], d[0]) * 180) / Math.PI;
  return (
    <group ref={anchor}>
      <Html zIndexRange={[3, 3]} style={{ pointerEvents: "none" }}>
        <div ref={refEl} className={`plabel${minor ? " minor" : ""}`} style={{ opacity: 0, visibility: "hidden" }}>
          <i className="pl-dot" />
          <i className="pl-line" style={{ width: `${len}px`, transform: `rotate(${ang}deg)` }} />
          <div className={`pl-tag${d[1] < 0 ? " up" : ""}`} style={{ left: `${d[0]}px`, top: `${d[1]}px` }}>
            <span>{ar}</span>
            <em>{en}</em>
          </div>
        </div>
      </Html>
    </group>
  );
}

useGLTF.preload(MODEL_URL, false, true);

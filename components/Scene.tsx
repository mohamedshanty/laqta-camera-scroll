"use client";
// One fixed fullscreen WebGL canvas for the whole page. The camera model never unmounts;
// the scroll position (scrollState.Ts, damped) drives the model, the virtual camera,
// the particles and the shadow together inside a single render loop.
import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import CameraModel from "./CameraModel";
import { emptyPose, poseAt, scrollState, type Pose } from "@/lib/choreo";

const FOV = 25;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);

function Rig({ pose }: { pose: React.MutableRefObject<Pose> }) {
  const model = useRef<THREE.Group>(null);
  const { camera, size } = useThree();

  useFrame(() => {
    const T = scrollState.reduced ? 0 : scrollState.Ts;
    const p = poseAt(T, scrollState.mobile, pose.current);
    const aspect = size.width / size.height;
    // screen-fit: narrow (portrait) screens need the camera further away
    const portrait = Math.max(1, 1.2 / aspect);
    const fit = scrollState.mobile ? portrait * 0.95 : portrait * 1.5;
    const f = fit * (1 - p.close * (scrollState.mobile ? 0.18 : 0)); // close-up stays close on phones
    const dist = p.camZ * f;
    const visH = 2 * dist * TAN;
    const visW = visH * aspect;
    camera.position.set(-p.x * visW, -p.y * visH, dist);
    camera.lookAt(-p.x * visW, -p.y * visH, 0);
    if (model.current) {
      model.current.rotation.set(p.rx, p.ry, 0);
      model.current.scale.setScalar(p.s);
    }
  });

  return (
    <group ref={model}>
      <CameraModel pose={pose} />
    </group>
  );
}

function Particles({ pose }: { pose: React.MutableRefObject<Pose> }) {
  const ref = useRef<THREE.Points>(null);
  const { geo, mat } = useMemo(() => {
    const n = 1600;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const band = i % 6;
      const u = rnd() * 2 - 1;
      pos[i * 3] = u * 7;
      pos[i * 3 + 1] = Math.sin(u * 2.2 + band) * 0.9 + (band - 2.5) * 0.45 + (rnd() - 0.5) * 0.25;
      pos[i * 3 + 2] = Math.cos(u * 1.6 + band * 0.7) * 1.6 - 1.2 + (rnd() - 0.5) * 0.4;
      const red = rnd() < 0.07;
      const g = 0.45 + rnd() * 0.45;
      col[i * 3] = red ? 0.85 : g;
      col[i * 3 + 1] = red ? 0.08 : g;
      col[i * 3 + 2] = red ? 0.16 : g;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.035, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
    return { geo, mat };
  }, []);

  useFrame(() => {
    const p = pose.current;
    mat.opacity = p.heart * 0.95;
    if (ref.current) {
      ref.current.visible = p.heart > 0.01;
      ref.current.rotation.y = scrollState.Ts * 0.35;
      ref.current.rotation.z = Math.sin(scrollState.Ts * 1.3) * 0.08;
    }
  });
  return <points ref={ref} geometry={geo} material={mat} />;
}

function Shadow({ pose }: { pose: React.MutableRefObject<Pose> }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const p = pose.current;
    const o = (1 - p.explode) * (1 - p.heart) * (1 - p.close) * (1 - p.strip);
    if (ref.current) {
      ref.current.visible = o > 0.02;
      ref.current.position.y = -1.35 * p.s - 0.15;
      ref.current.scale.setScalar(p.s);
      ref.current.traverse((c) => {
        const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m && "opacity" in m) { m.transparent = true; m.opacity = 0.3 * o; }
      });
    }
  });
  return (
    <group ref={ref}>
      <ContactShadows opacity={0.3} scale={8} blur={3.2} far={3} resolution={256} color="#000000" />
    </group>
  );
}

export default function Scene({ onReady }: { onReady: () => void }) {
  const pose = useRef<Pose>(emptyPose());
  const ready = useRef(false);
  return (
    <Canvas
      className="webgl"
      dpr={[1, scrollState.mobile ? 1.5 : 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: FOV, near: 0.1, far: 200, position: [0, 0, 10] }}
      frameloop={scrollState.reduced ? "demand" : "always"}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 7]} intensity={2.8} />
      <directionalLight position={[-6, 2, -5]} intensity={1.4} color="#dfe6ff" />
      <Suspense fallback={null}>
        {/* studio reflections made of light panels: no HDR file to download */}
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={4.5} position={[0, 5, 2]} scale={[10, 2, 1]} rotation-x={Math.PI / 2} />
          <Lightformer form="rect" intensity={3.2} position={[-6, 1, 1]} scale={[2, 8, 1]} rotation-y={Math.PI / 2} />
          <Lightformer form="rect" intensity={3.6} position={[6, 1, 1]} scale={[2, 8, 1]} rotation-y={-Math.PI / 2} />
          <Lightformer form="ring" intensity={1.5} position={[0, 0, 8]} scale={3} color="#ffffff" />
          <Lightformer form="rect" intensity={0.6} position={[0, -4, 0]} scale={[10, 10, 1]} rotation-x={-Math.PI / 2} color="#888" />
        </Environment>
      </Suspense>
      <Suspense fallback={null}>
        <Rig pose={pose} />
        <FirstFrame onReady={() => { if (!ready.current) { ready.current = true; onReady(); } }} />
      </Suspense>
      <Particles pose={pose} />
      <Shadow pose={pose} />
    </Canvas>
  );
}

function FirstFrame({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => {
    n.current++;
    if (n.current === 3) onReady();
  });
  return null;
}

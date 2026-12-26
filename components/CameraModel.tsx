"use client";
// Procedural Laqta X1 camera: every part is a real, separate 3D object with an
// assembled transform and an exploded offset. Exploding = interpolating each part
// between the two by scroll. The group names follow the GLB node names in the brief,
// so a real GLB can replace this file later without changing the choreography.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Pose } from "@/lib/choreo";
import { COLORWAYS, scrollState } from "@/lib/choreo";

type Fade = "rest" | "heart" | "strip" | "board";
type V3 = [number, number, number];

type PartDef = {
  name: string;
  pos: V3; // assembled position (model space, body centre = origin, lens points +Z)
  off: V3; // exploded offset
  delay: number; // stagger 0..0.35
  fade: Fade;
  label?: { ar: string; en: string; at: V3; minor?: boolean };
  strip?: { pos: V3; rot: V3 };
};




// ---------- procedural surface detail (no downloads: leatherette, knurling, markings)
function canvasTex(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,rx=1,ry=1){
  const cv=document.createElement("canvas");cv.width=w;cv.height=h;const c=cv.getContext("2d")!;draw(c);
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return t;
}
let TEX:Record<string,THREE.Texture>|null=null;
function textures(){
  if(TEX)return TEX;
  let seed=11;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const leather=canvasTex(256,256,c=>{c.fillStyle="#808080";c.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const g=90+rnd()*90;c.fillStyle=`rgb(${g},${g},${g})`;c.beginPath();c.ellipse(rnd()*256,rnd()*256,1+rnd()*2.4,0.7+rnd()*1.6,rnd()*3,0,7);c.fill();}},6,4);
  const ribs=canvasTex(256,64,c=>{for(let x=0;x<256;x+=8){const g=c.createLinearGradient(x,0,x+8,0);g.addColorStop(0,"#333");g.addColorStop(.5,"#b5b5b5");g.addColorStop(1,"#222");c.fillStyle=g;c.fillRect(x,0,8,64);}},10,1);
  const brushed=canvasTex(256,256,c=>{c.fillStyle="#8a8a8a";c.fillRect(0,0,256,256);for(let i=0;i<1400;i++){const g=100+rnd()*70;c.strokeStyle=`rgba(${g},${g},${g},.5)`;const y=rnd()*256;c.beginPath();c.moveTo(0,y);c.lineTo(256,y+(rnd()-.5)*3);c.stroke();}},3,1);
  const lensText=canvasTex(1024,96,c=>{c.fillStyle="#0b0b0d";c.fillRect(0,0,1024,96);c.fillStyle="#e8e8e8";c.font="600 34px Arial";c.textAlign="center";c.fillText("LAQTA  35mm  1:1.4  ø58  •  LQ-MOUNT  •  0.28m/0.92ft  •",512,60);});
  const barrelMarks=canvasTex(1024,128,c=>{c.fillStyle="#101012";c.fillRect(0,0,1024,128);c.fillStyle="#ddd";c.font="600 30px Arial";c.textAlign="center";["1.4","2","2.8","4","5.6","8","11","16"].forEach((v,i)=>{const x=90+i*120;c.fillRect(x-1,8,2,22);c.fillText(v,x,72);});c.fillStyle="#c8102e";c.fillRect(510,84,4,30);});
  const brand=canvasTex(512,128,c=>{c.clearRect(0,0,512,128);c.fillStyle="#f0f0f0";c.font="800 72px Arial";c.textAlign="center";c.fillText("LAQTA",256,88);});
  const screenUI=canvasTex(640,400,c=>{const g=c.createLinearGradient(0,0,640,400);g.addColorStop(0,"#1b2a3d");g.addColorStop(.55,"#0d1622");g.addColorStop(1,"#26343a");c.fillStyle=g;c.fillRect(0,0,640,400);c.strokeStyle="rgba(255,255,255,.35)";for(let i=1;i<3;i++){c.beginPath();c.moveTo(640*i/3,0);c.lineTo(640*i/3,400);c.stroke();c.beginPath();c.moveTo(0,400*i/3);c.lineTo(640,400*i/3);c.stroke();}c.strokeStyle="#7ee787";c.lineWidth=3;c.strokeRect(255,120,130,130);c.fillStyle="#fff";c.font="600 26px Arial";c.fillText("1/250   f/1.4   ISO 100",28,372);c.fillStyle="#c8102e";c.beginPath();c.arc(592,42,12,0,7);c.fill();});
  const dialTop=canvasTex(256,256,c=>{c.fillStyle="#1c1c1f";c.beginPath();c.arc(128,128,128,0,7);c.fill();c.fillStyle="#ddd";c.font="700 30px Arial";c.textAlign="center";["A","S","M","P","AUTO"].forEach((v,i)=>{const a=i/5*Math.PI*2-Math.PI/2;c.fillText(v,128+Math.cos(a)*88,140+Math.sin(a)*88);});c.fillStyle="#c8102e";c.fillRect(124,8,8,26);});
  TEX={leather,ribs,brushed,lensText,barrelMarks,brand,screenUI,dialTop};return TEX;
}

// ---------- materials (one cache per fade group so groups can fade independently)
function useMaterials() {
  return useMemo(() => {
    const cache: Record<string, THREE.Material> = {};
    const make = (kind: string, fade: Fade): THREE.Material => {
      const key = `${kind}:${fade}`;
      if (cache[key]) return cache[key];
      let m: THREE.Material;
      switch (kind) {
        case "shell": m = new THREE.MeshStandardMaterial({ color: COLORWAYS[0].color, metalness: 0.35, roughness: 0.46, bumpMap: textures().brushed, bumpScale: 0.6 }); break;
        case "rubber": m = new THREE.MeshStandardMaterial({ color: "#17171a", metalness: 0.02, roughness: 0.94, bumpMap: textures().leather, bumpScale: 2.2 }); break;
        case "knurl": m = new THREE.MeshStandardMaterial({ color: "#2c2c30", metalness: 0.8, roughness: 0.42, bumpMap: textures().ribs, bumpScale: 3 }); break;
        case "metal": m = new THREE.MeshStandardMaterial({ color: "#d7d8da", metalness: 1, roughness: 0.22 }); break;
        case "darkmetal": m = new THREE.MeshStandardMaterial({ color: "#3a3b3e", metalness: 0.9, roughness: 0.35 }); break;
        case "lensbody": m = new THREE.MeshStandardMaterial({ color: "#101013", metalness: 0.45, roughness: 0.38, bumpMap: textures().brushed, bumpScale: 0.4 }); break;
        case "lensText": m = new THREE.MeshStandardMaterial({ map: textures().lensText, metalness: 0.4, roughness: 0.4 }); break;
        case "barrelMarks": m = new THREE.MeshStandardMaterial({ map: textures().barrelMarks, metalness: 0.4, roughness: 0.42 }); break;
        case "brand": m = new THREE.MeshBasicMaterial({ map: textures().brand, transparent: true }); break;
        case "dialTop": m = new THREE.MeshStandardMaterial({ map: textures().dialTop, metalness: 0.6, roughness: 0.4 }); break;
        case "red": m = new THREE.MeshStandardMaterial({ color: "#c8102e", metalness: 0.3, roughness: 0.4, emissive: "#3a0008" }); break;
        case "glass": m = new THREE.MeshPhysicalMaterial({ color: "#1d2a52", metalness: 0.1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.8, iridescenceIOR: 1.6, envMapIntensity: 2.2, transparent: true, opacity: 0.55 }); break;
        case "element": m = new THREE.MeshPhysicalMaterial({ color: "#8fb3ff", metalness: 0.05, roughness: 0.05, clearcoat: 1, iridescence: 0.5, transparent: true, opacity: 0.38, envMapIntensity: 2 }); break;
        case "sensor": m = new THREE.MeshPhysicalMaterial({ color: "#1d6b62", metalness: 0.7, roughness: 0.18, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [200, 800], envMapIntensity: 2.4 }); break;
        case "pcb": m = new THREE.MeshStandardMaterial({ color: "#16201c", metalness: 0.3, roughness: 0.6 }); break;
        case "chip": m = new THREE.MeshStandardMaterial({ color: "#0a0a0a", metalness: 0.5, roughness: 0.4 }); break;
        case "gold": m = new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 1, roughness: 0.3 }); break;
        case "screen": m = new THREE.MeshPhysicalMaterial({ color: "#050608", metalness: 0.2, roughness: 0.08, clearcoat: 1 }); break;
        case "display": m = new THREE.MeshBasicMaterial({ map: textures().screenUI }); break;
        default: m = new THREE.MeshStandardMaterial({ color: "#222" });
      }
      m.transparent = true; // every part can fade; opaque until a chapter fades it
      (m as THREE.Material & { userData: Record<string, unknown> }).userData.baseOpacity = m.opacity;
      cache[key] = m;
      return m;
    };
    return { make, cache };
  }, []);
}

// ---------- geometry helpers
const G = {
  rbox: (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 4, r),
  box: (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d),
  cyl: (rt: number, rb: number, h: number, seg = 48) => new THREE.CylinderGeometry(rt, rb, h, seg),
  torus: (R: number, r: number, seg = 64) => new THREE.TorusGeometry(R, r, 16, seg),
  disc: (r: number, t: number) => new THREE.CylinderGeometry(r, r, t, 64),
};

const PI = Math.PI;
const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};


function extruded(shape:THREE.Shape,depth:number,bevel=0.05){
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:24});
  g.translate(0,0,-depth/2);return g;
}
function bodyGeo(){
  const w=1.72,h=1.04,r=0.30,sh=new THREE.Shape();
  sh.moveTo(-w+r,-h);sh.lineTo(w-r,-h);sh.quadraticCurveTo(w,-h,w,-h+r);
  sh.lineTo(w,h-0.42);sh.quadraticCurveTo(w,h,w-0.42,h);
  sh.lineTo(-w+0.42,h);sh.quadraticCurveTo(-w,h,-w,h-0.42);
  sh.lineTo(-w,-h+r);sh.quadraticCurveTo(-w,-h,-w+r,-h);
  return extruded(sh,0.86,0.07);
}
function prismGeo(){
  const sh=new THREE.Shape();
  sh.moveTo(-0.62,-0.34);sh.lineTo(0.62,-0.34);sh.lineTo(0.34,0.30);sh.quadraticCurveTo(0.28,0.40,0.16,0.40);
  sh.lineTo(-0.16,0.40);sh.quadraticCurveTo(-0.28,0.40,-0.34,0.30);sh.closePath();
  return extruded(sh,0.78,0.045);
}

// ---------- part table
const PARTS: PartDef[] = [
  { name: "lensGlassFront", pos: [0, 0, 0.84], off: [0, 0, 5.3], delay: 0, fade: "rest",
    label: { ar: "الزجاج الأمامي", en: "FRONT GLASS", at: [0, 0.75, 1] } },
  { name: "lensElement0", pos: [0, 0, 1.78], off: [0, 0, 4.3], delay: 0.04, fade: "rest" },
  { name: "lensElement1", pos: [0, 0, 1.58], off: [0, 0, 3.75], delay: 0.08, fade: "rest",
    label: { ar: "عناصر العدسة", en: "LENS ELEMENTS", at: [0, 0.6, 0], minor: true } },
  { name: "lensElement2", pos: [0, 0, 1.25], off: [0, 0, 3.3], delay: 0.12, fade: "rest" },
  { name: "lensElement3", pos: [0, 0, 0.95], off: [0, 0, 2.85], delay: 0.16, fade: "rest" },
  { name: "lensBarrel", pos: [0, 0, 1.23], off: [0, 0, 1.75], delay: 0.08, fade: "rest",
    label: { ar: "جسم العدسة", en: "LENS BARREL", at: [0, -0.95, 0], minor: true } },
  { name: "focusRing", pos: [0, 0, 1.45], off: [0, 0, 1.75], delay: 0.08, fade: "strip",
    label: { ar: "حلقة التركيز", en: "FOCUS RING", at: [0, 0.95, 0] },
    strip: { pos: [2.6, 0, 2.2], rot: [0, -1.3, 0] } },
  { name: "apertureBlades", pos: [0, 0, 1.4], off: [0, 0, 0.85], delay: 0.14, fade: "rest",
    label: { ar: "شفرات الفتحة", en: "APERTURE", at: [0, -0.7, 0], minor: true } },
  { name: "sensorMount", pos: [0, 0, 0.57], off: [0, 0, 0.55], delay: 0.2, fade: "heart",
    label: { ar: "قاعدة العدسة", en: "MOUNT", at: [0, 0.85, 0], minor: true } },
  { name: "sensor", pos: [0, 0, 0.575], off: [0, 0, 0], delay: 0, fade: "heart",
    label: { ar: "الحساس", en: "FULL-FRAME SENSOR", at: [0, -0.62, 0] } },
  { name: "mainBoard", pos: [0.1, 0, -0.3], off: [0.9, -0.55, -2.4], delay: 0.2, fade: "board",
    label: { ar: "اللوحة", en: "MAIN BOARD", at: [-0.9, 1, 0], minor: true } },
  { name: "processor", pos: [0.55, 0.15, -0.36], off: [0.9, -0.55, -2.9], delay: 0.22, fade: "board",
    label: { ar: "المعالج", en: "PROCESSOR", at: [0, 0.5, 0], minor: true } },
  { name: "body", pos: [0, 0, 0], off: [0, 0, -1.35], delay: 0.22, fade: "rest",
    label: { ar: "الجسم", en: "BODY", at: [1.3, -1.15, 0] } },
  { name: "grip", pos: [-1.18, -0.02, 0.62], off: [-0.35, 0, -1.35], delay: 0.24, fade: "rest" },
  { name: "topPlate", pos: [0, 1.08, -0.02], off: [0, 0.55, -1.35], delay: 0.26, fade: "rest" },
  { name: "prismHousing", pos: [0.05, 1.5, -0.04], off: [0, 1.0, -1.35], delay: 0.28, fade: "rest" },
  { name: "hotShoe", pos: [0.05, 1.86, -0.04], off: [0, 1.5, -1.35], delay: 0.3, fade: "strip",
    label: { ar: "قاعدة الفلاش", en: "HOT SHOE", at: [0, 0.35, 0], minor: true },
    strip: { pos: [1.35, 0, 2.2], rot: [1.1, 0, 0] } },
  { name: "dialsAndButtons", pos: [1.05, 1.3, 0.02], off: [0.25, 1.25, -1.35], delay: 0.28, fade: "strip",
    label: { ar: "البكرة الرئيسية", en: "MAIN DIAL", at: [0, 0.45, 0], minor: true },
    strip: { pos: [-2.7, 0, 2.2], rot: [1.05, 0, 0] } },
  { name: "modeDial", pos: [-0.72, 1.3, 0.05], off: [-0.25, 1.2, -1.35], delay: 0.3, fade: "strip",
    strip: { pos: [-1.35, 0, 2.2], rot: [1.05, 0, 0] } },
  { name: "shutterButton", pos: [-1.18, 1.27, 0.6], off: [-0.2, 1.5, -1.0], delay: 0.3, fade: "strip",
    label: { ar: "زر الغالق", en: "SHUTTER", at: [0, 0.3, 0], minor: true },
    strip: { pos: [0, 0, 2.2], rot: [1.15, 0, 0] } },
  { name: "strapLugs", pos: [0, 0.78, 0], off: [0, 0.3, -1.35], delay: 0.3, fade: "rest" },
  { name: "screen", pos: [0.25, -0.05, -0.6], off: [0, 0, -3.3], delay: 0.26, fade: "rest",
    label: { ar: "الشاشة", en: "SCREEN", at: [0, 0.95, 0], minor: true } },
  { name: "screenHinge", pos: [0.25, 0.73, -0.6], off: [0, 0.05, -3.3], delay: 0.26, fade: "rest" },
  { name: "battery", pos: [-1.18, -0.18, 0.3], off: [0, -2.3, -1.0], delay: 0.3, fade: "rest",
    label: { ar: "البطارية", en: "BATTERY", at: [0.55, 0, 0], minor: true } },
  { name: "batteryDoor", pos: [-1.18, -1.04, 0.45], off: [0, -2.9, -1.1], delay: 0.32, fade: "rest" },
];

// ---------- part meshes (local to each part's assembled position)
function PartMeshes({ name, mat }: { name: string; mat: (k: string) => THREE.Material }) {
  const g = useMemo(() => {
    switch (name) {
      case "lensGlassFront": return {
        cap: new THREE.SphereGeometry(1.2, 64, 16, 0, PI * 2, 0, 0.52),
        coat: G.disc(0.6, 0.02),
      };
      case "lensBarrel": return { tube: G.cyl(0.68, 0.72, 1.3, 72), step: G.cyl(0.63, 0.68, 0.34, 72), front: new THREE.CylinderGeometry(0.65,0.65,0.16,72,1,true), marks: new THREE.CylinderGeometry(0.705,0.705,0.22,72,1,true), rim: G.torus(0.64, 0.035), accent: G.torus(0.69, 0.012), back: G.cyl(0.62, 0.68, 0.12, 64), inner: new THREE.CylinderGeometry(0.56,0.56,0.5,64,1,true) };
      case "focusRing": return { ring: G.cyl(0.74, 0.74, 0.42, 96), edge: G.torus(0.74, 0.018) };
      case "apertureBlades": return { blade: G.box(0.5, 0.2, 0.012), housing: G.torus(0.6, 0.06) };
      case "sensorMount": return { ring: G.torus(0.60, 0.038), throat: G.cyl(0.60,0.60,0.16,64), pins: G.box(0.04, 0.02, 0.02) };
      case "sensor": return { chip: G.box(1.02, 0.72, 0.03), frame: G.box(1.25, 0.95, 0.02), pads: G.box(0.03, 0.06, 0.012) };
      case "mainBoard": return { board: G.rbox(2.25, 1.38, 0.05, 0.04), chip: G.box(0.28, 0.22, 0.05), trace: G.box(1.4, 0.012, 0.004), cap: G.cyl(0.07,0.07,0.12,20) };
      case "processor": return { die: G.box(0.55, 0.55, 0.07), lid: G.box(0.42, 0.42, 0.02) };
      case "body": return { shell: bodyGeo(), leather: G.rbox(3.28, 1.55, 0.10, 0.16), button: G.cyl(0.07, 0.07, 0.05, 24), dot: new THREE.SphereGeometry(0.035, 16, 16), port: G.box(0.03, 0.5, 0.3), lamp: G.cyl(0.055,0.055,0.03,24), vf: G.rbox(0.26,0.15,0.05,0.03), screw: G.cyl(0.028,0.028,0.02,16), strip: G.box(1.15,0.028,0.02) };
      case "grip": return { grip: G.rbox(0.82, 2.02, 0.78, 0.30), bulge: new THREE.CapsuleGeometry(0.34,1.15,8,24), groove: G.torus(0.30,0.035,32) };
      case "topPlate": return { plate: G.rbox(3.30, 0.18, 0.98, 0.08), shoulder: G.rbox(1.15,0.14,0.92,0.06) };
      case "prismHousing": return { prism: prismGeo(), brand: new THREE.PlaneGeometry(0.92,0.23), eye: G.rbox(0.42,0.26,0.16,0.06) };
      case "hotShoe": return { base: G.box(0.52, 0.05, 0.42), rail: G.box(0.52, 0.04, 0.04) };
      case "dialsAndButtons": return { dial: G.cyl(0.33, 0.33, 0.2, 40), cap: G.cyl(0.29, 0.29, 0.03, 48), btn: G.cyl(0.08, 0.08, 0.06, 24) };
      case "modeDial": return { dial: G.cyl(0.28, 0.28, 0.18, 36), cap: G.cyl(0.24, 0.24, 0.03, 48) };
      case "shutterButton": return { btn: G.cyl(0.15, 0.15, 0.09, 32), collar: G.torus(0.17, 0.03, 40) };
      case "strapLugs": return { lug: G.torus(0.055, 0.018, 24) };
      case "screen": return { frame: G.rbox(2.35, 1.5, 0.1, 0.05), panel: new THREE.PlaneGeometry(2.15, 1.3) };
      case "screenHinge": return { hinge: G.cyl(0.05, 0.05, 2.2, 24) };
      case "battery": return { cell: G.box(0.55, 1.45, 0.46), contact: G.box(0.08, 0.04, 0.1) };
      case "batteryDoor": return { door: G.box(0.84, 0.05, 0.58) };
      default:
        if (name.startsWith("lensElement")) return { el: G.disc(0.48 - Number(name.slice(-1)) * 0.03, 0.05) };
        return {};
    }
  }, [name]);

  switch (name) {
    case "lensGlassFront": return (<>
      <mesh geometry={g.cap} material={mat("glass")} rotation={[PI / 2, 0, 0]} />
      <mesh geometry={g.coat} material={mat("glass")} rotation={[PI / 2, 0, 0]} position={[0, 0, 1.03]} />
    </>);
    case "lensBarrel": return (<>
      <mesh geometry={g.tube} material={mat("lensbody")} rotation={[PI / 2, 0, 0]} />
      <mesh geometry={g.step} material={mat("lensbody")} rotation={[PI / 2, 0, 0]} position={[0,0,0.52]} />
      <mesh geometry={g.front} material={mat("lensText")} rotation={[PI / 2, 0, 0]} position={[0,0,0.72]} />
      <mesh geometry={g.marks} material={mat("barrelMarks")} rotation={[PI / 2, 0, 0]} position={[0,0,-0.28]} />
      <mesh geometry={g.inner} material={mat("chip")} rotation={[PI / 2, 0, 0]} position={[0,0,0.42]} />
      <mesh geometry={g.rim} material={mat("darkmetal")} position={[0, 0, 0.80]} />
      <mesh geometry={g.accent} material={mat("red")} position={[0, 0, 0.30]} />
      <mesh geometry={g.back} material={mat("metal")} rotation={[PI / 2, 0, 0]} position={[0, 0, -0.66]} />
    </>);
    case "focusRing": return (<><mesh geometry={g.ring} material={mat("knurl")} rotation={[PI / 2, 0, 0]} /><mesh geometry={g.edge} material={mat("darkmetal")} position={[0,0,0.21]} /><mesh geometry={g.edge} material={mat("darkmetal")} position={[0,0,-0.21]} /></>);
    case "apertureBlades": return (<>
      {Array.from({ length: 8 }, (_, i) => (
        <group key={i} rotation={[0, 0, (i / 8) * PI * 2]}>
          <mesh name={`blade${i}`} geometry={g.blade} material={mat("darkmetal")} position={[0.34, 0, i * 0.002]} />
        </group>
      ))}
      <mesh geometry={g.housing} material={mat("lensbody")} />
    </>);
    case "sensorMount": return (<>
      <mesh geometry={g.throat} material={mat("chip")} rotation={[PI/2,0,0]} position={[0,0,-0.06]} />
      <mesh geometry={g.ring} material={mat("metal")} />
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} geometry={g.pins} material={mat("gold")} position={[Math.cos(PI * 1.15 + i * 0.07) * 0.56, Math.sin(PI * 1.15 + i * 0.07) * 0.56, 0.02]} />
      ))}
    </>);
    case "sensor": return (<>
      <mesh geometry={g.frame} material={mat("chip")} position={[0, 0, -0.012]} />
      <mesh geometry={g.chip} material={mat("sensor")} />
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} geometry={g.pads} material={mat("gold")} position={[-0.56 + i * 0.086, -0.43, 0]} />
      ))}
    </>);
    case "mainBoard": return (<>
      <mesh geometry={g.board} material={mat("pcb")} />
      {[[-0.8, 0.45], [-0.85, -0.4], [0.95, -0.5], [-0.2, -0.55], [1.05, 0.55]].map(([x, y], i) => (
        <mesh key={i} geometry={g.chip} material={mat("chip")} position={[x, y, -0.05]} />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`t${i}`} geometry={g.trace} material={mat("gold")} position={[-0.2, -0.55 + i * 0.14, -0.027]} />
      ))}
      {[[-0.95,0.55],[0.85,0.45],[-0.55,-0.5]].map(([x,y],i)=>(<mesh key={`c${i}`} geometry={g.cap} material={mat("darkmetal")} rotation={[PI/2,0,0]} position={[x,y,-0.08]} />))}
    </>);
    case "processor": return (<>
      <mesh geometry={g.die} material={mat("chip")} />
      <mesh geometry={g.lid} material={mat("metal")} position={[0, 0, -0.045]} />
    </>);
    case "body": return (<>
      <mesh geometry={g.shell} material={mat("shell")} />
      <mesh geometry={g.leather} material={mat("rubber")} position={[0.08,-0.14,0.47]} />
      
      <mesh geometry={g.vf} material={mat("screen")} position={[1.22,0.68,0.52]} />
      <mesh geometry={g.lamp} material={mat("red")} rotation={[PI/2,0,0]} position={[1.28,0.28,0.55]} />
      <mesh geometry={g.dot} material={mat("red")} position={[0.72, 0.62, 0.56]} />
      <mesh geometry={g.button} material={mat("darkmetal")} rotation={[PI / 2, 0, 0]} position={[0.92, -0.55, 0.56]} />
      <mesh geometry={g.button} material={mat("darkmetal")} rotation={[PI / 2, 0, 0]} position={[0.92, -0.28, 0.56]} />
      <mesh geometry={g.port} material={mat("rubber")} position={[1.72, -0.2, 0.05]} />
      {[[-1.55,0.85],[1.55,0.85],[-1.55,-0.85],[1.55,-0.85]].map(([x,y],i)=>(<mesh key={i} geometry={g.screw} material={mat("metal")} rotation={[PI/2,0,0]} position={[x,y,0.52]} />))}
    </>);
    case "grip": return (<><mesh geometry={g.grip} material={mat("rubber")} rotation={[0,0,0.04]} /><mesh geometry={g.bulge} material={mat("rubber")} position={[-0.22,0,0.16]} scale={[0.62,0.96,0.58]} /></>);
    case "topPlate": return (<><mesh geometry={g.plate} material={mat("shell")} /><mesh geometry={g.shoulder} material={mat("shell")} position={[-1.05,0.10,0.08]} /></>);
    case "prismHousing": return (<><mesh geometry={g.prism} material={mat("shell")} /><mesh geometry={g.brand} material={mat("brand")} position={[0,0.02,0.47]} /><mesh geometry={g.eye} material={mat("rubber")} position={[0,0.05,-0.48]} /></>);
    case "hotShoe": return (<>
      <mesh geometry={g.base} material={mat("metal")} />
      <mesh geometry={g.rail} material={mat("metal")} position={[0, 0.03, 0.19]} />
      <mesh geometry={g.rail} material={mat("metal")} position={[0, 0.03, -0.19]} />
    </>);
    case "dialsAndButtons": return (<>
      <mesh geometry={g.dial} material={mat("knurl")} />
      <mesh geometry={g.cap} material={mat("dialTop")} position={[0, 0.11, 0]} />
      <mesh geometry={g.btn} material={mat("darkmetal")} position={[0.45, -0.05, 0.25]} />
    </>);
    case "modeDial": return (<>
      <mesh geometry={g.dial} material={mat("knurl")} />
      <mesh geometry={g.cap} material={mat("dialTop")} position={[0, 0.1, 0]} />
    </>);
    case "shutterButton": return (<>
      <mesh geometry={g.btn} material={mat("metal")} />
      <mesh geometry={g.collar} material={mat("darkmetal")} rotation={[PI / 2, 0, 0]} position={[0, -0.02, 0]} />
    </>);
    case "strapLugs": return (<>
      <mesh geometry={g.lug} material={mat("metal")} position={[-1.64, 0, 0]} rotation={[0, PI / 2, 0]} />
      <mesh geometry={g.lug} material={mat("metal")} position={[1.64, 0, 0]} rotation={[0, PI / 2, 0]} />
    </>);
    case "screen": return (<>
      <mesh geometry={g.frame} material={mat("screen")} />
      <mesh geometry={g.panel} material={mat("display")} rotation={[0, PI, 0]} position={[0, 0, -0.052]} />
    </>);
    case "screenHinge": return <mesh geometry={g.hinge} material={mat("darkmetal")} rotation={[0, 0, PI / 2]} />;
    case "battery": return (<>
      <mesh geometry={g.cell} material={mat("darkmetal")} />
      <mesh geometry={g.contact} material={mat("gold")} position={[-0.12, -0.74, 0]} />
      <mesh geometry={g.contact} material={mat("gold")} position={[0.12, -0.74, 0]} />
    </>);
    case "batteryDoor": return <mesh geometry={g.door} material={mat("rubber")} />;
    default:
      if (name.startsWith("lensElement")) return <mesh geometry={g.el} material={mat("element")} rotation={[PI / 2, 0, 0]} />;
      return null;
  }
}

// ---------- the model
export default function CameraModel({ pose }: { pose: React.MutableRefObject<Pose> }) {
  const { make, cache } = useMaterials();
  const inner = useRef<THREE.Group>(null);
  const parts = useRef<(THREE.Group | null)[]>([]);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const target = useMemo(() => new THREE.Color(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const tmp2 = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const p = pose.current;
    if (inner.current) {
      // keep the exploded line centred, and centre the sensor in the dark chapter
      const z = -1.65 * p.explode;
      inner.current.position.z = z + (-0.575 - z) * p.heart;
    }
    PARTS.forEach((d, i) => {
      const grp = parts.current[i];
      if (!grp) return;
      const e = smooth(d.delay, d.delay + 0.65, p.explode);
      tmp.set(d.pos[0] + d.off[0] * e, d.pos[1] + d.off[1] * e, d.pos[2] + d.off[2] * e);
      let rx = 0, ry = 0;
      if (d.strip && p.strip > 0) {
        const s = p.strip;
        tmp.lerp(tmp2.set(d.strip.pos[0], d.strip.pos[1], d.strip.pos[2]), s);
        rx = d.strip.rot[0] * s;
        ry = d.strip.rot[1] * s;
      }
      grp.position.copy(tmp);
      grp.rotation.set(rx, ry, 0);
      if (d.name === "apertureBlades") {
        // each blade pivots on its own hinge: open iris at 0, nearly closed at 1
        grp.children.forEach((c) => {
          if (c.type !== "Group") return;
          const blade = c.children[0];
          if (blade) blade.rotation.z = 0.25 + p.aperture * 0.9;
        });
      }
      const lab = labels.current[i];
      if (lab) {
        const o = d.strip ? p.strip : p.labels;
        lab.style.opacity = o.toFixed(3);
        lab.style.visibility = o < 0.02 ? "hidden" : "visible";
      }
    });

    // fade groups: dark chapter keeps only the sensor heart; the strip dims the rest
    for (const key in cache) {
      const m = cache[key] as THREE.MeshStandardMaterial;
      const fade = key.split(":")[1] as Fade;
      let o = 1;
      if (fade === "rest") o = (1 - p.heart) * (1 - p.strip);
      else if (fade === "heart") o = 1 - p.strip;
      else if (fade === "board") o = (1 - p.strip) * (1 - p.heart * 0.82);
      else o = 1 - p.heart;
      const base = (m.userData.baseOpacity as number) ?? 1;
      m.opacity = base * o;
      m.visible = o > 0.01;
      m.depthWrite = o > 0.6 && base > 0.9;
    }

    // colorway: ease the shell colour towards the selected finish
    const cw = COLORWAYS[scrollState.color] ?? COLORWAYS[0];
    target.set(cw.color);
    const k = 1 - Math.exp(-dt * 5);
    for (const key in cache) {
      if (!key.startsWith("shell:")) continue;
      const m = cache[key] as THREE.MeshStandardMaterial;
      m.color.lerp(target, k);
      m.metalness += (cw.metal - m.metalness) * k;
      m.roughness += (cw.rough - m.roughness) * k;
    }
  });

  return (
    <group ref={inner}>
      {PARTS.map((d, i) => (
        <group key={d.name} name={d.name} ref={(el) => { parts.current[i] = el; }} position={d.pos}>
          <PartMeshes name={d.name} mat={(k) => make(k, d.fade)} />
          {d.label && (
            <Html position={d.label.at} zIndexRange={[3, 3]} style={{ pointerEvents: "none" }}>
              <div ref={(el) => { labels.current[i] = el; }} className={`plabel${d.label.minor ? " minor" : ""}`} style={{ opacity: 0, visibility: "hidden" }}>
                <i />
                <span>{d.label.ar}</span>
                <em>{d.label.en}</em>
              </div>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}

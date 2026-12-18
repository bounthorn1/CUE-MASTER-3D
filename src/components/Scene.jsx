import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { world, shot, R, L, W, POCKETS, isFree } from '../game/physics/world.js';
import { traceAim } from '../game/aiming/trace.js';
import { useGame } from '../store/useGame.js';
import Controller from './Controller.jsx';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const std = (o) => new THREE.MeshStandardMaterial(o);

/* ---------- shared materials / geometries (created once, reused) ---------- */
let feltTex = null;
function felt() {
  if (feltTex) return feltTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#145A3A'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.06})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1.4, 1.4); }
  feltTex = new THREE.CanvasTexture(c); feltTex.wrapS = feltTex.wrapT = THREE.RepeatWrapping; feltTex.repeat.set(10, 5); feltTex.colorSpace = THREE.SRGBColorSpace; feltTex.anisotropy = 8;
  return feltTex;
}
const M = {};
function mats() {
  if (M.wood) return M;
  Object.assign(M, {
    wood: std({ color: '#4b2a15', roughness: 0.42, metalness: 0.05 }), dark: std({ color: '#1b0f08', roughness: 0.6 }),
    cushion: std({ color: '#0f4a2e', roughness: 0.9 }), pocket: std({ color: '#050505', roughness: 1 }),
    sight: std({ color: '#e8dcb8', roughness: 0.3, metalness: 0.3 }), floor: std({ color: '#2a1d14', roughness: 0.55 }),
    wall: std({ color: '#14181e', roughness: 0.95, side: THREE.BackSide }), lamp: new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#fff0c2', emissiveIntensity: 2 }),
    felt: std({ map: felt(), roughness: 0.95 }),
  });
  return M;
}
const Box = ({ p, s, m, shadow = true }) => <mesh position={p} material={m} castShadow={shadow} receiveShadow><boxGeometry args={s} /></mesh>;

function Table() {
  const m = mats(), bw = 0.14, ct = 0.04, o = ct + bw / 2;
  const lc = (0.075 + L / 2 - 0.1) / 2, ll = L / 2 - 0.175;
  const sights = [];
  for (let k = -3; k <= 3; k++) if (k) for (const sz of [-1, 1]) sights.push([k * L / 8, 0.0515, sz * (W / 2 + o)]);
  for (let k = -1; k <= 1; k++) for (const sx of [-1, 1]) sights.push([sx * (L / 2 + o), 0.0515, k * W / 4]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={m.felt}><planeGeometry args={[L + 0.08, W + 0.08]} /></mesh>
      {[-1, 1].map((s) => <Box key={'r' + s} p={[0, 0.025, s * (W / 2 + o)]} s={[L + 2 * (ct + bw), 0.05, bw]} m={m.wood} />)}
      {[-1, 1].map((s) => <Box key={'e' + s} p={[s * (L / 2 + o), 0.025, 0]} s={[bw, 0.05, W + 2 * ct]} m={m.wood} />)}
      {[-1, 1].flatMap((sz) => [-1, 1].map((sx) => <Box key={`lc${sx}${sz}`} p={[sx * lc, 0.02, sz * (W / 2 + ct / 2)]} s={[ll, 0.04, ct]} m={m.cushion} shadow={false} />))}
      {[-1, 1].map((sx) => <Box key={'ec' + sx} p={[sx * (L / 2 + ct / 2), 0.02, 0]} s={[ct, 0.04, W - 0.2]} m={m.cushion} shadow={false} />)}
      <Box p={[0, -0.13, 0]} s={[L + 0.4, 0.24, W + 0.4]} m={m.dark} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Box key={`l${sx}${sz}`} p={[sx * (L / 2 + 0.1), -0.55, sz * (W / 2 + 0.1)]} s={[0.16, 0.8, 0.16]} m={m.wood} />))}
      {POCKETS.map((p, i) => <mesh key={i} position={[p.x, 0.02, p.z]} material={m.pocket}><cylinderGeometry args={[p.r + 0.004, p.r - 0.006, 0.062, 28]} /></mesh>)}
      {sights.map((p, i) => <mesh key={i} position={p} material={m.sight} rotation-y={Math.PI / 4}><boxGeometry args={[0.014, 0.003, 0.014]} /></mesh>)}
    </group>
  );
}

function Room() {
  const m = mats();
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.95, 0]} receiveShadow material={m.floor}><planeGeometry args={[14, 14]} /></mesh>
      <mesh position={[0, 1.2, 0]} material={m.wall}><cylinderGeometry args={[6.5, 6.5, 5.2, 24]} /></mesh>
      <mesh position={[0, 2.55, 0]} material={m.lamp}><boxGeometry args={[1.9, 0.05, 0.28]} /></mesh>
      <mesh position={[0, 2.9, 0]} material={m.dark}><boxGeometry args={[0.02, 0.7, 0.02]} /></mesh>
    </group>
  );
}

/* ---------- balls ---------- */
const COLORS = { 1: '#f2c500', 2: '#1747c9', 3: '#d92b2b', 4: '#5b1f8f', 5: '#f07a10', 6: '#0c7a3a', 7: '#7a1c1c', 8: '#111111' };
function ballTex(id) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  const col = id === 0 ? '#f6f4ee' : COLORS[id > 8 ? id - 8 : id], stripe = id > 8;
  g.fillStyle = stripe || id === 0 ? '#f6f4ee' : col; g.fillRect(0, 0, 256, 128);
  if (stripe) { g.fillStyle = col; g.fillRect(0, 32, 256, 64); }
  [64, 192].forEach((x) => {
    if (id === 0) { g.fillStyle = '#d33'; g.beginPath(); g.arc(x, 64, 6, 0, 7); g.fill(); return; }
    g.fillStyle = '#f6f4ee'; g.beginPath(); g.arc(x, 64, 23, 0, 7); g.fill();
    g.fillStyle = '#111'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(id), x, 66);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const ballGeo = new THREE.SphereGeometry(R, 40, 28);
const _q = new THREE.Quaternion(), _a = new THREE.Vector3();

function Balls() {
  const refs = useRef([]);
  const materials = useMemo(() => Array.from({ length: 16 }, (_, id) => new THREE.MeshPhysicalMaterial({ map: ballTex(id), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 })), []);
  useEffect(() => () => materials.forEach((m) => { m.map.dispose(); m.dispose(); }), [materials]);
  useFrame((_, dt) => {
    for (let id = 0; id < 16; id++) {
      const mesh = refs.current[id]; if (!mesh) continue;
      const b = world.byId[id];
      if (!b) { mesh.visible = false; continue; }
      if (!b.on) {
        if (b.pocket && b.sink < 0.5) {
          b.sink += dt; const t = Math.min(1, b.sink / 0.4); mesh.visible = true;
          mesh.position.set(b.x + (b.pocket.x - b.x) * t * 0.85, R - t * 0.09, b.z + (b.pocket.z - b.z) * t * 0.85);
        } else mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const dx = b.x - mesh.position.x, dz = b.z - mesh.position.z, d = Math.hypot(dx, dz);
      if (d > 1e-6 && d < 0.3) { _a.set(dz, 0, -dx).normalize(); _q.setFromAxisAngle(_a, d / R); mesh.quaternion.premultiply(_q); }
      mesh.position.set(b.x, R, b.z);
    }
  });
  return <>{materials.map((mat, id) => <mesh key={id} ref={(r) => (refs.current[id] = r)} geometry={ballGeo} material={mat} castShadow receiveShadow />)}</>;
}

/* ---------- cue stick ---------- */
function Cue() {
  const g = useRef(), inner = useRef(), tipM = useMemo(() => std({ color: '#858B95', roughness: 0.8 }), []);
  const m = mats(), maple = useMemo(() => std({ color: '#e9c995', roughness: 0.35 }), []), butt = useMemo(() => std({ color: '#2b1608', roughness: 0.3, metalness: 0.15 }), []);
  useFrame(() => {
    const s = useGame.getState(), cue = world.byId[0];
    const vis = !!s.match && !s.paused && cue && cue.on && (s.phase === 'aim' || s.phase === 'stroke');
    g.current.visible = vis; if (!vis) return;
    g.current.position.set(cue.x, R, cue.z); g.current.rotation.y = -s.aim;
    const pull = s.phase === 'stroke' ? shot.pull : 0.03 + s.power * 0.2;
    inner.current.position.x = -(R + 0.012 + pull);
  });
  return (
    <group ref={g}>
      <group rotation-z={-0.07}>
        <group ref={inner}>
          <group rotation-z={-Math.PI / 2}>
            <mesh position={[0, 0.006, 0]} material={tipM} castShadow><cylinderGeometry args={[0.0055, 0.0058, 0.012, 16]} /></mesh>
            <mesh position={[0, -0.014, 0]}><cylinderGeometry args={[0.0058, 0.006, 0.022, 16]} /><meshStandardMaterial color="#f4f1e6" /></mesh>
            <mesh position={[0, -0.39, 0]} material={maple} castShadow><cylinderGeometry args={[0.006, 0.0105, 0.74, 20]} /></mesh>
            <mesh position={[0, -1.12, 0]} material={butt} castShadow><cylinderGeometry args={[0.0105, 0.0155, 0.72, 20]} /></mesh>
            <mesh position={[0, -1.48, 0]} material={m.dark}><cylinderGeometry args={[0.0157, 0.0157, 0.02, 20]} /></mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/* ---------- aim guide ---------- */
function AimGuide() {
  const o = useMemo(() => {
    const line = (color, op) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op })); l.frustumCulled = false; return l; };
    const ring = new THREE.Mesh(new THREE.RingGeometry(R * 0.86, R, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2;
    return { l1: line('#ffffff', 0.85), l2: line('#D5A84B', 0.95), ring };
  }, []);
  useFrame(() => {
    const s = useGame.getState(), cue = world.byId[0];
    const human = s.match && !s.match.players[s.match.cur].bot;
    const vis = !!(s.match && cue && cue.on && s.settings.aimGuide && s.phase === 'aim' && !s.paused && human);
    o.l1.visible = o.l2.visible = o.ring.visible = false; if (!vis) return;
    const tr = traceAim(world.balls, cue, s.aim), y = R;
    const p1 = o.l1.geometry.attributes.position; p1.setXYZ(0, cue.x, y, cue.z); p1.setXYZ(1, tr.end.x, y, tr.end.z); p1.needsUpdate = true; o.l1.visible = true;
    o.ring.position.set(tr.end.x, y, tr.end.z); o.ring.visible = true;
    if (tr.tdir) { const p2 = o.l2.geometry.attributes.position; p2.setXYZ(0, tr.tdir.ball.x, y, tr.tdir.ball.z); p2.setXYZ(1, tr.tdir.ball.x + tr.tdir.x * 0.45, y, tr.tdir.ball.z + tr.tdir.z * 0.45); p2.needsUpdate = true; o.l2.visible = true; }
  });
  return <group><primitive object={o.l1} /><primitive object={o.l2} /><primitive object={o.ring} /></group>;
}

/* ---------- camera rig: top / angled / shot cams with smooth transitions + responsive framing ---------- */
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3();
function CameraRig() {
  const { camera, size, gl } = useThree();
  const st = useRef({ pos: new THREE.Vector3(0, 3, 0.3), tgt: new THREE.Vector3(), up: new THREE.Vector3(0, 0, -1), zoom: 1, init: false });
  useEffect(() => {
    const el = gl.domElement, w = (e) => { e.preventDefault(); st.current.zoom = clamp(st.current.zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.6, 1.5); };
    el.addEventListener('wheel', w, { passive: false }); return () => el.removeEventListener('wheel', w);
  }, [gl]);
  useFrame((_, dt) => {
    const g = useGame.getState(), s = st.current, asp = size.width / size.height, tn = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const cue = world.byId[0] || { x: 0, z: 0 };
    if (g.cam === 'top') {
      const portrait = asp < 1.15;
      const h = (portrait ? Math.max(1.55 / tn, 0.9 / (tn * asp)) : Math.max(1.6 / (tn * asp), 0.92 / tn)) * s.zoom;
      _u.set(portrait ? 1 : 0, 0, portrait ? 0 : -1); _t.set(0, 0, 0); _p.set(0, h, 0).addScaledVector(_u, -0.22 * h * 0.12 - 0.05);
    } else if (g.cam === 'angle') {
      const k = Math.max(1, 1.15 / asp) * s.zoom; _u.set(0, 1, 0); _t.set(0, 0, 0); _p.set(0, 1.4 * k, 1.95 * k);
    } else {
      const ca = Math.cos(g.aim), sa = Math.sin(g.aim), k = s.zoom; _u.set(0, 1, 0);
      _p.set(cue.x - ca * 0.95 * k, 0.45 * k, cue.z - sa * 0.95 * k); _t.set(cue.x + ca * 0.9, 0, cue.z + sa * 0.9);
    }
    const f = s.init ? 1 - Math.exp(-5 * dt) : 1; s.init = true;
    s.pos.lerp(_p, f); s.tgt.lerp(_t, f); s.up.lerp(_u, f);
    camera.position.copy(s.pos); camera.up.copy(s.up).normalize(); camera.lookAt(s.tgt);
  });
  return null;
}

/* ---------- pointer input (mouse + touch): aim / ball-in-hand placement ---------- */
function InputPlane() {
  // Aim phase: press+drag = aim (locked on release). Press near the cue ball and drag BACK = set power, release = shoot.
  // Ball-in-hand: move/drag to place, release to drop. Hover alone never changes the aim.
  const drag = useRef(null);
  useEffect(() => { const up = () => { drag.current = null; }; window.addEventListener('pointerup', up); window.addEventListener('blur', up); return () => { window.removeEventListener('pointerup', up); window.removeEventListener('blur', up); }; }, []);
  const handle = (e, kind) => {
    e.stopPropagation();
    const g = useGame.getState(); if (g.screen !== 'game' || g.paused || !g.match || g.match.players[g.match.cur].bot) return;
    const cue = world.byId[0], p = e.point;
    if (g.phase === 'aim') {
      const d = Math.hypot(p.x - cue.x, p.z - cue.z);
      if (kind === 'down') drag.current = { mode: d < 0.14 ? 'pull' : 'aim' };
      const dr = drag.current; if (!dr) return;
      if (dr.mode === 'aim') { if (d > 0.03) g.setAim(Math.atan2(p.z - cue.z, p.x - cue.x)); }
      else if (d > 0.02) { g.setAim(Math.atan2(cue.z - p.z, cue.x - p.x)); g.setPower((d - 0.04) / 0.5); }
      if (kind === 'up') { drag.current = null; if (dr.mode === 'pull' && useGame.getState().power > 0.1 && d > 0.1) g.shoot(); }
    } else if (g.phase === 'place') {
      const x = clamp(p.x, -L / 2 + R + 0.01, L / 2 - R - 0.01), z = clamp(p.z, -W / 2 + R + 0.01, W / 2 - R - 0.01);
      if (isFree(x, z, 0)) { cue.x = x; cue.z = z; }
      if (kind === 'up' && isFree(cue.x, cue.z, 0)) g.confirmPlace();
    }
  };
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, R, 0]} onPointerMove={(e) => handle(e, 'move')} onPointerDown={(e) => handle(e, 'down')} onPointerUp={(e) => handle(e, 'up')}>
      <planeGeometry args={[8, 6]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

export default function Scene() {
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 40, near: 0.05, far: 40, position: [0, 3, 0.3] }} gl={{ antialias: true, powerPreference: 'high-performance' }} style={{ touchAction: 'none' }}>
      <color attach="background" args={['#101318']} />
      <ambientLight intensity={0.35} />
      <spotLight position={[0, 3.2, 0]} angle={0.85} penumbra={0.7} intensity={55} decay={2} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-camera-near={1} shadow-camera-far={6} />
      <directionalLight position={[2, 3, 2]} intensity={0.5} />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.5} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[4, 1.5, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[5, 1, -2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} />
      </Environment>
      <Room /><Table /><Balls /><Cue /><AimGuide /><CameraRig /><InputPlane /><Controller />
    </Canvas>
  );
}

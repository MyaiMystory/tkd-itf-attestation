import * as THREE from 'three';
import { createAthlete, setLook, poseAthlete } from '../../src/components/athlete/rig';
import { buildKeys, poseAt } from '../../src/tul/pose';
import * as CJ from '../../src/tul/chonji';
const Q = new URLSearchParams(location.search); const W = Number(Q.get('w') ?? 1100), H = Number(Q.get('h') ?? 1600);
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.setClearColor(0, 0); document.body.appendChild(r.domElement);
const sc = new THREE.Scene();
sc.add(new THREE.HemisphereLight('#ffffff', '#8a8070', 1.0));
const d = new THREE.DirectionalLight('#fff', 1.5); d.position.set(2.5, 5, 3.5); sc.add(d);
const d2 = new THREE.DirectionalLight('#fff', 0.45); d2.position.set(-3, 2.5, 2); sc.add(d2);
sc.add(new THREE.AmbientLight('#fff', Number(new URLSearchParams(location.search).get('amb') ?? 0)));
const a = createAthlete(); setLook(a, null, '#141414'); sc.add(a.group);
const mode = new URLSearchParams(location.search).get('pose');
(window as any).info = Object.keys(CJ);
if (mode === 'ready') { const keys = buildKeys((CJ as any).CHON_JI); poseAthlete(a, poseAt(keys, Number(new URLSearchParams(location.search).get('p') ?? 0))); }
const th = Number(new URLSearchParams(location.search).get('thumb') ?? 1); a.bones.forEach((b) => { if (/^finger1-2\./.test(b.name)) b.scale.setScalar(th); });
a.group.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(a.group);
(window as any).box = [box.min.toArray(), box.max.toArray()];
const cam = new THREE.PerspectiveCamera(20, W / H, 0.05, 100);
const cy = (box.min.y + box.max.y) / 2, hh = (box.max.y - box.min.y) / 2 * 1.06;
let dist = hh / Math.tan((10 * Math.PI) / 180);
const az = Number(Q.get('az') ?? 0) * Math.PI / 180, el = Number(Q.get('el') ?? 0) * Math.PI / 180;
const tgt = new THREE.Vector3(0, cy, 0);
const bn = Q.get('bone'); if (bn) { a.bones.find((x) => x.name === bn)!.getWorldPosition(tgt); const o = (Q.get('off') ?? '0,0,0').split(',').map(Number); tgt.add(new THREE.Vector3(o[0], o[1], o[2])); dist = Number(Q.get('dist') ?? 1); }
cam.position.set(tgt.x + Math.sin(az) * Math.cos(el) * dist, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(az) * Math.cos(el) * dist); cam.lookAt(tgt);
const fs = Q.get('fist');
const pm = Q.get('palm');
const ft = Q.get('foot');
if (ft) {
  const B = (n: string) => { const v = new THREE.Vector3(); a.bones.find((x) => x.name === n)!.getWorldPosition(v); return v; };
  const ank = B('foot.' + ft);
  const fwd = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0), out = new THREE.Vector3(ft === 'R' ? -1 : 1, 0, 0);
  tgt.copy(ank).addScaledVector(fwd, Number(Q.get('fwd') ?? 0.07)); tgt.y = Number(Q.get('ty') ?? 0.04);
  const view = Q.get('view') ?? 'sole';
  const dirs: Record<string, [THREE.Vector3, THREE.Vector3]> = {
    sole: [up.clone().negate(), fwd], top: [up.clone().multiplyScalar(0.9).addScaledVector(fwd, 0.45).normalize(), fwd],
    outer: [out, up], inner: [out.clone().negate(), up], back: [fwd.clone().negate().addScaledVector(up, 0.25).normalize(), up],
  };
  const [dv, uv] = dirs[view];
  const dd = Number(Q.get('dist') ?? 1.6);
  cam.fov = 12; cam.up.copy(uv); cam.near = dd - 0.25; cam.far = dd + Number(Q.get('clip') ?? 0.15); cam.updateProjectionMatrix();
  cam.position.copy(tgt).addScaledVector(dv, dd); cam.lookAt(tgt);
  const hl = new THREE.DirectionalLight('#fff', Number(Q.get('hl') ?? 1.5)); hl.position.copy(cam.position); sc.add(hl);
  // the pants cover the ankle: hide cloth for sole/side close-ups
}
if (pm) {
  const B = (n: string) => { const v = new THREE.Vector3(); a.bones.find((x) => x.name === n)!.getWorldPosition(v); return v; };
  const w = B('wrist.' + pm), f = B('finger3-1.' + pm).sub(w).normalize();
  const sd = B('finger2-1.' + pm).sub(B('finger5-1.' + pm)).normalize();
  const nrm = new THREE.Vector3().crossVectors(f, sd).normalize().multiplyScalar(Number(Q.get('flip') ?? 1));
  tgt.copy(w).addScaledVector(f, Number(Q.get('fwd') ?? 0.08));
  const rot = Number(Q.get('rot') ?? 0) * Math.PI / 180;
  const dirv = nrm.clone().applyAxisAngle(f, rot);
  cam.fov = 12; cam.up.copy(f); const dd = Number(Q.get('dist') ?? 1.2); cam.far = dd + 0.2; cam.updateProjectionMatrix();
  cam.position.copy(tgt).addScaledVector(dirv, dd); cam.lookAt(tgt);
  const hl = new THREE.DirectionalLight('#fff', Number(Q.get('hl') ?? 0.9)); hl.position.copy(cam.position); sc.add(hl);
  cam.updateMatrixWorld(true);
  const pr = (v: THREE.Vector3) => { const q = v.clone().project(cam); return [+(q.x * 0.5 + 0.5).toFixed(4), +(0.5 - q.y * 0.5).toFixed(4)]; };
  const mk: Record<string, number[]> = { w: pr(w) };
  for (let i = 1; i <= 5; i++) for (let j = 1; j <= 3; j++) mk[`f${i}${j}`] = pr(B(`finger${i}-${j}.` + pm));
  (window as any).marks = mk;
}
if (fs) {
  const B = (n: string) => { const v = new THREE.Vector3(); a.bones.find((x) => x.name === n)!.getWorldPosition(v); return v; };
  const w = B('wrist.' + fs), f = w.clone().sub(B('lowerarm01.' + fs)).normalize();
  const up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3().crossVectors(f, up).normalize();
  tgt.copy(w).addScaledVector(f, Number(Q.get('fwd') ?? 0.05));
  (window as any)._f = f;
  const ya = Number(Q.get('ya') ?? 90) * Math.PI / 180, e2 = Number(Q.get('el') ?? 0) * Math.PI / 180; // ya: 0 = looking at the knuckles head-on, 90 = from the side
  const dirv = f.clone().multiplyScalar(Math.cos(ya)).addScaledVector(s, Math.sin(ya)).multiplyScalar(Math.cos(e2)).addScaledVector(up, Math.sin(e2));
  const dd = Number(Q.get('dist') ?? 1.6);
  cam.fov = 12; cam.far = dd + Number(Q.get('clip') ?? 0.13); cam.updateProjectionMatrix();
  cam.position.copy(tgt).addScaledVector(dirv, dd); cam.lookAt(tgt);
  const hl = new THREE.DirectionalLight('#fff', Number(Q.get('hl') ?? 0.9)); hl.position.copy(cam.position); hl.target.position.copy(tgt); sc.add(hl); sc.add(hl.target);
  cam.updateMatrixWorld(true);
  const pr = (v: THREE.Vector3) => { const q = v.clone().project(cam); return [+(q.x * 0.5 + 0.5).toFixed(4), +(0.5 - q.y * 0.5).toFixed(4)]; };
  const k2 = B('finger2-1.' + fs), k3 = B('finger3-1.' + fs), k5 = B('finger5-1.' + fs);
  (window as any).marks = { k2: pr(k2), k3: pr(k3), k5: pr(k5), w: pr(w), f2: pr(B('finger2-2.' + fs)), f3: pr(B('finger3-2.' + fs)), f5: pr(B('finger5-2.' + fs)) };
}
if (Q.get('nocloth')) a.parts.forEach((p) => { if (p.mat === 'cloth' || p.mat === 'belt') p.mesh.visible = false; });
r.render(sc, cam);
// project bone heads to image coords for overlay anchors
const out: Record<string, number[]> = {};
a.bones.forEach((b) => { const v = new THREE.Vector3(); b.getWorldPosition(v); v.project(cam); out[b.name] = [+(v.x * 0.5 + 0.5).toFixed(4), +(0.5 - v.y * 0.5).toFixed(4)]; });
(window as any).bones = out; (window as any).done = true;

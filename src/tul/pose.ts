/**
 * Rule-based pose engine for a tul (pattern).
 * A pattern is a list of moves; each move gives the moving foot, direction, stance, technique.
 * Feet positions follow the ITF stance rules; legs and arms are solved with 2-bone IK.
 * This is a teaching approximation. Production animation should come from motion capture (see README).
 */
import { Vector3 } from 'three';

export type Foot = 'L' | 'R';
export type Dir = 'A' | 'B' | 'C' | 'D';
export type Stance = 'W' | 'L' | 'P'; // walking (gunnun), L-stance (niunja, named after REAR foot), parallel ready
export type Tech = 'low' | 'punch' | 'inner' | 'ready';
/** [movingFoot, toDir, turn, stance, frontFoot, technique, arm] */
export type MoveSpec = [Foot, Dir, 0 | 'cw' | 'back', Stance, Foot | null, Tech, Foot | null];

export const DIR: Record<Dir, number> = { D: 0, B: 90, A: -90, C: 180 };
const D2R = Math.PI / 180;
export const L_THIGH = 0.46, L_SHIN = 0.46, ANK = 0.08, L_UP = 0.3, L_FORE = 0.29;

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const side = (f: Foot) => (f === 'R' ? 1 : -1);
/** Forward and right vectors for a facing angle (degrees; 0 = D, +90 = turn left). */
export function frame(th: number) {
  const t = th * D2R;
  return { F: V(Math.sin(t), 0, Math.cos(t)), R: V(-Math.cos(t), 0, Math.sin(t)) };
}

function stanceOffset(type: Stance, foot: Foot, front: Foot | null, th: number) {
  const { F, R } = frame(th);
  const s = side(foot);
  if (type === 'P') return R.multiplyScalar(s * 0.17);
  const f = foot === front ? 1 : -1;
  if (type === 'W') return F.multiplyScalar((f * 0.74) / 2).add(R.multiplyScalar((s * 0.3) / 2));
  return F.multiplyScalar((f * 0.66) / 2).add(R.multiplyScalar(s * 0.03));
}
function footYaw(type: Stance, foot: Foot, front: Foot | null, th: number) {
  if (type === 'P') return th;
  const s = side(foot);
  if (type === 'W') return foot === front ? th : th - s * 22; // rear foot out ≤25°
  return foot === front ? th + s * 12 : th - s * 75; // L-stance: both feet turned in ~15°
}

export interface Key {
  n: number;
  mov: Foot | null;
  feet: Record<Foot, Vector3>;
  yaw: Record<Foot, number>;
  th: number;
  st: Stance;
  front: Foot | null;
  tech: Tech;
  arm: Foot | null;
  torso: number;
  pel: Vector3;
  half: boolean;
  h: number;
  spec: MoveSpec | null;
}

function hipPos(pel: Vector3, h: number, torso: number, s: number) {
  return V(pel.x, h, pel.z).add(frame(torso).R.multiplyScalar(s * 0.1));
}
export function ankleOf(foot: Vector3, yawDeg: number) {
  return foot.clone().sub(frame(yawDeg).F.multiplyScalar(0.05)).setY(ANK);
}
function solveHeight(k: Key) {
  const Lleg = L_THIGH + L_SHIN;
  const want = k.st === 'W' ? 0.985 : k.st === 'L' ? 0.93 : 0.975;
  let best = 1.0;
  for (const f of ['L', 'R'] as Foot[]) {
    const hp = hipPos(k.pel, 0, k.torso, side(f)), an = ankleOf(k.feet[f], k.yaw[f]);
    const dx = Math.hypot(hp.x - an.x, hp.z - an.z);
    best = Math.min(best, an.y + Math.sqrt(Math.max(0.01, (Lleg * want) ** 2 - dx * dx)));
  }
  return best;
}
function makeKey(n: number, spec: MoveSpec | null, mov: Foot | null, feet: Record<Foot, Vector3>, yaw: Record<Foot, number>, th: number, st: Stance, front: Foot | null, tech: Tech, arm: Foot | null): Key {
  const half = tech === 'low' || tech === 'inner';
  const s = arm ? side(arm) : 0;
  const torso = th + (half ? s * 45 : 0);
  let pel: Vector3;
  if (st === 'P' || !front) pel = feet.L.clone().add(feet.R).multiplyScalar(0.5);
  else {
    const rear: Foot = front === 'L' ? 'R' : 'L';
    pel = feet[rear].clone().lerp(feet[front], st === 'W' ? 0.58 : 0.32); // L-stance: 70% on rear leg
  }
  const k: Key = { n, mov, feet, yaw, th, st, front, tech, arm, torso, pel, half, h: 0, spec };
  k.h = solveHeight(k);
  return k;
}

export function buildKeys(seq: (MoveSpec | null)[]): Key[] {
  const keys: Key[] = [];
  let th = 0;
  let feet: Record<Foot, Vector3> = { L: V(0.17, 0, 0), R: V(-0.17, 0, 0) };
  let yaw: Record<Foot, number> = { L: 0, R: 0 };
  keys.push(makeKey(0, null, null, feet, yaw, th, 'P', null, 'ready', null));
  for (let i = 1; i < seq.length; i++) {
    const spec = seq[i]!;
    const [mov, dir, turn, st, front, tech, arm] = spec;
    let d = ((((DIR[dir] - th) % 360) + 540) % 360) - 180;
    if (turn === 'cw' && d > 0) d -= 360;
    if (turn === 'cw' && d === 0) d = -360;
    if (turn !== 'cw' && turn !== 'back' && d < 0 && Math.abs(d) >= 180) d += 360;
    th += d;
    const stat: Foot = mov === 'L' ? 'R' : 'L';
    const center = feet[stat].clone().sub(stanceOffset(st, stat, front, th));
    const nf = { [stat]: feet[stat].clone(), [mov]: center.clone().add(stanceOffset(st, mov, front, th)) } as Record<Foot, Vector3>;
    const ny: Record<Foot, number> = { L: footYaw(st, 'L', front, th), R: footYaw(st, 'R', front, th) };
    keys.push(makeKey(i, spec, mov, nf, ny, th, st, front, tech, arm));
    feet = nf;
    yaw = ny;
  }
  return keys;
}

// ---- arm targets in the FACING frame, origin = neck base; x right, y up, z forward
interface ArmT { t: Vector3; p: Vector3 }
function rotY(v: Vector3, deg: number) {
  const t = deg * D2R, c = Math.cos(t), s = Math.sin(t);
  return V(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}
const hipFist = (sd: number, off: number) => rotY(V(sd * 0.17, -0.45, 0.04), off);
function armTargets(k: Key, prep: boolean): Record<Foot, ArmT> {
  if (k.tech === 'ready' || !k.arm)
    return { R: { t: V(0.12, -0.47, 0.2), p: V(1, -0.3, -0.4) }, L: { t: V(-0.12, -0.47, 0.2), p: V(-1, -0.3, -0.4) } };
  const s = side(k.arm), off = k.torso - k.th;
  const A = k.arm, P: Foot = A === 'L' ? 'R' : 'L';
  const a = {} as Record<Foot, ArmT>;
  const hipP = { t: hipFist(-s, off), p: V(-s * 0.3, -0.2, -1) };
  if (k.tech === 'punch') {
    if (prep) { a[A] = { t: hipFist(s, off), p: V(s * 0.3, -0.2, -1) }; a[P] = { t: V(-s * 0.04, -0.06, 0.52), p: V(-s * 0.6, -1, 0) }; }
    else { a[A] = { t: V(0, -0.03, 0.62), p: V(s * 0.6, -1, 0) }; a[P] = hipP; }
  } else if (k.tech === 'low') {
    if (prep) { a[A] = { t: rotY(V(-s * 0.14, -0.02, 0.12), off), p: V(s * 0.3, -1, 0) }; a[P] = { t: V(-s * 0.02, -0.48, 0.36), p: V(-s * 0.6, -1, 0) }; }
    else { a[A] = { t: V(s * 0.2, -0.6, 0.4), p: V(s, -0.1, -0.2) }; a[P] = hipP; }
  } else {
    if (prep) { a[A] = { t: rotY(V(-s * 0.14, -0.4, 0.16), off), p: V(s * 0.6, -0.5, -0.3) }; a[P] = { t: V(-s * 0.06, -0.08, 0.5), p: V(-s * 0.6, -1, 0) }; }
    else { a[A] = { t: V(s * 0.2, -0.04, 0.38), p: V(s * 0.4, -1, 0.1) }; a[P] = hipP; }
  }
  return a;
}

/** Two-bone IK: returns the middle joint (knee/elbow) and the clamped end point. */
export function ik(A: Vector3, T: Vector3, l1: number, l2: number, pole: Vector3) {
  const d0 = T.clone().sub(A);
  let d = d0.length();
  const u = d0.normalize();
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.002);
  const a = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sn = Math.sqrt(Math.max(0, 1 - a * a));
  let p = pole.clone().sub(u.clone().multiplyScalar(u.dot(pole)));
  if (p.lengthSq() < 1e-6) p = V(0, 1, 0).cross(u);
  p.normalize();
  const M = A.clone().add(u.clone().multiplyScalar(l1 * a)).add(p.multiplyScalar(l1 * sn));
  return { M, E: A.clone().add(u.multiplyScalar(d)) };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Pose {
  feet: Record<Foot, Vector3>;
  yaw: Record<Foot, number>;
  lift: Record<Foot, number>;
  th: number;
  torso: number;
  pel: Vector3;
  h: number;
  arms: Record<Foot, ArmT>;
  key: Key;
}

/** Pose at timeline position p (0 .. keys.length-1). 78% of each segment moves, the rest holds. */
export function poseAt(keys: Key[], p: number): Pose {
  p = Math.max(0, Math.min(keys.length - 1, p));
  let i = Math.floor(p);
  if (i >= keys.length - 1) i = keys.length - 2;
  const raw = p - i, u = Math.min(1, raw / 0.78), e = ease(u);
  const k0 = keys[i], k1 = keys[i + 1];
  const feet = {} as Record<Foot, Vector3>, yaw = {} as Record<Foot, number>, lift = {} as Record<Foot, number>;
  for (const f of ['L', 'R'] as Foot[]) {
    yaw[f] = lerp(k0.yaw[f], k1.yaw[f], e);
    if (k1.mov === f) {
      // moving foot passes close to the supporting foot
      const stat: Foot = f === 'L' ? 'R' : 'L', p0 = k0.feet[f], p1 = k1.feet[f];
      const mid = k0.feet[stat].clone().lerp(k1.feet[stat], 0.5).add(frame(lerp(k0.th, k1.th, 0.5)).R.multiplyScalar(side(f) * 0.12));
      const c = mid.clone().multiplyScalar(2).sub(p0.clone().add(p1).multiplyScalar(0.5));
      const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, cc = e * e;
      feet[f] = V(p0.x * a + c.x * b + p1.x * cc, 0, p0.z * a + c.z * b + p1.z * cc);
      lift[f] = 0.07 * Math.sin(Math.PI * e);
    } else {
      feet[f] = k0.feet[f].clone().lerp(k1.feet[f], e);
      lift[f] = 0;
    }
  }
  // sine wave: small dip, rise mid-step, drop into the stance
  const wave = k1.mov ? 0.06 * Math.sin(Math.PI * e) - (u < 0.25 ? 0.02 * Math.sin(Math.PI * Math.min(1, u * 4)) : 0) : 0;
  const A0 = armTargets(k0, false), Ap = armTargets(k1, true), A1 = armTargets(k1, false);
  const arms = {} as Record<Foot, ArmT>;
  for (const sd of ['L', 'R'] as Foot[]) {
    const from = A0[sd], mid = Ap[sd], to = A1[sd];
    if (u < 0.55) { const t = ease(u / 0.55); arms[sd] = { t: from.t.clone().lerp(mid.t, t), p: from.p.clone().lerp(mid.p, t) }; }
    else { const t = ease((u - 0.55) / 0.45); arms[sd] = { t: mid.t.clone().lerp(to.t, t), p: mid.p.clone().lerp(to.p, t) }; }
  }
  return {
    feet, yaw, lift,
    th: lerp(k0.th, k1.th, e),
    torso: lerp(k0.torso, k1.torso, e),
    pel: k0.pel.clone().lerp(k1.pel, e),
    h: lerp(k0.h, k1.h, e) + wave,
    arms,
    key: keys[raw >= 0.5 ? i + 1 : i],
  };
}

export interface Joints {
  hip: Vector3; neck: Vector3; head: Vector3;
  leg: Record<Foot, { hip: Vector3; knee: Vector3; ankle: Vector3 }>;
  arm: Record<Foot, { shoulder: Vector3; elbow: Vector3; fist: Vector3 }>;
}
/** World-space joint positions for a pose. */
export function solveJoints(P: Pose): Joints {
  const hip = V(P.pel.x, P.h, P.pel.z), neck = hip.clone().add(V(0, 0.5, 0));
  const TR = frame(P.torso).R, { F: FF, R: FR } = frame(P.th);
  const leg = {} as Joints['leg'], arm = {} as Joints['arm'];
  for (const f of ['L', 'R'] as Foot[]) {
    const s = side(f);
    const h = hip.clone().add(TR.clone().multiplyScalar(s * 0.1));
    const an = ankleOf(P.feet[f], P.yaw[f]).add(V(0, P.lift[f], 0));
    const r = ik(h, an, L_THIGH, L_SHIN, frame(P.yaw[f]).F.add(V(0, 0.15, 0)));
    leg[f] = { hip: h, knee: r.M, ankle: r.E };
    const sh = neck.clone().add(TR.clone().multiplyScalar(s * 0.2)).add(V(0, -0.03, 0));
    const a = P.arms[f];
    const T = neck.clone().add(FR.clone().multiplyScalar(a.t.x)).add(V(0, a.t.y, 0)).add(FF.clone().multiplyScalar(a.t.z));
    const pole = FR.clone().multiplyScalar(a.p.x).add(V(0, a.p.y, 0)).add(FF.clone().multiplyScalar(a.p.z));
    const ra = ik(sh, T, L_UP, L_FORE, pole);
    arm[f] = { shoulder: sh, elbow: ra.M, fist: ra.E };
  }
  return { hip, neck, head: neck.clone().add(V(0, 0.19, 0)), leg, arm };
}

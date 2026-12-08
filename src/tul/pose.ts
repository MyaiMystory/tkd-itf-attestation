/**
 * Rule-based pose engine for a tul (pattern).
 * A pattern is a list of moves; each move gives the moving foot, direction, stance, technique.
 * Feet positions follow the ITF stance rules; legs and arms are solved with 2-bone IK.
 * This is a teaching approximation. Production animation should come from motion capture (see README).
 */
import { Vector3 } from 'three';
import athlete from '../components/athlete/athleteData';
import { ARM_CURVE, LEG_CURVE, MEAN_MOVE_SECONDS, WAVE_CURVE, sample } from './rhythm';

export type Foot = 'L' | 'R';
export type Dir = 'A' | 'B' | 'C' | 'D';
export type Stance = 'W' | 'L' | 'P'; // walking (gunnun), L-stance (niunja, named after REAR foot), parallel ready
export type Tech = 'low' | 'punch' | 'inner' | 'ready';
/** [movingFoot, toDir, turn, stance, frontFoot, technique, arm] */
export type MoveSpec = [Foot, Dir, 0 | 'cw' | 'back', Stance, Foot | null, Tech, Foot | null];

export const DIR: Record<Dir, number> = { D: 0, B: 90, A: -90, C: 180 };
const D2R = Math.PI / 180;
/** Body measurements of the 3D athlete (metres), so stances and IK match the model. */
const DIM = athlete.dims;
export const L_THIGH = DIM.thigh, L_SHIN = DIM.shin, ANK = DIM.ankle, HIP_HALF = DIM.hipHalf;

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
  /** seconds from the previous impact to this one (real tempo of the pattern) */
  dur: number;
}

function hipPos(pel: Vector3, h: number, torso: number, s: number) {
  return V(pel.x, h, pel.z).add(frame(torso).R.multiplyScalar(s * HIP_HALF));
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
  const k: Key = { n, mov, feet, yaw, th, st, front, tech, arm, torso, pel, half, h: 0, spec, dur: n === 1 ? 1.45 : st === 'P' ? 2.6 : MEAN_MOVE_SECONDS };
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
/** t = fist target, p = elbow pole, b = direction the back of the hand faces */
export interface ArmT { t: Vector3; p: Vector3; b: Vector3 }
function rotY(v: Vector3, deg: number) {
  const t = deg * D2R, c = Math.cos(t), s = Math.sin(t);
  return V(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}
const hipFist = (sd: number, off: number) => rotY(V(sd * 0.17, -0.47, 0.04), off);
const UP = () => V(0, 1, 0), DOWN = () => V(0, -1, 0), FWD = () => V(0, 0, 1);
function armTargets(k: Key, prep: boolean): Record<Foot, ArmT> {
  if (k.tech === 'ready' || !k.arm)
    return { R: { t: V(0.11, -0.5, 0.2), p: V(1, -0.3, -0.4), b: FWD() }, L: { t: V(-0.11, -0.5, 0.2), p: V(-1, -0.3, -0.4), b: FWD() } };
  const s = side(k.arm), off = k.torso - k.th;
  const A = k.arm, P: Foot = A === 'L' ? 'R' : 'L';
  const a = {} as Record<Foot, ArmT>;
  // reaction hand pulled back to the hip, palm up
  const hipP = { t: hipFist(-s, off), p: V(-s * 0.3, -0.2, -1), b: DOWN() };
  if (k.tech === 'punch') {
    if (prep) { a[A] = { t: hipFist(s, off), p: V(s * 0.3, -0.2, -1), b: DOWN() }; a[P] = { t: V(-s * 0.04, -0.08, 0.5), p: V(-s * 0.6, -1, 0), b: UP() }; }
    else { a[A] = { t: V(0, -0.06, 0.58), p: V(s * 0.6, -1, 0), b: UP() }; a[P] = hipP; }
  } else if (k.tech === 'low') {
    if (prep) { a[A] = { t: rotY(V(-s * 0.14, -0.04, 0.12), off), p: V(s * 0.3, -1, 0), b: FWD() }; a[P] = { t: V(-s * 0.02, -0.5, 0.34), p: V(-s * 0.6, -1, 0), b: UP() }; }
    else { a[A] = { t: V(s * 0.2, -0.6, 0.36), p: V(s, -0.1, -0.2), b: V(s, 0.2, 0.4) }; a[P] = hipP; }
  } else {
    if (prep) { a[A] = { t: rotY(V(-s * 0.14, -0.42, 0.16), off), p: V(s * 0.6, -0.5, -0.3), b: UP() }; a[P] = { t: V(-s * 0.06, -0.1, 0.48), p: V(-s * 0.6, -1, 0), b: UP() }; }
    else { a[A] = { t: V(s * 0.2, -0.06, 0.36), p: V(s * 0.4, -1, 0.1), b: V(s * 0.3, 0, 1) }; a[P] = hipP; }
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
  /** where the eyes look (degrees): the head turns to the new direction before the body moves */
  look: number;
  pel: Vector3;
  h: number;
  arms: Record<Foot, ArmT>;
  key: Key;
  /** 1 at the moment of impact (sharp exhale), fading to 0 over the first part of the hold */
  impact: number;
}

const smooth = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
const BODY_H = DIM.hipY + DIM.neckAboveHip + DIM.headAboveNeck - DIM.ankle;

/**
 * Pose at timeline position p (0 .. keys.length-1). Integer positions are the moments of impact.
 * Inside a segment the timing follows the measured rhythm (rhythm.ts): hold with focus, the head turns,
 * the step with the sine wave, slow chamber of the hands and the snap at the very end.
 */
export function poseAt(keys: Key[], p: number): Pose {
  p = Math.max(0, Math.min(keys.length - 1, p));
  let i = Math.floor(p);
  if (i >= keys.length - 1) i = keys.length - 2;
  const raw = p - i;
  const k0 = keys[i], k1 = keys[i + 1];
  const closing = k1.st === 'P'; // return to the ready posture: calm, no snap
  const e = closing ? smooth((raw - 0.45) / 0.5) : sample(LEG_CURVE, raw);
  const a = closing ? e : sample(ARM_CURVE, raw);
  const feet = {} as Record<Foot, Vector3>, yaw = {} as Record<Foot, number>, lift = {} as Record<Foot, number>;
  for (const f of ['L', 'R'] as Foot[]) {
    yaw[f] = lerp(k0.yaw[f], k1.yaw[f], e);
    if (k1.mov === f) {
      // moving foot passes close to the supporting foot
      const stat: Foot = f === 'L' ? 'R' : 'L', p0 = k0.feet[f], p1 = k1.feet[f];
      const mid = k0.feet[stat].clone().lerp(k1.feet[stat], 0.5).add(frame(lerp(k0.th, k1.th, 0.5)).R.multiplyScalar(side(f) * 0.12));
      const c = mid.clone().multiplyScalar(2).sub(p0.clone().add(p1).multiplyScalar(0.5));
      const w0 = (1 - e) * (1 - e), w1 = 2 * (1 - e) * e, w2 = e * e;
      feet[f] = V(p0.x * w0 + c.x * w1 + p1.x * w2, 0, p0.z * w0 + c.z * w1 + p1.z * w2);
      lift[f] = 0.05 * Math.sin(Math.PI * e);
    } else {
      feet[f] = k0.feet[f].clone().lerp(k1.feet[f], e);
      lift[f] = 0;
    }
  }
  const th = lerp(k0.th, k1.th, e);
  // hips and shoulders stay back and rotate into the technique together with the hands
  const torso = th + lerp(k0.torso - k0.th, k1.torso - k1.th, a);
  // the weight stays over the supporting foot while the other one travels
  let pel = k0.pel.clone().lerp(k1.pel, e);
  if (k1.mov) {
    const mv = k1.mov, st: Foot = mv === 'L' ? 'R' : 'L';
    const frac = (k: Key) => {
      const d = k.feet[mv].clone().sub(k.feet[st]);
      return d.lengthSq() < 1e-6 ? 0.5 : k.pel.clone().sub(k.feet[st]).dot(d) / d.lengthSq();
    };
    pel = feet[st].clone().lerp(feet[mv], lerp(frac(k0), frac(k1), e));
  }
  // sine wave (down, up, down), limited by what the legs can reach
  let h = lerp(k0.h, k1.h, e) + (closing ? 0 : sample(WAVE_CURVE, raw) * BODY_H * 0.85);
  for (const f of ['L', 'R'] as Foot[]) {
    const hp = hipPos(pel, 0, torso, side(f)), an = ankleOf(feet[f], yaw[f]);
    const dx = Math.hypot(hp.x - an.x, hp.z - an.z), reach = (L_THIGH + L_SHIN) * 0.992;
    h = Math.min(h, an.y + lift[f] + Math.sqrt(Math.max(0.01, reach * reach - dx * dx)));
  }
  const A0 = armTargets(k0, false), Ap = armTargets(k1, true), A1 = armTargets(k1, false);
  const arms = {} as Record<Foot, ArmT>;
  const mix = (x: ArmT, y: ArmT, t: number): ArmT => ({ t: x.t.clone().lerp(y.t, t), p: x.p.clone().lerp(y.p, t), b: x.b.clone().lerp(y.b, t) });
  for (const sd of ['L', 'R'] as Foot[]) arms[sd] = a < 0.55 ? mix(A0[sd], Ap[sd], smooth(a / 0.55)) : mix(Ap[sd], A1[sd], (a - 0.55) / 0.45);
  // gaze leads: during the hold the head turns towards the next direction (at most ~80 degrees ahead of the body)
  const lead = smooth((raw - 0.2) / 0.18);
  let look = lerp(k0.th, k1.th, Math.max(lead, e));
  look = Math.max(torso - 80, Math.min(torso + 80, look));
  return { feet, yaw, lift, th, torso, look, pel, h, arms, key: keys[raw >= 0.5 ? i + 1 : i], impact: i > 0 && k0.st !== 'P' ? Math.max(0, 1 - raw / 0.16) : 0 };
}

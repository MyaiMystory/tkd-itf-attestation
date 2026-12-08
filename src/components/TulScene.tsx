import { useMemo, useRef, type MutableRefObject } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import * as THREE from 'three';
import { frame, poseAt, solveJoints, type Key, type Pose } from '../tul/pose';
import { Canvas, useFrame } from './fiber';

export type BodyPart = 'legs' | 'arms' | 'body' | 'head' | null;
export interface Orbit { az: number; el: number; dist: number; follow: boolean }
export interface Timeline { pos: number; playing: boolean; speed: number }

interface Props {
  keys: Key[];
  timeline: MutableRefObject<Timeline>;
  orbit: MutableRefObject<Orbit>;
  highlight: BodyPart;
  belt: string;
  onTick: (pos: number, key: Key, ended: boolean) => void;
}

const UP = new THREE.Vector3(0, 1, 0);
const WHITE = '#f3f1ec', SKIN = '#e0b08a', HL = '#d8262c';

function Limb({ name, r, color }: { name: string; r: number; color: string }) {
  return (
    <mesh name={name} castShadow>
      <cylinderGeometry args={[r, r * 0.92, 1, 14]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}
function Ball({ name, r, color }: { name: string; r: number; color: string }) {
  return (
    <mesh name={name} castShadow>
      <sphereGeometry args={[r, 18, 14]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

function Athlete({ keys, timeline, orbit, highlight, belt, onTick }: Props) {
  const group = useRef<THREE.Group>(null);
  const target = useRef(new THREE.Vector3(0, 0.95, 0));
  const lastKey = useRef<Key | null>(null);
  const col = (part: BodyPart, base: string) => (highlight === part ? HL : base);

  useFrame((state, dt) => {
    const tl = timeline.current;
    let ended = false;
    if (tl.playing) {
      tl.pos = Math.min(keys.length - 1, tl.pos + (Math.min(dt, 0.05) * tl.speed) / 1.15);
      if (tl.pos >= keys.length - 1) { tl.playing = false; ended = true; }
    }
    const P: Pose = poseAt(keys, tl.pos);
    const J = solveJoints(P);
    const g = group.current;
    if (!g) return;
    const get = (n: string) => g.getObjectByName(n) as THREE.Mesh;
    const limb = (n: string, a: THREE.Vector3, b: THREE.Vector3) => {
      const m = get(n), d = b.clone().sub(a);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.scale.set(1, d.length(), 1);
      m.quaternion.setFromUnitVectors(UP, d.normalize());
    };
    const tq = new THREE.Quaternion().setFromAxisAngle(UP, (P.torso * Math.PI) / 180);
    const hq = new THREE.Quaternion().setFromAxisAngle(UP, (P.th * Math.PI) / 180);
    get('pelvis').position.copy(J.hip).add(new THREE.Vector3(0, 0.02, 0)); get('pelvis').quaternion.copy(tq);
    get('torso').position.copy(J.hip).add(new THREE.Vector3(0, 0.27, 0)); get('torso').quaternion.copy(tq);
    const beltM = get('belt');
    beltM.position.copy(J.hip).add(new THREE.Vector3(0, 0.09, 0));
    beltM.quaternion.copy(tq).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
    limb('neck', J.neck, J.neck.clone().add(new THREE.Vector3(0, 0.1, 0)));
    get('head').position.copy(J.head);
    get('hair').position.copy(J.head).add(new THREE.Vector3(0, 0.012, 0)); get('hair').quaternion.copy(hq);
    const { F, R } = frame(P.th);
    for (const [n, s] of [['eyeL', -1], ['eyeR', 1]] as const)
      get(n).position.copy(J.head).add(F.clone().multiplyScalar(0.095)).add(R.clone().multiplyScalar(s * 0.04)).add(new THREE.Vector3(0, 0.025, 0));
    for (const f of ['L', 'R'] as const) {
      const lg = J.leg[f];
      limb('thigh' + f, lg.hip, lg.knee); limb('shin' + f, lg.knee, lg.ankle); get('knee' + f).position.copy(lg.knee);
      const foot = get('foot' + f);
      foot.position.copy(lg.ankle).add(frame(P.yaw[f]).F.multiplyScalar(0.05)).setY(0.03 + P.lift[f]);
      foot.quaternion.setFromAxisAngle(UP, (P.yaw[f] * Math.PI) / 180);
      const ar = J.arm[f];
      get('sh' + f).position.copy(ar.shoulder);
      limb('up' + f, ar.shoulder, ar.elbow); limb('fore' + f, ar.elbow, ar.fist);
      get('elb' + f).position.copy(ar.elbow); get('fist' + f).position.copy(ar.fist);
    }
    // camera: orbit around the athlete (az is relative to the athlete's facing)
    const o = orbit.current;
    if (o.follow) target.current.lerp(new THREE.Vector3(J.hip.x, 0.95, J.hip.z), 0.08);
    const az = ((P.th + o.az) * Math.PI) / 180, el = (o.el * Math.PI) / 180;
    state.camera.position.set(
      target.current.x + o.dist * Math.cos(el) * Math.sin(az),
      target.current.y + o.dist * Math.sin(el),
      target.current.z + o.dist * Math.cos(el) * Math.cos(az),
    );
    state.camera.lookAt(target.current);
    if (P.key !== lastKey.current || ended || tl.playing) {
      lastKey.current = P.key;
      onTick(tl.pos, P.key, ended);
    }
  });

  return (
    <group ref={group}>
      {(['L', 'R'] as const).map((f) => (
        <group key={f}>
          <Limb name={'thigh' + f} r={0.075} color={col('legs', WHITE)} />
          <Limb name={'shin' + f} r={0.06} color={col('legs', WHITE)} />
          <Ball name={'knee' + f} r={0.065} color={col('legs', WHITE)} />
          <mesh name={'foot' + f} castShadow>
            <boxGeometry args={[0.095, 0.06, 0.25]} />
            <meshStandardMaterial color={col('legs', SKIN)} />
          </mesh>
          <Ball name={'sh' + f} r={0.065} color={col('arms', WHITE)} />
          <Limb name={'up' + f} r={0.055} color={col('arms', WHITE)} />
          <Limb name={'fore' + f} r={0.047} color={col('arms', WHITE)} />
          <Ball name={'elb' + f} r={0.05} color={col('arms', WHITE)} />
          <Ball name={'fist' + f} r={0.048} color={col('arms', SKIN)} />
        </group>
      ))}
      <mesh name="torso" castShadow>
        <boxGeometry args={[0.33, 0.46, 0.19]} />
        <meshStandardMaterial color={col('body', WHITE)} roughness={0.85} />
      </mesh>
      <mesh name="pelvis" castShadow>
        <boxGeometry args={[0.31, 0.17, 0.2]} />
        <meshStandardMaterial color={col('body', WHITE)} roughness={0.85} />
      </mesh>
      <mesh name="belt" scale={[1, 0.66, 1]}>
        <torusGeometry args={[0.175, 0.022, 8, 32]} />
        <meshStandardMaterial color={belt} roughness={0.6} />
      </mesh>
      <Limb name="neck" r={0.045} color={col('head', SKIN)} />
      <Ball name="head" r={0.105} color={col('head', SKIN)} />
      <mesh name="hair">
        <sphereGeometry args={[0.11, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        <meshStandardMaterial color="#2a2018" />
      </mesh>
      <Ball name="eyeL" r={0.014} color="#1a1a1a" />
      <Ball name="eyeR" r={0.014} color="#1a1a1a" />
    </group>
  );
}

function Mat() {
  const lines = useMemo(() => [[5.6, 0.025], [0.025, 5.6]] as const, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[9, 9]} />
        <meshStandardMaterial color="#2c4f86" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#d9d3c4" roughness={0.95} />
      </mesh>
      {lines.map(([w, d], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial color="#2c4f86" transparent opacity={0.45} />
        </mesh>
      ))}
    </group>
  );
}

export default function TulScene(props: Props) {
  const start = useRef({ az: 0, el: 0, dist: 0, pinch: 0 });
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          const o = props.orbit.current;
          const t = e.nativeEvent.touches;
          start.current = { az: o.az, el: o.el, dist: o.dist, pinch: t && t.length === 2 ? Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY) : 0 };
        },
        onPanResponderMove: (e, g) => {
          const o = props.orbit.current;
          const t = e.nativeEvent.touches;
          if (t && t.length === 2) {
            const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
            if (!start.current.pinch) start.current.pinch = d;
            o.dist = Math.min(10, Math.max(1.4, (start.current.dist * start.current.pinch) / d));
            return;
          }
          o.az = start.current.az - g.dx * 0.4;
          o.el = Math.min(80, Math.max(2, start.current.el + g.dy * 0.3));
        },
      }),
    [props.orbit],
  );
  return (
    <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
      <Canvas shadows camera={{ fov: 40, near: 0.05, far: 50, position: [0, 1.6, 4.2] }}>
        <hemisphereLight args={['#ffffff', '#8a8070', 0.85]} />
        <directionalLight position={[2.5, 5, 3.5]} intensity={0.9} castShadow />
        <Mat />
        <Athlete {...props} />
      </Canvas>
    </View>
  );
}

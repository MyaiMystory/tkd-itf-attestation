import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import * as THREE from 'three';
import { poseAt, type Key, type Pose } from '../tul/pose';
import { createAthlete, poseAthlete, setLook, type Region } from './athlete/rig';
import { exhale } from '../lib/breath';
import { Canvas, useFrame } from './fiber';

export type BodyPart = Region | null;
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

function Athlete({ keys, timeline, orbit, highlight, belt, onTick }: Props) {
  // realistic skinned athlete (MakeHuman CC0 body in a dobok), built once
  const athlete = useMemo(() => createAthlete(), []);
  const target = useRef(new THREE.Vector3(0, 0.95, 0));
  const lastKey = useRef<Key | null>(null);
  const breath = useRef<THREE.Mesh>(null);

  useEffect(() => {
    setLook(athlete, highlight, belt);
  }, [athlete, highlight, belt]);

  useFrame((state, dt) => {
    const tl = timeline.current;
    let ended = false;
    if (tl.playing) {
      // real tempo: every movement takes as long as in the reference performance
      const before = Math.floor(tl.pos);
      const dur = keys[Math.min(keys.length - 1, before + 1)].dur;
      tl.pos = Math.min(keys.length - 1, tl.pos + (Math.min(dt, 0.05) * tl.speed) / dur);
      if (tl.pos >= keys.length - 1) { tl.playing = false; ended = true; }
      const now = Math.floor(tl.pos);
      if (now > before && keys[now].st !== 'P') exhale(); // technique lands: sharp exhale
    }
    const P: Pose = poseAt(keys, tl.pos);
    poseAthlete(athlete, P);
    // visible breath: a small puff in front of the mouth right after the impact
    const puff = breath.current;
    if (puff) {
      puff.visible = P.impact > 0;
      if (puff.visible) {
        const age = 1 - P.impact, lk = (P.look * Math.PI) / 180;
        const head = athlete.s.wp[athlete.s.ix.head];
        const d = 0.13 + 0.22 * age;
        puff.position.set(head.x + Math.sin(lk) * d, head.y + 0.045, head.z + Math.cos(lk) * d);
        puff.scale.setScalar(0.5 + 1.6 * age);
        (puff.material as THREE.MeshBasicMaterial).opacity = 0.55 * P.impact;
      }
    }
    // camera: orbit around the athlete (az is relative to the athlete's facing)
    const o = orbit.current;
    if (o.follow) target.current.lerp(new THREE.Vector3(P.pel.x, 0.95, P.pel.z), 0.08);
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
    <group>
      <primitive object={athlete.group} />
      <mesh ref={breath} visible={false}>
        <sphereGeometry args={[0.035, 12, 10]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} depthWrite={false} />
      </mesh>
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
        <hemisphereLight args={['#ffffff', '#8a8070', 1.0]} />
        <directionalLight position={[2.5, 5, 3.5]} intensity={1.5} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-3, 2.5, -2]} intensity={0.45} />
        <Mat />
        <Athlete {...props} />
      </Canvas>
    </View>
  );
}

// Schematic illustrations drawn in SVG: the body map, striking/blocking tools of the hand and foot, and stance footprints.
import type React from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { StanceSpec } from '../content/extra';
import { useTheme } from '../lib/theme';

/* ───────────── whole body ───────────── */

export const BODY_ZONES = ['Mori', 'Ko', 'Tok', 'Mok', 'Pal', 'Palkup', 'Palmok', 'Son', 'Myong chi', 'Habokbu', 'Dari', 'Murup', 'Bal'] as const;

const SKIN = '#E7B894', SKIN_EDGE = '#C8936C';

/**
 * Front view of the athlete in a dobok. The picture is a render of the app's own 3D model
 * (src/components/athlete); zone shapes are placed from the projected bone positions of that render.
 */
const BODY_IMG = require('../../assets/atlas/body.png');
const FIST_IMG: Record<string, number> = {
  'Ap joomuk': require('../../assets/atlas/fist-ap.png'),
  'Dung joomuk': require('../../assets/atlas/fist-dung.png'),
  'Yop joomuk': require('../../assets/atlas/fist-yop.png'),
};

export function BodyArt({ zone, size = 260 }: { zone?: string | null; size?: number }) {
  const { c } = useTheme();
  const hot = c.red, w = size * (1100 / 1600);
  const is = (z: string) => zone === z;
  const both = (fn: (m: (x: number) => number, k: string) => React.ReactNode) => <>{fn((x) => x, 'l')}{fn((x) => 1100 - x, 'r')}</>;
  const seg = (m: (x: number) => number, k: string, pts: [number, number][], sw: number) => (
    <Path key={k} d={pts.map(([x, y], i) => `${i ? 'L' : 'M'}${m(x)},${y}`).join(' ')} stroke={hot} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  );
  return (
    <View style={{ width: w, height: size }}>
      <Image source={BODY_IMG} style={{ width: w, height: size }} resizeMode="contain" />
      <Svg width={w} height={size} viewBox="0 0 1100 1600" style={{ position: 'absolute', left: 0, top: 0 }} opacity={0.5}>
        {is('Mori') ? <Ellipse cx={550} cy={122} rx={78} ry={96} fill={hot} /> : null}
        {is('Ko') ? <Circle cx={550} cy={170} r={20} fill={hot} /> : null}
        {is('Tok') ? <Ellipse cx={550} cy={222} rx={34} ry={16} fill={hot} /> : null}
        {is('Mok') ? <Ellipse cx={550} cy={243} rx={42} ry={24} fill={hot} /> : null}
        {is('Myong chi') ? <Circle cx={550} cy={540} r={36} fill={hot} /> : null}
        {is('Habokbu') ? <Ellipse cx={550} cy={735} rx={80} ry={40} fill={hot} /> : null}
        {is('Pal') ? both((m, k) => seg(m, k, [[720, 356], [864, 521], [1055, 690]], 84)) : null}
        {is('Palmok') ? both((m, k) => seg(m, k, [[885, 540], [975, 610]], 72)) : null}
        {is('Palkup') ? both((m, k) => <Circle key={k} cx={m(858)} cy={518} r={44} fill={hot} />) : null}
        {is('Son') ? both((m, k) => <Circle key={k} cx={m(1052)} cy={688} r={46} fill={hot} />) : null}
        {is('Dari') ? both((m, k) => seg(m, k, [[644, 800], [682, 1124], [716, 1480]], 120)) : null}
        {is('Murup') ? both((m, k) => <Circle key={k} cx={m(682)} cy={1124} r={56} fill={hot} />) : null}
        {is('Bal') ? both((m, k) => <Ellipse key={k} cx={m(722)} cy={1535} rx={56} ry={44} fill={hot} />) : null}
      </Svg>
    </View>
  );
}

/* ───────────── hand and foot tools ───────────── */

type Kind = 'fist' | 'hand' | 'sole' | 'top' | 'body';
export const TOOL_KIND: Record<string, Kind> = {
  'Ap joomuk': 'fist', 'Dung joomuk': 'fist', 'Yop joomuk': 'fist',
  Sonkal: 'hand', 'Sonkal dung': 'hand', 'Sun sonkut': 'hand', 'Songarak badak': 'hand', Jiap: 'hand', 'Umji batang': 'hand',
  Palmok: 'hand', 'An palmok': 'hand', 'Bakat palmok': 'hand',
  'Ap kumchi': 'sole', 'Dwit kumchi': 'sole', Dwitchook: 'sole', Balkal: 'sole', 'Balkal dung': 'sole', Balkut: 'sole',
  'Bal dung': 'top', 'Yop bal dung': 'top',
  Palkup: 'body', Murup: 'body',
};

const SOLE = 'M60,34 C95,34 100,74 92,112 C88,142 86,166 80,182 C74,196 46,196 40,182 C34,166 36,142 30,112 C22,74 30,34 60,34 Z';
const TOES: [number, number, number][] = [[36, 24, 10], [55, 15, 7.5], [70, 15, 7], [82, 21, 6.5], [92, 30, 6]];

export function ToolArt({ zone, size = 120 }: { zone: string; size?: number }) {
  const { c } = useTheme();
  const base = SKIN, hot = c.red, edge = SKIN_EDGE;
  const kind = TOOL_KIND[zone] ?? 'hand';
  if (kind === 'body') return <BodyArt zone={zone} size={size} />;
  if (kind === 'fist') return <Image source={FIST_IMG[zone]} style={{ width: size * 1.25, height: size * 0.94 }} resizeMode="contain" />;
  if (kind === 'hand') {
    const fingers: [number, number, number][] = [[48, 26, 15], [65, 14, 15], [82, 22, 15], [99, 42, 14]]; // x, top y, width (index → little)
    return (
      <Svg width={size * 0.8} height={size} viewBox="0 0 160 200">
        <Rect x={58} y={146} width={44} height={54} rx={8} fill={zone === 'Palmok' ? hot : base} />
        <Line x1={50} y1={124} x2={24} y2={92} stroke={base} strokeWidth={18} strokeLinecap="round" />
        {fingers.map(([x, y, w]) => <Rect key={x} x={x} y={y} width={w} height={96 - y} rx={w / 2} fill={base} stroke={edge} strokeWidth={0.8} />)}
        <Rect x={45} y={84} width={70} height={72} rx={18} fill={base} stroke={edge} strokeWidth={1} />
        {zone === 'Sonkal' ? <Line x1={115} y1={98} x2={113} y2={148} stroke={hot} strokeWidth={9} strokeLinecap="round" /> : null}
        {zone === 'Sonkal dung' ? <Line x1={46} y1={92} x2={46} y2={114} stroke={hot} strokeWidth={9} strokeLinecap="round" /> : null}
        {zone === 'Sun sonkut' ? fingers.slice(0, 3).map(([x, y, w]) => <Circle key={x} cx={x + w / 2} cy={y + 6} r={7} fill={hot} />) : null}
        {zone === 'Songarak badak' ? fingers.map(([x, y, w]) => <Rect key={x} x={x + 2} y={y + 3} width={w - 4} height={22} rx={(w - 4) / 2} fill={hot} />) : null}
        {zone === 'Jiap' ? <Rect x={50} y={29} width={11} height={22} rx={5.5} fill={hot} /> : null}
        {zone === 'Umji batang' ? <Circle cx={46} cy={120} r={10} fill={hot} /> : null}
        {zone === 'An palmok' ? <Line x1={58} y1={156} x2={58} y2={196} stroke={hot} strokeWidth={9} strokeLinecap="round" /> : null}
        {zone === 'Bakat palmok' ? <Line x1={102} y1={156} x2={102} y2={196} stroke={hot} strokeWidth={9} strokeLinecap="round" /> : null}
      </Svg>
    );
  }
  return (
    <Svg width={size * 0.6} height={size} viewBox="0 0 120 200">
      <Path d={SOLE} fill={base} stroke={edge} strokeWidth={1} />
      {TOES.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill={zone === 'Balkut' ? hot : base} stroke={edge} strokeWidth={0.8} />)}
      {zone === 'Ap kumchi' ? <Ellipse cx={59} cy={64} rx={30} ry={15} fill={hot} /> : null}
      {zone === 'Dwit kumchi' ? <Ellipse cx={60} cy={164} rx={19} ry={15} fill={hot} /> : null}
      {zone === 'Dwitchook' ? <Path d="M42,184 C48,197 72,197 78,184" stroke={hot} strokeWidth={9} strokeLinecap="round" fill="none" /> : null}
      {zone === 'Balkal' ? <Path d="M91,116 C88,142 86,160 82,176" stroke={hot} strokeWidth={9} strokeLinecap="round" fill="none" /> : null}
      {zone === 'Balkal dung' ? <Path d="M31,116 C34,142 35,160 39,176" stroke={hot} strokeWidth={9} strokeLinecap="round" fill="none" /> : null}
      {zone === 'Bal dung' ? <Ellipse cx={60} cy={96} rx={22} ry={32} fill={hot} /> : null}
      {zone === 'Yop bal dung' ? <Ellipse cx={40} cy={100} rx={9} ry={28} fill={hot} /> : null}
    </Svg>
  );
}
/** Caption for the drawing, so the viewer knows which side they are looking at. */
export const toolView = (zone: string) => ({
  fist: { uk: 'кулак', en: 'fist' },
  hand: { uk: 'долоня', en: 'palm side' },
  sole: { uk: 'підошва', en: 'sole' },
  top: { uk: 'стопа зверху', en: 'top of the foot' },
  body: { uk: 'тіло', en: 'body' },
}[TOOL_KIND[zone] ?? 'hand']);

/* ───────────── stances ───────────── */

const FOOT = 'M0,-19 C9,-19 10,-8 8,2 C7,10 7,14 6,17 C4,21 -4,21 -6,17 C-7,14 -7,10 -8,2 C-10,-8 -9,-19 0,-19 Z';

/** Top-view footprints. The athlete faces up; numbers are the share of weight on each foot. */
export function StanceArt({ spec, size = 150 }: { spec: StanceSpec; size?: number }) {
  const { c } = useTheme();
  const S = 52, cx = 100, cy = 104; // px per shoulder width
  const foot = (f: StanceSpec['L'], w: number, side: -1 | 1) => {
    const [x, y, rot, light] = f;
    const px = cx + x * S, py = cy - y * S;
    return (
      <G key={side}>
        <G transform={`translate(${px} ${py}) rotate(${rot}) scale(1.15)`}>
          <Path d={FOOT} fill={light ? 'none' : c.ink} stroke={c.ink} strokeWidth={1.4} strokeDasharray={light ? '3 3' : undefined} opacity={light ? 0.7 : 0.9} />
          {light && w > 0 ? <Ellipse cx={0} cy={-10} rx={7} ry={5} fill={c.ink} opacity={0.9} /> : null}
        </G>
        <SvgText x={px + side * 26} y={py + 5} fontSize={15} fontWeight="700" fill={w >= 60 ? c.red : c.mute} textAnchor="middle">{w}%</SvgText>
      </G>
    );
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Line x1={cx} y1={18} x2={cx} y2={190} stroke={c.line} strokeWidth={1} strokeDasharray="4 4" />
      <Line x1={14} y1={cy} x2={186} y2={cy} stroke={c.line} strokeWidth={1} strokeDasharray="4 4" />
      <Path d={`M${cx - 6},16 L${cx},6 L${cx + 6},16`} stroke={c.mute} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {foot(spec.L, spec.weight[0], -1)}
      {foot(spec.R, spec.weight[1], 1)}
    </Svg>
  );
}

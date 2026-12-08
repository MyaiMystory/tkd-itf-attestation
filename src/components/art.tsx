// Schematic illustrations drawn in SVG: the body map, striking/blocking tools of the hand and foot, and stance footprints.
import type React from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { StanceSpec } from '../content/extra';
import { useTheme } from '../lib/theme';

/* ───────────── whole body ───────────── */

export const BODY_ZONES = ['Mori', 'Ko', 'Tok', 'Mok', 'Pal', 'Palkup', 'Palmok', 'Son', 'Myong chi', 'Habokbu', 'Dari', 'Murup', 'Bal'] as const;

const SKIN = '#E7B894', SKIN_EDGE = '#C8936C';

/** Front view of the athlete, the user's reference photo used as is; zones are overlaid on it. */
const BODY_IMG = require('../../assets/atlas/body.jpg');
const PH = { fist: require('../../assets/atlas/fist.jpg'), foot: require('../../assets/atlas/foot.jpg'), palm: require('../../assets/atlas/palm.jpg') };

// Coordinates are in the photo crop's pixels (300 × 627); left/right pairs are listed explicitly.
export function BodyArt({ zone, size = 260 }: { zone?: string | null; size?: number }) {
  const { c } = useTheme();
  const hot = c.red, w = size * (300 / 627);
  const is = (z: string) => zone === z;
  const line = (k: string, pts: number[][], sw: number) => (
    <Path key={k} d={pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ')} stroke={hot} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  );
  return (
    <View style={{ width: w, height: size, borderRadius: 18, overflow: 'hidden' }}>
      <Image source={BODY_IMG} style={{ width: w, height: size }} resizeMode="cover" />
      <Svg width={w} height={size} viewBox="0 0 300 627" style={{ position: 'absolute', left: 0, top: 0 }} opacity={0.5}>
        {is('Mori') ? <Ellipse cx={146} cy={42} rx={30} ry={40} fill={hot} /> : null}
        {is('Ko') ? <Circle cx={146} cy={55} r={6} fill={hot} /> : null}
        {is('Tok') ? <Ellipse cx={146} cy={82} rx={13} ry={6} fill={hot} /> : null}
        {is('Mok') ? <Ellipse cx={146} cy={97} rx={16} ry={8} fill={hot} /> : null}
        {is('Myong chi') ? <Circle cx={146} cy={178} r={14} fill={hot} /> : null}
        {is('Habokbu') ? <Ellipse cx={146} cy={286} rx={34} ry={14} fill={hot} /> : null}
        {is('Pal') ? <>{line('a', [[72, 125], [55, 215], [45, 300]], 30)}{line('b', [[222, 125], [240, 215], [250, 300]], 30)}</> : null}
        {is('Palkup') ? <><Circle cx={55} cy={215} r={16} fill={hot} /><Circle cx={240} cy={215} r={16} fill={hot} /></> : null}
        {is('Palmok') ? <>{line('a', [[52, 238], [45, 282]], 24)}{line('b', [[243, 238], [250, 282]], 24)}</> : null}
        {is('Son') ? <><Circle cx={45} cy={306} r={18} fill={hot} /><Circle cx={250} cy={306} r={18} fill={hot} /></> : null}
        {is('Dari') ? <>{line('a', [[110, 335], [100, 450], [70, 585]], 46)}{line('b', [[195, 335], [220, 450], [245, 585]], 46)}</> : null}
        {is('Murup') ? <><Circle cx={101} cy={440} r={19} fill={hot} /><Circle cx={220} cy={440} r={19} fill={hot} /></> : null}
        {is('Bal') ? <><Ellipse cx={62} cy={605} rx={26} ry={12} fill={hot} /><Ellipse cx={255} cy={605} rx={26} ry={12} fill={hot} /></> : null}
      </Svg>
    </View>
  );
}

/** Tools shown on close-ups of the same photo: [image, width, height, overlay shapes in image pixels]. */
type Shape = ['e', number, number, number, number] | ['c', number, number, number] | ['l', number[][], number];
const PHOTO_TOOL: Record<string, [keyof typeof PH, number, number, Shape[]]> = {
  'Ap joomuk': ['fist', 300, 300, [['e', 145, 240, 48, 14]]],
  'Dung joomuk': ['fist', 300, 300, [['e', 224, 178, 12, 32]]],
  'Yop joomuk': ['fist', 300, 300, [['e', 214, 240, 22, 12]]],
  'Bal dung': ['foot', 300, 190, [['e', 160, 84, 52, 15]]],
  'Yop bal dung': ['foot', 300, 190, [['e', 66, 110, 10, 18]]],
  Balkut: ['foot', 300, 190, [['e', 112, 127, 46, 13]]],
  // open hand: photoreal render of the app's 3D hand model (palm side, thumb on the right)
  Sonkal: ['palm', 500, 620, [['l', [[116, 300], [130, 400], [165, 480]], 22]]],
  'Sonkal dung': ['palm', 500, 620, [['l', [[322, 228], [338, 315]], 20]]],
  'Sun sonkut': ['palm', 500, 620, [['c', 322, 55, 18], ['c', 208, 22, 18], ['c', 130, 64, 18]]],
  'Songarak badak': ['palm', 500, 620, [['e', 318, 112, 15, 30], ['e', 212, 82, 15, 32], ['e', 138, 118, 14, 28], ['e', 88, 196, 13, 24]]],
  Jiap: ['palm', 500, 620, [['e', 318, 100, 17, 34]]],
  'Umji batang': ['palm', 500, 620, [['c', 326, 396, 26]]],
};
function PhotoTool({ zone, size }: { zone: string; size: number }) {
  const { c } = useTheme();
  const [img, iw, ih, shapes] = PHOTO_TOOL[zone];
  const w = size * 1.2, h = (w * ih) / iw;
  return (
    <View style={{ width: w, height: h, borderRadius: 14, overflow: 'hidden' }}>
      <Image source={PH[img]} style={{ width: w, height: h }} />
      <Svg width={w} height={h} viewBox={`0 0 ${iw} ${ih}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        {shapes.map((sh, i) => sh[0] === 'e'
          ? <Ellipse key={i} cx={sh[1]} cy={sh[2]} rx={sh[3]} ry={sh[4]} fill={c.red} opacity={0.45} stroke={c.red} strokeWidth={3} />
          : sh[0] === 'c'
            ? <Circle key={i} cx={sh[1]} cy={sh[2]} r={sh[3]} fill={c.red} opacity={0.45} stroke={c.red} strokeWidth={3} />
            : <Path key={i} d={sh[1].map(([x, y], j) => `${j ? 'L' : 'M'}${x},${y}`).join(' ')} stroke={c.red} strokeWidth={sh[2]} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.6} />)}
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
  if (PHOTO_TOOL[zone]) return <PhotoTool zone={zone} size={size} />;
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

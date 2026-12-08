// Schematic illustrations drawn in SVG: the body map, striking/blocking tools of the hand and foot, and stance footprints.
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { StanceSpec } from '../content/extra';
import { useTheme } from '../lib/theme';

/* ───────────── whole body ───────────── */

export const BODY_ZONES = ['Mori', 'Ko', 'Tok', 'Mok', 'Pal', 'Palkup', 'Palmok', 'Son', 'Myong chi', 'Habokbu', 'Dari', 'Murup', 'Bal'] as const;

const SKIN = '#E7B894', SKIN_EDGE = '#C8936C', HAIR = '#2A2A32', BELT = '#16161C';
const LEG = 'M73,196 L101,196 L99,318 L68,318 C66,280 68,236 73,196 Z';
const FOOT_F = 'M70,318 L97,318 L97,328 C97,338 92,343 82,343 L62,343 C56,343 56,335 62,332 C67,330 70,326 70,318 Z';
const SLEEVE = 'M62,72 C50,74 44,84 42,98 L29,172 L50,177 L66,112 Z';
const HAND_F = 'M30,174 L49,178 C50,188 48,198 40,200 C31,202 26,194 27,186 Z';
const HEAD = 'M80,30 C80,14 90,8 100,8 C110,8 120,14 120,30 C120,46 110,56 100,56 C90,56 80,46 80,30 Z';

/** Front view of an athlete in a dobok; the selected zone is tinted red. */
export function BodyArt({ zone, size = 260 }: { zone?: string | null; size?: number }) {
  const { c, dark } = useTheme();
  const dob = dark ? '#E6E6EC' : '#F7F7FA', edge = dark ? '#8C8C99' : '#B4B4C0', hot = c.red;
  const is = (z: string) => zone === z;
  const side = (
    <>
      <Path d={LEG} fill={dob} stroke={edge} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d={FOOT_F} fill={SKIN} stroke={SKIN_EDGE} strokeWidth={1.2} strokeLinejoin="round" />
      <Path d={SLEEVE} fill={dob} stroke={edge} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d={HAND_F} fill={SKIN} stroke={SKIN_EDGE} strokeWidth={1.2} strokeLinejoin="round" />
      <Path d="M80,250 C84,254 90,254 94,250" fill="none" stroke={edge} strokeWidth={1} strokeLinecap="round" opacity={0.7} />
      <Path d="M40,132 C44,136 50,137 55,134" fill="none" stroke={edge} strokeWidth={1} strokeLinecap="round" opacity={0.7} />
      {is('Pal') ? <><Path d={SLEEVE} fill={hot} opacity={0.55} /><Path d={HAND_F} fill={hot} opacity={0.55} /></> : null}
      {is('Palmok') ? <Path d="M37,138 L29,172 L50,177 L58,144 Z" fill={hot} opacity={0.6} /> : null}
      {is('Son') ? <Path d={HAND_F} fill={hot} opacity={0.7} /> : null}
      {is('Palkup') ? <Circle cx={47} cy={134} r={11} fill={hot} /> : null}
      {is('Dari') ? <><Path d={LEG} fill={hot} opacity={0.55} /><Path d={FOOT_F} fill={hot} opacity={0.55} /></> : null}
      {is('Bal') ? <Path d={FOOT_F} fill={hot} opacity={0.75} /> : null}
      {is('Murup') ? <Circle cx={85} cy={250} r={12} fill={hot} /> : null}
    </>
  );
  return (
    <Svg width={size * (200 / 360)} height={size} viewBox="0 0 200 360">
      <G>{side}</G>
      <G transform="translate(200 0) scale(-1 1)">{side}</G>
      {/* neck and jacket */}
      <Path d="M91,50 L109,50 L110,68 L90,68 Z" fill={SKIN} stroke={SKIN_EDGE} strokeWidth={1.2} />
      {is('Mok') ? <Path d="M91,52 L109,52 L110,68 L90,68 Z" fill={hot} opacity={0.75} /> : null}
      <Path d="M88,63 L62,72 C60,110 62,160 60,208 L140,208 C138,160 140,110 138,72 L112,63 L100,84 Z" fill={dob} stroke={edge} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d="M88,63 L100,84 L112,63 L109,62 L100,76 L91,62 Z" fill={SKIN} stroke={SKIN_EDGE} strokeWidth={1} />
      <Line x1={100} y1={84} x2={100} y2={148} stroke={edge} strokeWidth={1} opacity={0.7} />
      <Line x1={100} y1={160} x2={100} y2={208} stroke={edge} strokeWidth={1} opacity={0.7} />
      {is('Myong chi') ? <Circle cx={100} cy={112} r={9} fill={hot} /> : null}
      {is('Habokbu') ? <Ellipse cx={100} cy={180} rx={24} ry={13} fill={hot} opacity={0.85} /> : null}
      {/* belt with knot */}
      <Rect x={60} y={148} width={80} height={11} rx={2} fill={BELT} />
      <Path d="M96,158 L88,192 L96,194 L102,160 Z" fill={BELT} />
      <Path d="M104,158 L112,192 L104,194 L98,160 Z" fill={BELT} />
      <Rect x={93} y={146} width={14} height={15} rx={4} fill={BELT} stroke={dob} strokeWidth={1} />
      {/* head */}
      <Ellipse cx={78} cy={34} rx={4} ry={6} fill={SKIN} stroke={SKIN_EDGE} strokeWidth={1} />
      <Ellipse cx={122} cy={34} rx={4} ry={6} fill={SKIN} stroke={SKIN_EDGE} strokeWidth={1} />
      <Path d={HEAD} fill={SKIN} stroke={SKIN_EDGE} strokeWidth={1.2} />
      <Path d="M79,30 C77,12 90,4 100,4 C110,4 123,12 121,30 C118,22 112,17 100,17 C88,17 82,22 79,30 Z" fill={HAIR} />
      <Circle cx={92} cy={32} r={1.8} fill={HAIR} />
      <Circle cx={108} cy={32} r={1.8} fill={HAIR} />
      <Path d="M99,35 L98,41 L101,41" fill="none" stroke={SKIN_EDGE} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M95,47 C98,48.5 102,48.5 105,47" fill="none" stroke={SKIN_EDGE} strokeWidth={1.2} strokeLinecap="round" />
      {is('Mori') ? <Path d="M79,30 C77,12 90,4 100,4 C110,4 123,12 121,30 C120,46 110,56 100,56 C90,56 80,46 79,30 Z" fill={hot} opacity={0.55} /> : null}
      {is('Ko') ? <Circle cx={99.5} cy={39} r={5} fill={hot} /> : null}
      {is('Tok') ? <Ellipse cx={100} cy={53} rx={9} ry={4.5} fill={hot} /> : null}
    </Svg>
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
  if (kind === 'fist') {
    // Clenched fist seen from the thumb side, knuckles pointing right.
    return (
      <Svg width={size} height={size * 0.75} viewBox="0 0 160 120">
        <Path d="M0,48 L46,45 C60,43 76,33 92,25 C100,21 112,19 122,21 C129,22 133,27 133,34 L132,78 C132,86 127,91 119,92 L70,96 C58,97 50,92 47,86 L0,88 Z" fill={base} stroke={edge} strokeWidth={1.6} strokeLinejoin="round" />
        <Path d="M116,22 C113,34 113,48 114,62" fill="none" stroke={edge} strokeWidth={1.3} strokeLinecap="round" />
        <Path d="M132,76 C124,80 112,82 100,84 C96,88 96,92 98,94" fill="none" stroke={edge} strokeWidth={1.3} strokeLinecap="round" />
        <Path d="M46,70 C48,58 60,50 74,52 C86,54 96,58 108,60 C118,62 127,64 128,71 C129,78 122,82 114,81 C100,80 88,80 76,84 C62,88 46,84 46,70 Z" fill={base} stroke={edge} strokeWidth={1.6} strokeLinejoin="round" />
        <Path d="M113,64 C120,65 124,68 124,72 C124,76 119,77 113,76 Z" fill="#FFFFFF" stroke={edge} strokeWidth={1} strokeLinejoin="round" opacity={0.85} />
        <Path d="M92,60 C94,66 94,74 91,80" fill="none" stroke={edge} strokeWidth={1} strokeLinecap="round" opacity={0.6} />
        {zone === 'Ap joomuk' ? <Line x1={135} y1={30} x2={134} y2={58} stroke={hot} strokeWidth={8} strokeLinecap="round" /> : null}
        {zone === 'Dung joomuk' ? <Path d="M94,22 C104,17 118,16 128,20" fill="none" stroke={hot} strokeWidth={8} strokeLinecap="round" /> : null}
        {zone === 'Yop joomuk' ? <Line x1={64} y1={99} x2={116} y2={95} stroke={hot} strokeWidth={8} strokeLinecap="round" /> : null}
      </Svg>
    );
  }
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
  fist: { uk: 'кулак, вид збоку', en: 'fist, side view' },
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

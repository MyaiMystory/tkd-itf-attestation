// Schematic illustrations drawn in SVG: the body map, striking/blocking tools of the hand and foot, and stance footprints.
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { StanceSpec } from '../content/extra';
import { useTheme } from '../lib/theme';

/* ───────────── whole body ───────────── */

export const BODY_ZONES = ['Mori', 'Ko', 'Tok', 'Mok', 'Pal', 'Palkup', 'Palmok', 'Son', 'Myong chi', 'Habokbu', 'Dari', 'Murup', 'Bal'] as const;

export function BodyArt({ zone, size = 260 }: { zone?: string | null; size?: number }) {
  const { c } = useTheme();
  const base = c.bg2, hot = c.red, line = c.line;
  const on = (...z: string[]) => (zone && z.includes(zone) ? hot : base);
  const limb = (x1: number, y1: number, x2: number, y2: number, w: number, col: string) => (
    <>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={w} strokeLinecap="round" />
      <Line x1={200 - x1} y1={y1} x2={200 - x2} y2={y2} stroke={col} strokeWidth={w} strokeLinecap="round" />
    </>
  );
  const dot = (x: number, y: number, r: number, z: string, both = true) => zone === z ? (
    <>
      <Circle cx={x} cy={y} r={r} fill={hot} />
      {both ? <Circle cx={200 - x} cy={y} r={r} fill={hot} /> : null}
    </>
  ) : null;
  return (
    <Svg width={size * (200 / 360)} height={size} viewBox="0 0 200 360">
      {/* legs */}
      {limb(82, 186, 78, 262, 28, on('Dari'))}
      {limb(78, 262, 76, 326, 21, on('Dari'))}
      <Ellipse cx={70} cy={342} rx={17} ry={9} fill={on('Bal', 'Dari')} />
      <Ellipse cx={130} cy={342} rx={17} ry={9} fill={on('Bal', 'Dari')} />
      {/* arms */}
      {limb(56, 84, 44, 140, 21, on('Pal'))}
      {limb(44, 140, 38, 194, 17, on('Pal', 'Palmok'))}
      <Circle cx={36} cy={212} r={12} fill={on('Pal', 'Son')} />
      <Circle cx={164} cy={212} r={12} fill={on('Pal', 'Son')} />
      {/* torso, neck, head */}
      <Rect x={92} y={52} width={16} height={20} fill={on('Mok')} />
      <Rect x={62} y={66} width={76} height={126} rx={22} fill={base} stroke={line} strokeWidth={1} />
      <Circle cx={100} cy={32} r={23} fill={on('Mori')} />
      {zone === 'Habokbu' ? <Ellipse cx={100} cy={166} rx={24} ry={13} fill={hot} /> : null}
      {dot(100, 108, 8, 'Myong chi', false)}
      {dot(100, 35, 4.5, 'Ko', false)}
      {zone === 'Tok' ? <Ellipse cx={100} cy={50} rx={9} ry={5} fill={hot} /> : null}
      {dot(44, 140, 11, 'Palkup')}
      {dot(78, 262, 13, 'Murup')}
      {/* belt */}
      <Rect x={62} y={138} width={76} height={9} fill={c.ink} opacity={0.85} />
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
  const base = c.bg2, hot = c.red, edge = c.mute;
  const kind = TOOL_KIND[zone] ?? 'hand';
  if (kind === 'body') return <BodyArt zone={zone} size={size} />;
  if (kind === 'fist') {
    return (
      <Svg width={size} height={size * 0.75} viewBox="0 0 160 120">
        <Rect x={0} y={40} width={66} height={42} rx={10} fill={base} />
        <Rect x={52} y={24} width={80} height={72} rx={22} fill={base} stroke={edge} strokeWidth={1} />
        <Rect x={72} y={70} width={44} height={18} rx={9} fill={base} stroke={edge} strokeWidth={1} />
        {[40, 56, 72].map((y) => <Line key={y} x1={118} y1={y} x2={132} y2={y} stroke={edge} strokeWidth={1} />)}
        {zone === 'Ap joomuk' ? <Rect x={122} y={28} width={13} height={34} rx={6.5} fill={hot} /> : null}
        {zone === 'Dung joomuk' ? <Rect x={66} y={19} width={52} height={12} rx={6} fill={hot} /> : null}
        {zone === 'Yop joomuk' ? <Rect x={66} y={90} width={52} height={12} rx={6} fill={hot} /> : null}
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

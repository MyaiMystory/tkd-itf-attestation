// Schematic illustrations drawn in SVG: the body map, striking/blocking tools of the hand and foot, and stance footprints.
import type React from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Image as SvgImage, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { StanceSpec } from '../content/extra';
import { useTheme } from '../lib/theme';

/* ───────────── whole body ───────────── */

export const BODY_ZONES = ['Mori', 'Ko', 'Tok', 'Mok', 'Pal', 'Palkup', 'Palmok', 'Son', 'Myong chi', 'Habokbu', 'Dari', 'Murup', 'Bal'] as const;


/** Front view of the athlete, the user's reference photo used as is; zones are overlaid on it. */
const BODY_IMG = require('../../assets/atlas/body.jpg');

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

/**
 * Hand and foot tools: detailed ink-and-colour illustrations (generated with FLUX 1.1 pro, see tools/atlas/README.md).
 * Each entry: [image, width, height, overlay shapes in image pixels].
 */
const ILL = {
  hand: require('../../assets/atlas/hand.png'), fistFront: require('../../assets/atlas/fist-front.png'), fistSide: require('../../assets/atlas/fist-side.png'),
  forearm: require('../../assets/atlas/forearm.png'), sole: require('../../assets/atlas/sole.png'), footTop: require('../../assets/atlas/foot-top.png'),
  heel: require('../../assets/atlas/heel.png'),
};
type Shape = ['e', number, number, number, number] | ['c', number, number, number] | ['l', number[][], number];
const H = ['hand', 410, 640] as const, S = ['sole', 268, 640] as const, A = ['forearm', 640, 324] as const;
const ILL_TOOL: Record<string, [keyof typeof ILL, number, number, Shape[]]> = {
  'Ap joomuk': ['fistFront', 640, 572, [['e', 365, 80, 58, 42], ['e', 492, 115, 52, 42]]],
  'Dung joomuk': ['fistSide', 487, 371, [['e', 292, 42, 58, 24]]],
  'Yop joomuk': ['fistSide', 487, 371, [['l', [[225, 330], [300, 345], [372, 322]], 20]]],
  Sonkal: [...H, [['l', [[346, 290], [340, 385], [318, 470]], 20]]],
  'Sonkal dung': [...H, [['l', [[124, 245], [112, 300], [102, 345]], 18]]],
  'Sun sonkut': [...H, [['c', 125, 55, 20], ['c', 222, 26, 20], ['c', 304, 52, 20]]],
  'Songarak badak': [...H, [['e', 125, 120, 18, 36], ['e', 222, 105, 18, 40], ['e', 300, 118, 17, 36], ['e', 372, 190, 15, 30]]],
  Jiap: [...H, [['e', 125, 120, 20, 55]]],
  'Umji batang': [...H, [['c', 58, 318, 26]]],
  Palmok: [...A, [['l', [[230, 182], [335, 178]], 140]]],
  'An palmok': [...A, [['l', [[215, 106], [290, 101], [345, 96]], 20]]],
  'Bakat palmok': [...A, [['l', [[215, 266], [290, 263], [350, 262]], 20]]],
  'Ap kumchi': [...S, [['e', 112, 218, 98, 44]]],
  'Dwit kumchi': [...S, [['e', 150, 565, 72, 52]]],
  Balkut: [...S, [['l', [[45, 26], [130, 42], [185, 80], [222, 112], [246, 162]], 24]]],
  Balkal: [...S, [['l', [[256, 285], [248, 400], [226, 520]], 18]]],
  'Balkal dung': [...S, [['l', [[10, 225], [26, 335], [46, 450]], 18]]],
  Dwitchook: ['heel', 393, 640, [['e', 205, 495, 72, 58]]],
  'Bal dung': ['footTop', 253, 640, [['e', 125, 265, 70, 78]]],
  'Yop bal dung': ['footTop', 253, 640, [['e', 226, 245, 17, 62]]],
};
function IllTool({ zone, size }: { zone: string; size: number }) {
  const { c } = useTheme();
  const [img, iw, ih, shapes] = ILL_TOOL[zone];
  // fit into a size × size*1.3 box
  const k = Math.min((size * 1.3) / iw, (size * 1.3) / ih), w = iw * k, h = ih * k;
  return (
    <View style={{ width: w, height: h }}>
      <Image source={ILL[img]} style={{ width: w, height: h }} />
      <Svg width={w} height={h} viewBox={`0 0 ${iw} ${ih}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        {shapes.map((sh, i) => sh[0] === 'e'
          ? <Ellipse key={i} cx={sh[1]} cy={sh[2]} rx={sh[3]} ry={sh[4]} fill={c.red} opacity={0.5} stroke={c.red} strokeWidth={3} />
          : sh[0] === 'c'
            ? <Circle key={i} cx={sh[1]} cy={sh[2]} r={sh[3]} fill={c.red} opacity={0.5} stroke={c.red} strokeWidth={3} />
            : <Path key={i} d={sh[1].map(([x, y], j) => `${j ? 'L' : 'M'}${x},${y}`).join(' ')} stroke={c.red} strokeWidth={sh[2]} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.6} />)}
      </Svg>
    </View>
  );
}
export const SOLE_IMG = ILL.sole;

/* ───────────── hand and foot tools ───────────── */

type Kind = 'fist' | 'hand' | 'arm' | 'sole' | 'heel' | 'top' | 'body';
export const TOOL_KIND: Record<string, Kind> = {
  'Ap joomuk': 'fist', 'Dung joomuk': 'fist', 'Yop joomuk': 'fist',
  Sonkal: 'hand', 'Sonkal dung': 'hand', 'Sun sonkut': 'hand', 'Songarak badak': 'hand', Jiap: 'hand', 'Umji batang': 'hand',
  Palmok: 'arm', 'An palmok': 'arm', 'Bakat palmok': 'arm',
  'Ap kumchi': 'sole', 'Dwit kumchi': 'sole', Dwitchook: 'heel', Balkal: 'sole', 'Balkal dung': 'sole', Balkut: 'sole',
  'Bal dung': 'top', 'Yop bal dung': 'top',
  Palkup: 'body', Murup: 'body',
};


export function ToolArt({ zone, size = 120 }: { zone: string; size?: number }) {
  if (TOOL_KIND[zone] === 'body') return <BodyArt zone={zone} size={size} />;
  if (ILL_TOOL[zone]) return <IllTool zone={zone} size={size} />;
  return null;
}
/** Caption for the drawing, so the viewer knows which side they are looking at. */
export const toolView = (zone: string) => ({
  fist: { uk: 'кулак', en: 'fist' },
  hand: { uk: 'долоня', en: 'palm side' },
  arm: { uk: 'передпліччя', en: 'forearm' },
  heel: { uk: 'п’ята ззаду', en: 'back of the heel' },
  sole: { uk: 'підошва', en: 'sole' },
  top: { uk: 'стопа зверху', en: 'top of the foot' },
  body: { uk: 'тіло', en: 'body' },
}[TOOL_KIND[zone] ?? 'hand']);

/* ───────────── stances ───────────── */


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
          {/* sole illustration, toes forward; the left foot is the mirrored right sole */}
          <G transform={side < 0 ? 'scale(-1 1)' : undefined}>
            <SvgImage href={SOLE_IMG} x={-10} y={-24} width={20} height={48} opacity={light ? 0.35 : 1} />
          </G>
          {light && w > 0 ? <Ellipse cx={0} cy={-12} rx={7.5} ry={5} fill={c.red} opacity={0.75} /> : null}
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

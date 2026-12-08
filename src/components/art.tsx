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
 * Hand and foot tools: detailed illustrations (toon-shaded renders of the app's 3D model, tools/atlas).
 * Each entry: [image, width, height, overlay shapes in image pixels].
 */
const ILL = {
  hand: require('../../assets/atlas/hand.png'), fistSide: require('../../assets/atlas/fist-side.png'), fistTop: require('../../assets/atlas/fist-top.png'),
  sole: require('../../assets/atlas/sole.png'), footTop: require('../../assets/atlas/foot-top.png'), footSide: require('../../assets/atlas/foot-side.png'),
};
type Shape = ['e', number, number, number, number] | ['c', number, number, number] | ['l', number[][], number];
const H = ['hand', 329, 600] as const, S = ['sole', 237, 600] as const;
const ILL_TOOL: Record<string, [keyof typeof ILL, number, number, Shape[]]> = {
  'Ap joomuk': ['fistSide', 300, 231, [['e', 284, 95, 14, 55]]],
  'Dung joomuk': ['fistSide', 300, 231, [['e', 225, 24, 55, 13]]],
  'Yop joomuk': ['fistTop', 340, 374, [['l', [[35, 165], [120, 150], [200, 128]], 14]]],
  Sonkal: [...H, [['l', [[38, 250], [50, 320], [78, 395]], 18]]],
  'Sonkal dung': [...H, [['l', [[222, 200], [236, 265]], 16]]],
  'Sun sonkut': [...H, [['c', 224, 42, 16], ['c', 134, 16, 16], ['c', 66, 50, 16]]],
  'Songarak badak': [...H, [['e', 220, 95, 14, 30], ['e', 136, 70, 14, 32], ['e', 75, 100, 13, 28], ['e', 35, 160, 12, 22]]],
  Jiap: [...H, [['e', 220, 110, 15, 45]]],
  'Umji batang': [...H, [['c', 228, 326, 22]]],
  Palmok: [...H, [['l', [[140, 440], [145, 570]], 110]]],
  'An palmok': [...H, [['l', [[202, 430], [210, 572]], 18]]],
  'Bakat palmok': [...H, [['l', [[72, 430], [66, 575]], 18]]],
  'Ap kumchi': [...S, [['e', 130, 150, 72, 34]]],
  'Dwit kumchi': [...S, [['e', 120, 528, 52, 42]]],
  Balkut: [...S, [['e', 128, 42, 96, 30]]],
  Balkal: [...S, [['l', [[25, 200], [35, 350], [70, 480]], 16]]],
  'Balkal dung': [...S, [['l', [[208, 200], [197, 330], [176, 470]], 16]]],
  Dwitchook: ['footSide', 529, 431, [['e', 16, 330, 13, 52]]],
  'Bal dung': ['footTop', 217, 600, [['e', 110, 230, 55, 62]]],
  'Yop bal dung': ['footTop', 217, 600, [['e', 196, 220, 14, 56]]],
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

type Kind = 'fist' | 'hand' | 'sole' | 'top' | 'body';
export const TOOL_KIND: Record<string, Kind> = {
  'Ap joomuk': 'fist', 'Dung joomuk': 'fist', 'Yop joomuk': 'fist',
  Sonkal: 'hand', 'Sonkal dung': 'hand', 'Sun sonkut': 'hand', 'Songarak badak': 'hand', Jiap: 'hand', 'Umji batang': 'hand',
  Palmok: 'hand', 'An palmok': 'hand', 'Bakat palmok': 'hand',
  'Ap kumchi': 'sole', 'Dwit kumchi': 'sole', Dwitchook: 'sole', Balkal: 'sole', 'Balkal dung': 'sole', Balkut: 'sole',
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
            <SvgImage href={SOLE_IMG} x={-9.5} y={-24} width={19} height={48} opacity={light ? 0.35 : 1} />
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

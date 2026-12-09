// Schematic illustrations drawn in SVG: the body map, striking/blocking tools of the hand and foot, and stance footprints.
import type React from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Image as SvgImage, Line, Mask, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { StanceSpec } from '../content/extra';
import { useTheme } from '../lib/theme';


/* ───────────── highlight markers ───────────── */

type Shape = ['e', number, number, number, number] | ['c', number, number, number] | ['l', number[][], number];
const pathD = (pts: number[][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
let maskSeq = 0;
/**
 * Every highlight in the Atlas uses this one style: a soft translucent fill with a crisp outline of the same
 * on-screen width. `px` = image units per screen pixel, so outlines look identical at any image size.
 * Strokes along an edge ('l') are drawn as capsules: outer stroke minus inner stroke via a mask gives the outline.
 */
function Markers({ shapes, px, color, vw, vh }: { shapes: Shape[]; px: number; color: string; vw: number; vh: number }) {
  const t = 2.2 * px, fillOp = 0.28;
  const id = `mk${maskSeq++}`;
  const lines = shapes.filter((s): s is ['l', number[][], number] => s[0] === 'l');
  return (
    <>
      {lines.length ? (
        <Defs>
          <Mask id={id} x={0} y={0} width={vw} height={vh} maskUnits="userSpaceOnUse">
            <Rect x={0} y={0} width={vw} height={vh} fill="#fff" />
            {lines.map((l, i) => <Path key={i} d={pathD(l[1])} stroke="#000" strokeWidth={l[2]} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
          </Mask>
        </Defs>
      ) : null}
      {shapes.map((sh, i) => sh[0] === 'e'
        ? <G key={i}><Ellipse cx={sh[1]} cy={sh[2]} rx={sh[3]} ry={sh[4]} fill={color} fillOpacity={fillOp} stroke={color} strokeWidth={t} /></G>
        : sh[0] === 'c'
          ? <G key={i}><Circle cx={sh[1]} cy={sh[2]} r={sh[3]} fill={color} fillOpacity={fillOp} stroke={color} strokeWidth={t} /></G>
          : <G key={i}>
              <Path d={pathD(sh[1])} stroke={color} strokeOpacity={fillOp} strokeWidth={sh[2]} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Path d={pathD(sh[1])} stroke={color} strokeWidth={sh[2] + 2 * t} strokeLinecap="round" strokeLinejoin="round" fill="none" mask={`url(#${id})`} />
            </G>)}
    </>
  );
}

/* ───────────── whole body ───────────── */

export const BODY_ZONES = ['Mori', 'Ko', 'Tok', 'Mok', 'Pal', 'Palkup', 'Palmok', 'Son', 'Myong chi', 'Habokbu', 'Dari', 'Murup', 'Bal'] as const;


/** Front view of the athlete in dobok, FLUX 1.1 pro illustration in the same style as the hand/foot art. */
const BODY_IMG = require('../../assets/atlas/body.png');

const BODY_SHAPES: Record<string, Shape[]> = {
  Mori: [['e', 190, 65, 50, 62]],
  Ko: [['c', 190, 108, 9]],
  Tok: [['e', 190, 136, 18, 8]],
  Mok: [['e', 190, 160, 24, 10]],
  'Myong chi': [['c', 196, 330, 18]],
  Habokbu: [['e', 196, 468, 52, 18]],
  Pal: [['l', [[78, 215], [52, 330], [44, 440]], 50], ['l', [[318, 215], [344, 330], [348, 440]], 50]],
  Palkup: [['c', 50, 335, 22], ['c', 344, 335, 22]],
  Palmok: [['l', [[58, 455], [68, 482]], 28], ['l', [[328, 455], [316, 482]], 28]],
  Son: [['c', 76, 508, 30], ['c', 304, 508, 30]],
  Dari: [['l', [[138, 560], [112, 700], [96, 850]], 72], ['l', [[262, 560], [284, 700], [296, 850]], 72]],
  Murup: [['c', 116, 690, 26], ['c', 282, 690, 26]],
  Bal: [['e', 90, 878, 42, 16], ['e', 296, 878, 42, 16]],
};

// Coordinates are in the illustration's pixels (453 × 900).
export function BodyArt({ zone, size = 260 }: { zone?: string | null; size?: number }) {
  const { c } = useTheme();
  const w = size * (453 / 900);
  const shapes = zone ? BODY_SHAPES[zone] : undefined;
  return (
    <View style={{ width: w, height: size, borderRadius: 18, overflow: 'hidden', backgroundColor: '#fff' }}>
      <Image source={BODY_IMG} style={{ width: w, height: size }} resizeMode="contain" />
      {shapes ? (
        <Svg width={w} height={size} viewBox="0 0 453 900" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Markers shapes={shapes} px={900 / size} color={c.red} vw={453} vh={900} />
        </Svg>
      ) : null}
    </View>
  );
}

/** Full-height athlete in each stance (FLUX 1.1 pro). Stances without a correct render fall back to the footprint diagram only. */
const STANCE_IMG: Record<string, [number, number, number]> = {
  'Charyot sogi': [require('../../assets/atlas/stances/charyot.png'), 325, 640],
  'Moa sogi': [require('../../assets/atlas/stances/moa.png'), 321, 640],
  'Narani sogi': [require('../../assets/atlas/stances/narani.png'), 335, 640],
  'Annun sogi': [require('../../assets/atlas/stances/annun.png'), 421, 640],
  'Gunnun sogi': [require('../../assets/atlas/stances/gunnun.png'), 435, 640],
  'Niunja sogi': [require('../../assets/atlas/stances/niunja.png'), 409, 640],
  'Gojung sogi': [require('../../assets/atlas/stances/gojung.png'), 399, 640],
  'Soojik sogi': [require('../../assets/atlas/stances/soojik.png'), 393, 640],
  'Nachuo sogi': [require('../../assets/atlas/stances/nachuo.png'), 398, 640],
  'Guburyo sogi': [require('../../assets/atlas/stances/guburyo.png'), 362, 640],
};
export const hasStanceImage = (korean: string) => korean in STANCE_IMG;

/** The athlete standing in the stance, on a white plate so the illustration reads the same in light and dark themes. */
export function StanceFigure({ korean, height = 240 }: { korean: string; height?: number }) {
  const e = STANCE_IMG[korean];
  if (!e) return null;
  const [src, iw, ih] = e;
  const w = Math.round(height * iw / ih);
  return (
    <View style={{ width: w + 16, height: height + 16, padding: 8, borderRadius: 16, backgroundColor: '#fff' }}>
      <Image source={src} style={{ width: w, height }} resizeMode="contain" accessibilityIgnoresInvertColors />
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
  heel: require('../../assets/atlas/heel.png'), knee: require('../../assets/atlas/knee.png'),
};
const H = ['hand', 410, 640] as const, S = ['sole', 268, 640] as const, A = ['forearm', 640, 324] as const;
const ILL_TOOL: Record<string, [keyof typeof ILL, number, number, Shape[]]> = {
  'Ap joomuk': ['fistFront', 640, 572, [['e', 365, 80, 58, 42], ['e', 492, 115, 52, 42]]],
  'Dung joomuk': ['fistSide', 487, 371, [['e', 292, 42, 58, 24]]],
  'Yop joomuk': ['fistSide', 487, 371, [['l', [[178, 312], [252, 333], [326, 346]], 26]]],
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
  Murup: ['knee', 399, 640, [['c', 98, 178, 50]]],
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
        <Markers shapes={shapes} px={iw / w} color={c.red} vw={iw} vh={ih} />
      </Svg>
    </View>
  );
}
export const SOLE_IMG = ILL.sole;

/* ───────────── hand and foot tools ───────────── */

type Kind = 'fist' | 'hand' | 'arm' | 'sole' | 'heel' | 'top' | 'leg' | 'body';
export const TOOL_KIND: Record<string, Kind> = {
  'Ap joomuk': 'fist', 'Dung joomuk': 'fist', 'Yop joomuk': 'fist',
  Sonkal: 'hand', 'Sonkal dung': 'hand', 'Sun sonkut': 'hand', 'Songarak badak': 'hand', Jiap: 'hand', 'Umji batang': 'hand',
  Palmok: 'arm', 'An palmok': 'arm', 'Bakat palmok': 'arm',
  'Ap kumchi': 'sole', 'Dwit kumchi': 'sole', Dwitchook: 'heel', Balkal: 'sole', 'Balkal dung': 'sole', Balkut: 'sole',
  'Bal dung': 'top', 'Yop bal dung': 'top',
  Murup: 'leg', Palkup: 'body',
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
  leg: { uk: 'нога збоку', en: 'leg, side view' },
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

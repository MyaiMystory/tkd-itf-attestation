import type { Lang } from '../content/types';
import type { Foot, Key } from './pose';

export interface MoveInfo {
  name: string; legs: string; body: string; arms: string; move: string; gaze: string; breath: string; mist: string;
}
export type Topic = 'legs' | 'body' | 'arms' | 'gaze' | 'breath' | 'mist' | 'move';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The advisor's knowledge for one moment of the pattern (ITF Encyclopedia based). */
export function describe(k: Key, lang: Lang, total: number): MoveInfo {
  const uk = lang === 'uk';
  const W = (f: Foot) => (f === 'L' ? (uk ? 'ліва' : 'left') : uk ? 'права' : 'right');
  const G = (f: Foot) => (f === 'L' ? (uk ? 'лівою' : 'left') : uk ? 'правою' : 'right');
  const breath = uk ? 'Короткий різкий видих у момент завершення техніки.' : 'A short sharp exhale as the technique is completed.';
  if (k.st === 'P' || !k.spec || !k.front || !k.arm || !k.mov) {
    const start = k.n === 0;
    return {
      name: start ? (uk ? 'Готовність: нарані джюнбі соги' : 'Ready: narani junbi sogi') : uk ? 'Кінець: повернення в стійку готовності' : 'End: return to ready posture',
      legs: uk ? 'Паралельна стійка готовності: стопи паралельні на ширині плечей, носки вперед, коліна не заблоковані, вага 50/50.' : 'Parallel ready stance: feet parallel, one shoulder-width apart, toes forward, knees not locked, weight 50/50.',
      body: uk ? 'Корпус фронтально (он мом), спина пряма, плечі розслаблені.' : 'Body full facing (on mom), back straight, shoulders relaxed.',
      arms: uk ? 'Кулаки перед нижньою частиною живота на рівні поясу, приблизно на кулак один від одного, лікті злегка зігнуті.' : 'Fists in front of the lower abdomen at belt height, about a fist apart, elbows slightly bent.',
      move: start ? (uk ? 'Вихідне положення перед командою «Сіджак».' : 'Start position before the command "Sijak".') : uk ? 'Ліва нога повертається до правої в стійку готовності.' : 'The left foot returns next to the right into the ready posture.',
      gaze: uk ? 'Погляд прямо вперед (D).' : 'Eyes straight ahead (D).',
      breath,
      mist: uk ? 'Ноги ширше або вужче плечей, підняті плечі, кулаки надто високо.' : 'Feet wider or narrower than the shoulders, raised shoulders, fists too high.',
    };
  }
  const [, dir, turn] = k.spec;
  const f = k.front, rear: Foot = f === 'L' ? 'R' : 'L', a = k.arm, other: Foot = a === 'L' ? 'R' : 'L';
  let stance: string, legs: string;
  if (k.st === 'W') {
    stance = uk ? `${W(f)} передня стійка (гуннун соги)` : `${W(f)} walking stance (gunnun sogi)`;
    legs = uk
      ? `${cap(W(f))} нога попереду. Довжина стійки ≈1,5 ширини плечей, ширина ≈1 ширина плечей. Переднє коліно зігнуте, гомілка майже вертикальна; задня нога випрямлена. Передня стопа дивиться вперед, задня розвернута назовні не більше ніж на 25°. Вага 50/50.`
      : `${cap(W(f))} foot forward. Length ≈1.5 shoulder widths, width ≈1 shoulder width. Front knee bent so the shin is nearly vertical; rear leg straight. Front foot points forward, rear foot turned out no more than 25°. Weight 50/50.`;
  } else {
    stance = uk ? `${W(rear)} L-стійка (ніунджа соги)` : `${W(rear)} L-stance (niunja sogi)`;
    legs = uk
      ? `L-стійка називається за задньою ногою: ${W(rear)} нога ззаду несе ≈70% ваги, ${W(f)} спереду ≈30%. Обидва коліна зігнуті, заднє коліно над носком задньої стопи. Довжина ≈1,5 ширини плечей від ребра задньої стопи до носка передньої. Стопи утворюють літеру L, обидві розвернуті всередину ≈15°.`
      : `The L-stance is named after the rear leg: the ${W(rear)} rear leg carries ≈70% of the weight, the ${W(f)} front leg ≈30%. Both knees bent, rear knee over the rear toes. Length ≈1.5 shoulder widths from rear footsword to front toes. Feet form an L, both turned in ≈15°.`;
  }
  const body = k.half
    ? uk ? `Напівоборот (бан мом): корпус розвернутий на 45° до напрямку ${dir}, плече блокуючої (${G(a)}) руки попереду. Спина пряма, без нахилу.` : `Half facing (ban mom): body turned 45° to direction ${dir}, the ${W(a)} blocking shoulder forward. Back straight, no leaning.`
    : uk ? `Корпус фронтально (он мом) до напрямку ${dir}: обидва плечі на одній лінії, спина пряма.` : `Full facing (on mom) toward ${dir}: shoulders square, back straight.`;
  let tech: string, arms: string, mist: string;
  if (k.tech === 'punch') {
    tech = uk ? `середній прямий удар ${G(a)} рукою (каунде баро джиругі)` : `middle obverse punch with the ${W(a)} fist (kaunde baro jirugi)`;
    arms = uk
      ? `${cap(W(a))} рука б'є передньою частиною кулака (ап джумок) на середній рівень, на висоті плечей виконавця по центральній лінії; рука майже випрямлена, кулак долонею вниз. ${cap(W(other))} кулак різко повертається на пояс долонею вгору.`
      : `The ${W(a)} forefist (ap joomuk) strikes the middle section at the performer's shoulder height on the centre line; arm almost straight, palm down. The ${W(other)} fist pulls back to the hip, palm up.`;
    mist = uk ? 'Кулак вище або нижче плеча, підняте плече, реакційна рука не на поясі, корпус розвернутий замість фронтального.' : 'Fist above or below shoulder level, raised shoulder, reaction hand not at the hip, body turned instead of full facing.';
  } else if (k.tech === 'low') {
    tech = uk ? `нижній блок зовнішнім передпліччям ${G(a)} руки (назенде бакат палмок макгі)` : `low block with the ${W(a)} outer forearm (najunde bakat palmok makgi)`;
    arms = uk
      ? `${cap(W(a))} зовнішнє передпліччя (бакат палмок) блокує на нижньому рівні: кулак закінчується приблизно на кулак над переднім коліном, трохи збоку від тіла, лікоть ледь зігнутий. Підготовка: блокуючий кулак біля протилежного плеча. ${cap(W(other))} кулак на поясі долонею вгору.`
      : `The ${W(a)} outer forearm (bakat palmok) blocks the low section: the fist ends about one fist above the front knee, slightly outside the body, elbow slightly bent. Preparation: blocking fist near the opposite shoulder. The ${W(other)} fist ends at the hip, palm up.`;
    mist = uk ? 'Блок надто низько або далеко від коліна, пряма рука, корпус фронтально замість напівоберту.' : 'Block too low or far from the knee, locked arm, body full facing instead of half facing.';
  } else {
    tech = uk ? `середній блок внутрішнім передпліччям ${G(a)} руки (каунде ан палмок макгі)` : `middle block with the ${W(a)} inner forearm (kaunde an palmok makgi)`;
    arms = uk
      ? `${cap(W(a))} внутрішнє передпліччя (ан палмок) блокує на середньому рівні: кулак на рівні плеча, лікоть зігнутий приблизно під 90°. Підготовка: блокуючий кулак біля протилежного стегна. ${cap(W(other))} кулак на поясі долонею вгору.`
      : `The ${W(a)} inner forearm (an palmok) blocks the middle section: fist at shoulder level, elbow bent about 90°. Preparation: blocking fist near the opposite hip. The ${W(other)} fist ends at the hip, palm up.`;
    mist = uk ? 'Кулак вище голови або нижче плеча, лікоть далеко від тіла, вага не на задній нозі.' : 'Fist above the head or below the shoulder, elbow far from the body, weight not on the rear leg.';
  }
  const back = turn === 'back', cw = turn === 'cw';
  const move = uk
    ? `${cap(W(k.mov))} нога рухається ${back ? 'назад' : 'до ' + dir}${cw ? ' з поворотом за годинниковою стрілкою' : ''}, проходячи поруч з опорною ногою. Хвиля: розслаблення, підйом, опускання в стійку в момент техніки.`
    : `The ${W(k.mov)} foot moves ${back ? 'backward' : 'to ' + dir}${cw ? ', turning clockwise' : ''}, passing close to the supporting foot. Sine wave: relax, rise, drop into the stance as the technique lands.`;
  const gaze = uk ? `Погляд у напрямку ${dir}, на уявного суперника.` : `Eyes toward ${dir}, on the imaginary opponent.`;
  return { name: `${cap(stance)}, ${tech}`, legs, body, arms, move, gaze, breath, mist };
}

/** Keyword classifier for offline answers. */
export function classify(q: string): Topic | null {
  const s = q.toLowerCase();
  const has = (...w: string[]) => w.some((x) => s.includes(x));
  if (has('помилк', 'mistake', 'error', 'wrong')) return 'mist';
  if (has('ног', 'стоп', 'колін', 'стійк', "п'ят", 'вага', 'ваги', 'leg', 'foot', 'feet', 'knee', 'stance', 'heel', 'weight')) return 'legs';
  if (has('рук', 'кулак', 'лік', 'передпл', 'блок', 'удар', 'arm', 'hand', 'fist', 'elbow', 'block', 'punch')) return 'arms';
  if (has('корп', 'плеч', 'спин', 'стегн', 'body', 'torso', 'shoulder', 'hip', 'back')) return 'body';
  if (has('погляд', 'дивит', 'голов', 'очі', 'eye', 'look', 'head', 'gaze')) return 'gaze';
  if (has('дих', 'breath')) return 'breath';
  if (has('рух', 'крок', 'перех', 'хвил', 'move', 'step', 'wave', 'turn')) return 'move';
  return null;
}

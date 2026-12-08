import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TulScene, { type BodyPart, type Orbit, type Timeline } from '../../components/TulScene';
import { Chip, Eyebrow, Glass, Icon, P, Press, Sheet, TopStats, type IconName } from '../../components/ui';
import { GUPS } from '../../content/reference';
import { advisorOnline, ask, speak, stopSpeaking } from '../../lib/advisor';
import { useSettings } from '../../lib/settings';
import { F, R, TAB_SPACE, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';
import { CHON_JI } from '../../tul/chonji';
import { classify, describe, type Topic } from '../../tul/describe';
import { buildKeys, type Key } from '../../tul/pose';

const CAMS = { front: { az: 0, el: 12 }, side: { az: 90, el: 10 }, back: { az: 180, el: 18 }, top: { az: 10, el: 78 } } as const;
const HL: Partial<Record<Topic, BodyPart>> = { legs: 'legs', arms: 'arms', body: 'body', gaze: 'head' };
const CHIPS: [Topic, IconName, string, string][] = [
  ['legs', 'footsteps', 'Положення ніг', 'Leg position'], ['body', 'body', 'Корпус', 'Body'], ['arms', 'hand-right', 'Руки', 'Arms'],
  ['gaze', 'eye', 'Погляд', 'Eyes'], ['mist', 'warning', 'Типові помилки', 'Common mistakes'], ['move', 'play-forward', 'Як перейти в рух', 'How to move into it'],
];

export default function Trainer() {
  const { lang, t, gup, voice, setVoice } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const keys = useMemo(() => buildKeys(CHON_JI), []);
  const total = keys.length - 1;
  const timeline = useRef<Timeline>({ pos: 0, playing: false, speed: 1 });
  const orbit = useRef<Orbit>({ az: 0, el: 12, dist: 3.8, follow: true });
  const [pos, setPos] = useState(0);
  const [key, setKey] = useState<Key>(keys[0]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [follow, setFollow] = useState(true);
  const [hl, setHl] = useState<BodyPart>(null);
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showAdv, setShowAdv] = useState(false);
  const [cam, setCam] = useState<keyof typeof CAMS>('front');
  const insets = useSafeAreaInsets();
  const strip = useRef<ScrollViewInstance>(null);
  const info = describe(key, lang, total);
  const beltColor = (GUPS.find((g) => g.gup === gup)?.color ?? '#141414').replace('#f4f4f0', '#efeee8');

  const onTick = useCallback((p: number, k: Key, ended: boolean) => {
    setPos(p);
    setKey((old) => (old === k ? old : k));
    if (ended) setPlaying(false);
  }, []);
  const play = (v: boolean) => {
    if (v && timeline.current.pos >= total) timeline.current.pos = 0;
    timeline.current.playing = v;
    setPlaying(v);
  };
  const seek = (p: number) => { play(false); timeline.current.pos = p; setPos(p); };
  const step = (d: 1 | -1) => seek(d > 0 ? Math.min(total, Math.floor(timeline.current.pos + 0.01) + 1) : Math.max(0, Math.ceil(timeline.current.pos - 0.01) - 1));

  async function onAsk(question: string, topic: Topic | null = null) {
    if (busy || !question.trim()) return;
    play(false);
    setBusy(true);
    setAnswer(t({ uk: 'Думаю…', en: 'Thinking…' }));
    const r = await ask({ question, topic, info, lang, n: key.n, tul: 'Chon-Ji', total });
    const tp = topic ?? classify(question);
    setHl(tp ? HL[tp] ?? null : null);
    setAnswer(r.text);
    setBusy(false);
    if (voice) speak(r.text, lang);
  }

  const label = key.n === total ? t({ uk: 'Кін.', en: 'End' }) : String(key.n);
  const SPEEDS = [0.35, 0.6, 1, 1.4];
  const CAM_ORDER = Object.keys(CAMS) as (keyof typeof CAMS)[];
  const CAM_NAME = { front: { uk: 'Спереду', en: 'Front' }, side: { uk: 'Збоку', en: 'Side' }, back: { uk: 'Ззаду', en: 'Behind' }, top: { uk: 'Зверху', en: 'Top' } };
  const nextCam = () => {
    const k = CAM_ORDER[(CAM_ORDER.indexOf(cam) + 1) % CAM_ORDER.length];
    setCam(k); orbit.current.az = CAMS[k].az; orbit.current.el = CAMS[k].el;
  };
  // Breathing cue: inhale while the movement travels, sharp exhale as it locks in.
  const frac = pos - Math.floor(pos);
  const resting = frac < 0.02 || pos >= total;
  const exhale = key.n > 0 && (resting || frac >= 0.62);
  const breath = pos < 0.02 ? 'ready' : exhale ? 'out' : 'in';
  const breathScale = breath === 'in' ? 0.72 + frac * 0.6 : breath === 'out' ? 0.72 : 0.9;
  const cur = Math.min(total, Math.round(pos));
  useEffect(() => { strip.current?.scrollTo({ x: Math.max(0, cur * 52 - 120), animated: true }); }, [cur]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={st.stage}>
        <LinearGradient colors={[c.stageA, c.stageB]} style={StyleSheet.absoluteFill} />
        <TulScene keys={keys} timeline={timeline} orbit={orbit} highlight={hl} belt={beltColor} onTick={onTick} />

        <View style={[st.top, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
          <View style={st.topRow}><TopStats /></View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }} pointerEvents="box-none">
            <View style={{ flex: 1 }} pointerEvents="box-none">
              <Text style={st.tul}>{t({ uk: 'Чон-Джі', en: 'Chon-Ji' })}</Text>
              <Text style={st.tulSub}>{t({ uk: 'Туль 1 · 19 рухів', en: 'Pattern 1 · 19 moves' })}</Text>
            </View>
            <View style={st.breath} accessibilityLabel={t({ uk: 'Дихання', en: 'Breathing' })}>
              <View style={[st.breathDot, { backgroundColor: breath === 'out' ? c.red : breath === 'in' ? c.blue : c.mute, transform: [{ scale: breathScale }] }]} />
              <Text style={st.breathT}>{breath === 'out' ? t({ uk: 'Видих', en: 'Exhale' }) : breath === 'in' ? t({ uk: 'Вдих', en: 'Inhale' }) : t({ uk: 'Готовність', en: 'Ready' })}</Text>
            </View>
          </View>
        </View>

        <View style={st.bottom} pointerEvents="box-none">
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Press onPress={nextCam} accessibilityLabel={t({ uk: 'Змінити ракурс', en: 'Change camera angle' })}>
              <Glass radius={R.pill} style={st.pillBtn}>
                <Icon name="videocam" size={17} color={c.ink} />
                <Text style={st.pillT}>{t(CAM_NAME[cam])}</Text>
              </Glass>
            </Press>
            <Press onPress={() => { const v = !follow; setFollow(v); orbit.current.follow = v; }} accessibilityState={{ selected: follow }} accessibilityLabel={t({ uk: 'Камера стежить', en: 'Camera follows' })}>
              <Glass radius={R.pill} style={st.pillBtn}>
                <Icon name={follow ? 'locate' : 'locate-outline'} size={17} color={follow ? c.red : c.ink} />
              </Glass>
            </Press>
            <View style={{ flex: 1 }} />
            <Press onPress={() => { play(false); setShowAdv(true); }} style={st.ask}>
              <Icon name="chatbubble-ellipses" size={18} color="#fff" />
              <Text style={st.askT}>{t({ uk: 'Радник', en: 'Advisor' })}</Text>
            </Press>
          </View>
        </View>
      </View>

      <View style={[st.panel, { paddingBottom: TAB_SPACE + insets.bottom - 4 }]}>
        <Press onPress={() => { play(false); setShowInfo(true); }} style={st.move} accessibilityLabel={t({ uk: 'Опис руху', en: 'Movement details' })}>
          <View style={st.moveN}><Text style={st.moveNT}>{label}</Text></View>
          <Text style={st.moveT} numberOfLines={2}>{info.name}</Text>
          <Icon name="chevron-forward" size={18} color={c.mute} />
        </Press>
        <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
          {keys.map((k, i) => (
            <Press key={i} onPress={() => seek(i)} accessibilityLabel={`${t({ uk: 'Рух', en: 'Move' })} ${i}`} style={[st.step, i < cur && st.stepDone, i === cur && st.stepOn]}>
              <Text style={[st.stepT, i < cur && { color: c.ink }, i === cur && { color: '#fff' }]}>{i === total ? '■' : i}</Text>
            </Press>
          ))}
        </ScrollView>
        <View style={st.ctl}>
          <Press onPress={() => { const v = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; setSpeed(v); timeline.current.speed = v; }} style={st.side} accessibilityLabel={t({ uk: 'Швидкість', en: 'Speed' })}>
            <Text style={st.sideT}>{speed}×</Text>
          </Press>
          <View style={{ flex: 1 }} />
          <Press accessibilityLabel={t({ uk: 'Попередній рух', en: 'Previous move' })} onPress={() => step(-1)} style={st.cb}><Icon name="play-skip-back" size={22} color={c.ink} /></Press>
          <Press accessibilityLabel={playing ? t({ uk: 'Пауза', en: 'Pause' }) : t({ uk: 'Відтворити', en: 'Play' })} onPress={() => play(!playing)} style={st.playB}>
            <Icon name={playing ? 'pause' : 'play'} size={30} color="#fff" style={playing ? null : { marginLeft: 4 }} />
          </Press>
          <Press accessibilityLabel={t({ uk: 'Наступний рух', en: 'Next move' })} onPress={() => step(1)} style={st.cb}><Icon name="play-skip-forward" size={22} color={c.ink} /></Press>
          <View style={{ flex: 1 }} />
          <Press onPress={() => seek(0)} style={st.side} accessibilityLabel={t({ uk: 'На початок', en: 'Restart' })}>
            <Icon name="refresh" size={22} color={c.ink} />
          </Press>
        </View>
      </View>

      <Sheet open={showAdv} onClose={() => setShowAdv(false)} title={t({ uk: 'Радник', en: 'Advisor' })}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
          <P mute>{t({ uk: `Рух ${label}: ${info.name}. Запитайте про ноги, корпус, руки чи дихання.`, en: `Move ${label}: ${info.name}. Ask about the legs, body, arms or breathing.` })}</P>
          <View style={st.chips}>
            {CHIPS.map(([k, ic, uk, en]) => <Chip key={k} icon={ic} label={lang === 'uk' ? uk : en} onPress={() => onAsk(lang === 'uk' ? uk : en, k)} />)}
          </View>
          {answer ? <Text style={st.answer} accessibilityLiveRegion="polite">{answer}</Text> : null}
          <View style={st.askRow}>
            <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => onAsk(q)} returnKeyType="send"
              placeholder={t({ uk: 'Напр.: куди дивиться задня стопа?', en: 'E.g.: where does the rear foot point?' })}
              placeholderTextColor={c.mute} style={st.input} />
            <Press onPress={() => onAsk(q)} style={st.go} accessibilityLabel={t({ uk: 'Запитати', en: 'Ask' })}><Icon name="arrow-up" size={22} color="#fff" /></Press>
          </View>
          <View style={[st.ctl, { gap: 10 }]}>
            <Icon name="volume-high" size={20} color={c.mute} />
            <P style={{ flex: 1 }}>{t({ uk: 'Відповідати голосом', en: 'Answer by voice' })}</P>
            <Switch value={voice} trackColor={{ true: c.red }} onValueChange={(v) => { setVoice(v); if (!v) stopSpeaking(); }} />
          </View>
          <P small mute>{advisorOnline ? 'Claude' : t({ uk: 'Працює офлайн: відповіді з вбудованого опису рухів.', en: 'Offline: answers come from the built-in movement notes.' })}</P>
        </ScrollView>
      </Sheet>

      <Sheet open={showInfo} onClose={() => setShowInfo(false)} title={`${label} · ${info.name}`}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 16 }}>
          <View style={st.tip}>
            <Icon name="flame" size={20} color={c.red} />
            <P style={{ flex: 1 }}>{t({ uk: 'Кожен рух завершується різким видихом і повною концентрацією: погляд, корпус і удар фіксуються одночасно.', en: 'Every movement ends with a sharp exhale and full focus: eyes, body and strike lock in together.' })}</P>
          </View>
          {([['footsteps', { uk: 'Ноги', en: 'Legs' }, info.legs], ['body', { uk: 'Корпус', en: 'Body' }, info.body], ['hand-right', { uk: 'Руки', en: 'Arms' }, info.arms], ['play-forward', { uk: 'Рух', en: 'Motion' }, info.move], ['eye', { uk: 'Погляд', en: 'Eyes' }, info.gaze]] as const).map(([ic, h, v]) => (
            <View key={h.en} style={{ flexDirection: 'row', gap: 14 }}>
              <View style={st.infoIc}><Icon name={ic} size={18} color={c.ink} /></View>
              <View style={{ flex: 1 }}>
                <Eyebrow style={{ marginBottom: 2 }}>{t(h)}</Eyebrow>
                <P>{v}</P>
              </View>
            </View>
          ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  stage: { flex: 1, borderBottomLeftRadius: R.xl, borderBottomRightRadius: R.xl, overflow: 'hidden' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 20, gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 48 },
  tul: { fontFamily: F.display, fontSize: 40, lineHeight: 46, letterSpacing: -1.4, color: c.ink },
  tulSub: { fontFamily: F.medium, fontSize: 15, color: c.mute },
  breath: { alignItems: 'center', gap: 2, minWidth: 76, marginTop: 4 },
  breathDot: { width: 40, height: 40, borderRadius: 20 },
  breathT: { fontFamily: F.bold, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: c.ink },
  bottom: { position: 'absolute', left: 14, right: 14, bottom: 14 },
  move: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 14, backgroundColor: c.card, borderRadius: R.md + 4, ...shadow(c, dark, 0.6) },
  moveN: { minWidth: 44, height: 44, borderRadius: 14, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  moveNT: { fontFamily: F.display, fontSize: 20, color: '#fff', letterSpacing: -0.5 },
  moveT: { flex: 1, fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: c.ink, letterSpacing: -0.2 },
  pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 46, minWidth: 46, justifyContent: 'center', paddingHorizontal: 14 },
  pillT: { fontFamily: F.semi, fontSize: 14, color: c.ink },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, borderRadius: R.pill, paddingHorizontal: 18, backgroundColor: c.blue, shadowColor: c.blue, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  askT: { fontFamily: F.bold, fontSize: 15, color: '#fff', letterSpacing: -0.2 },
  panel: { paddingHorizontal: 20, paddingTop: 14, gap: 12 },
  step: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, ...shadow(c, dark, 0.4) },
  stepDone: { backgroundColor: c.bg2 },
  stepOn: { backgroundColor: c.red },
  stepT: { fontFamily: F.bold, fontSize: 15, color: c.mute },
  ctl: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cb: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  playB: { width: 72, height: 72, borderRadius: 36, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', shadowColor: c.red, shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  side: { width: 56, height: 48, borderRadius: R.pill, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', ...shadow(c, dark, 0.4) },
  sideT: { fontFamily: F.bold, fontSize: 14, color: c.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  askRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, minHeight: 54, borderRadius: R.pill, paddingHorizontal: 20, fontFamily: F.body, fontSize: 16, color: c.ink, backgroundColor: c.cardAlt },
  go: { width: 54, height: 54, borderRadius: 27, backgroundColor: c.blue, alignItems: 'center', justifyContent: 'center' },
  answer: { padding: 16, borderRadius: R.md, backgroundColor: c.blueSoft, fontFamily: F.body, fontSize: 16, lineHeight: 24, color: c.ink },
  tip: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: R.md, backgroundColor: c.redSoft },
  infoIc: { width: 40, height: 40, borderRadius: 14, backgroundColor: c.cardAlt, alignItems: 'center', justifyContent: 'center' },
});

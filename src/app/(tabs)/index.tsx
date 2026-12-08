import { useCallback, useMemo, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Slider from '../../components/Slider';
import TulScene, { type BodyPart, type Orbit, type Timeline } from '../../components/TulScene';
import { Card, Chip, Eyebrow, H, Icon, P, Press, Screen, type IconName } from '../../components/ui';
import { GUPS } from '../../content/reference';
import { advisorOnline, ask, speak, stopSpeaking } from '../../lib/advisor';
import { useSettings } from '../../lib/settings';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';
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
  return (
    <Screen title={t({ uk: 'Чон-Джі', en: 'Chon-Ji' })} subtitle={t({ uk: 'Туль 1 · 19 рухів · 10→9 гуп', en: 'Pattern 1 · 19 moves · 10→9 gup' })}>
      <View style={st.stage}>
        <LinearGradient colors={[c.stageA, c.stageB]} style={StyleSheet.absoluteFill} />
        <TulScene keys={keys} timeline={timeline} orbit={orbit} highlight={hl} belt={beltColor} onTick={onTick} />
        <View style={st.badge} pointerEvents="none">
          <View style={st.badgeN}><Text style={st.badgeNT}>{label}</Text></View>
          <Text style={st.badgeT} numberOfLines={2}>{info.name}</Text>
        </View>
        <View style={st.cams}>
          {(Object.keys(CAMS) as (keyof typeof CAMS)[]).map((k) => (
            <Press key={k} onPress={() => { orbit.current.az = CAMS[k].az; orbit.current.el = CAMS[k].el; }} style={st.cam}>
              <Text style={st.camT}>{t({ front: { uk: 'Спереду', en: 'Front' }, side: { uk: 'Збоку', en: 'Side' }, back: { uk: 'Ззаду', en: 'Behind' }, top: { uk: 'Зверху', en: 'Top' } }[k])}</Text>
            </Press>
          ))}
        </View>
      </View>

      <Card style={{ gap: 10, padding: 14 }}>
        <View style={st.ctl}>
          <Press accessibilityLabel={t({ uk: 'Попередній рух', en: 'Previous move' })} onPress={() => step(-1)} style={st.cb}><Icon name="play-skip-back" size={20} color={c.ink} /></Press>
          <Press accessibilityLabel={playing ? t({ uk: 'Пауза', en: 'Pause' }) : t({ uk: 'Відтворити', en: 'Play' })} onPress={() => play(!playing)} style={st.playB}>
            <Icon name={playing ? 'pause' : 'play'} size={28} color="#fff" style={playing ? null : { marginLeft: 3 }} />
          </Press>
          <Press accessibilityLabel={t({ uk: 'Наступний рух', en: 'Next move' })} onPress={() => step(1)} style={st.cb}><Icon name="play-skip-forward" size={20} color={c.ink} /></Press>
          <View style={{ flex: 1 }}><Slider value={pos} max={total} onChange={seek} /></View>
        </View>
        <View style={[st.ctl, { justifyContent: 'space-between' }]}>
          <View style={st.speeds}>
            {[0.35, 0.6, 1, 1.4].map((v) => (
              <Press key={v} accessibilityState={{ selected: speed === v }} onPress={() => { setSpeed(v); timeline.current.speed = v; }} style={[st.spd, speed === v && st.spdOn]}>
                <Text style={[st.spdT, speed === v && { color: c.ink, fontFamily: F.bold }]}>{v}×</Text>
              </Press>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="videocam-outline" size={18} color={c.mute} />
            <Switch value={follow} trackColor={{ true: c.red }} onValueChange={(v) => { setFollow(v); orbit.current.follow = v; }} accessibilityLabel={t({ uk: 'Камера стежить', en: 'Camera follows' })} />
          </View>
        </View>
        <P small mute style={{ textAlign: 'center' }}>{t({ uk: 'Проведіть пальцем, щоб обертати; двома пальцями — масштаб.', en: 'Drag to orbit; pinch to zoom.' })}</P>
      </Card>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={st.advIc}><Icon name="chatbubble-ellipses" size={20} color={c.blue} /></View>
          <View style={{ flex: 1 }}>
            <H>{t({ uk: 'Радник', en: 'Advisor' })}</H>
            <P small mute>{advisorOnline ? 'Claude' : t({ uk: 'офлайн-відповіді', en: 'offline answers' })}</P>
          </View>
        </View>
        <P mute>{t({ uk: 'Поставте на паузу і запитайте про положення ніг, корпусу чи рук.', en: 'Pause and ask about the legs, body or arms.' })}</P>
        <View style={st.chips}>
          {CHIPS.map(([k, ic, uk, en]) => <Chip key={k} icon={ic} label={lang === 'uk' ? uk : en} onPress={() => onAsk(lang === 'uk' ? uk : en, k)} />)}
        </View>
        <View style={st.askRow}>
          <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => onAsk(q)} returnKeyType="send"
            placeholder={t({ uk: 'Напр.: куди дивиться задня стопа?', en: 'E.g.: where does the rear foot point?' })}
            placeholderTextColor={c.mute} style={st.input} />
          <Press onPress={() => onAsk(q)} style={st.go} accessibilityLabel={t({ uk: 'Запитати', en: 'Ask' })}><Icon name="send" size={18} color="#fff" /></Press>
        </View>
        <View style={[st.ctl, { gap: 8 }]}>
          <Switch value={voice} trackColor={{ true: c.red }} onValueChange={(v) => { setVoice(v); if (!v) stopSpeaking(); }} />
          <Icon name="volume-high-outline" size={18} color={c.mute} />
          <P>{t({ uk: 'Відповідати голосом', en: 'Answer by voice' })}</P>
        </View>
        {answer ? <Text style={st.answer} accessibilityLiveRegion="polite">{answer}</Text> : null}
      </Card>

      <Card style={{ paddingVertical: 6 }}>
        <Press onPress={() => setShowInfo(!showInfo)} style={st.disc} haptic>
          <Icon name="document-text-outline" size={20} color={c.ink} />
          <H size="m" style={{ flex: 1 }}>{t({ uk: 'Опис руху', en: 'Movement details' })}</H>
          <Icon name={showInfo ? 'chevron-up' : 'chevron-down'} size={20} color={c.mute} />
        </Press>
        {showInfo && ([[{ uk: 'Ноги', en: 'Legs' }, info.legs], [{ uk: 'Корпус', en: 'Body' }, info.body], [{ uk: 'Руки', en: 'Arms' }, info.arms], [{ uk: 'Рух', en: 'Motion' }, info.move], [{ uk: 'Погляд', en: 'Eyes' }, info.gaze]] as const).map(([h, v]) => (
          <View key={h.en} style={{ paddingBottom: 10 }}>
            <Eyebrow style={{ marginBottom: 2 }}>{t(h)}</Eyebrow>
            <P>{v}</P>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  stage: { height: 420, borderRadius: R.lg, overflow: 'hidden', ...shadow(c, dark) },
  badge: { position: 'absolute', left: 10, top: 10, right: 10, backgroundColor: dark ? '#141A2BE6' : '#FFFFFFE6', borderRadius: R.md, padding: 8, flexDirection: 'row', gap: 10, alignItems: 'center' },
  badgeN: { minWidth: 40, height: 40, borderRadius: 12, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeNT: { fontFamily: F.display, fontSize: 20, color: '#fff' },
  badgeT: { flex: 1, fontFamily: F.semi, fontSize: 14, color: c.ink },
  cams: { position: 'absolute', left: 8, right: 8, bottom: 8, flexDirection: 'row', gap: 6, justifyContent: 'center', flexWrap: 'wrap' },
  cam: { flexDirection: 'row', alignItems: 'center', backgroundColor: dark ? '#141A2BE6' : '#FFFFFFE6', borderRadius: R.pill, minHeight: 36, paddingHorizontal: 12 },
  camT: { fontFamily: F.semi, fontSize: 13, color: c.ink },
  ctl: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cb: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.cardAlt, alignItems: 'center', justifyContent: 'center' },
  playB: { width: 58, height: 58, borderRadius: 29, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center' },
  speeds: { flexDirection: 'row', backgroundColor: c.bg2, borderRadius: R.sm, padding: 3, gap: 2 },
  spd: { minWidth: 48, minHeight: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  spdOn: { backgroundColor: c.card },
  spdT: { fontFamily: F.medium, fontSize: 13, color: c.mute },
  advIc: { width: 42, height: 42, borderRadius: 14, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  askRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, minHeight: 50, borderRadius: R.md, paddingHorizontal: 14, fontFamily: F.body, fontSize: 16, color: c.ink, backgroundColor: c.cardAlt, borderWidth: 1, borderColor: c.line },
  go: { width: 50, height: 50, borderRadius: R.md, backgroundColor: c.blue, alignItems: 'center', justifyContent: 'center' },
  answer: { padding: 14, borderRadius: R.md, borderLeftWidth: 4, borderLeftColor: c.blue, backgroundColor: c.blueSoft, fontFamily: F.body, fontSize: 16, lineHeight: 23, color: c.ink },
  disc: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
});

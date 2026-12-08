import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '../../components/Slider';
import TulScene, { type BodyPart, type Orbit, type Timeline } from '../../components/TulScene';
import { Card, Chip, TopBar, s } from '../../components/ui';
import { GUPS } from '../../content/reference';
import { advisorOnline, ask, speak, stopSpeaking } from '../../lib/advisor';
import { useSettings } from '../../lib/settings';
import { C } from '../../lib/theme';
import { CHON_JI } from '../../tul/chonji';
import { classify, describe, type Topic } from '../../tul/describe';
import { buildKeys, type Key } from '../../tul/pose';

const CAMS = { front: { az: 0, el: 12 }, side: { az: 90, el: 10 }, back: { az: 180, el: 18 }, top: { az: 10, el: 78 } } as const;
const HL: Partial<Record<Topic, BodyPart>> = { legs: 'legs', arms: 'arms', body: 'body', gaze: 'head' };
const CHIPS: [Topic, string, string][] = [
  ['legs', 'Положення ніг', 'Leg position'], ['body', 'Корпус', 'Body'], ['arms', 'Руки', 'Arms'],
  ['gaze', 'Погляд', 'Eyes'], ['mist', 'Типові помилки', 'Common mistakes'], ['move', 'Як перейти в рух', 'How to move into it'],
];

export default function Trainer() {
  const { lang, t, gup, voice, setVoice } = useSettings();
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
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <TopBar />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }} keyboardShouldPersistTaps="handled">
        <View style={st.stage}>
          <TulScene keys={keys} timeline={timeline} orbit={orbit} highlight={hl} belt={beltColor} onTick={onTick} />
          <View style={st.badge} pointerEvents="none">
            <Text style={st.badgeN}>{label}</Text>
            <Text style={st.badgeT}>{info.name}</Text>
          </View>
          <View style={st.cams}>
            {(Object.keys(CAMS) as (keyof typeof CAMS)[]).map((c) => (
              <Pressable key={c} accessibilityRole="button" onPress={() => { orbit.current.az = CAMS[c].az; orbit.current.el = CAMS[c].el; }} style={st.cam}>
                <Text style={st.camT}>{t({ front: { uk: 'Спереду', en: 'Front' }, side: { uk: 'Збоку', en: 'Side' }, back: { uk: 'Ззаду', en: 'Behind' }, top: { uk: 'Зверху', en: 'Top' } }[c])}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={st.ctl}>
          <Pressable accessibilityLabel={t({ uk: 'Попередній рух', en: 'Previous move' })} onPress={() => step(-1)} style={st.cb}><Text style={st.cbT}>⏮</Text></Pressable>
          <Pressable accessibilityLabel={playing ? t({ uk: 'Пауза', en: 'Pause' }) : t({ uk: 'Відтворити', en: 'Play' })} onPress={() => play(!playing)} style={[st.cb, { backgroundColor: C.red, borderColor: C.red }]}>
            <Text style={[st.cbT, { color: '#fff' }]}>{playing ? '⏸' : '▶'}</Text>
          </Pressable>
          <Pressable accessibilityLabel={t({ uk: 'Наступний рух', en: 'Next move' })} onPress={() => step(1)} style={st.cb}><Text style={st.cbT}>⏭</Text></Pressable>
          <View style={{ flex: 1 }}><Slider value={pos} max={total} onChange={seek} /></View>
        </View>
        <View style={[st.ctl, { justifyContent: 'space-between' }]}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[0.35, 0.6, 1, 1.4].map((v) => (
              <Chip key={v} label={`${v}×`} active={speed === v} onPress={() => { setSpeed(v); timeline.current.speed = v; }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={s.small}>{t({ uk: 'Стежити', en: 'Follow' })}</Text>
            <Switch value={follow} onValueChange={(v) => { setFollow(v); orbit.current.follow = v; }} />
          </View>
        </View>
        <Text style={s.small}>{t({ uk: 'Проведіть пальцем, щоб обертати; двома пальцями — масштаб.', en: 'Drag to orbit; pinch to zoom.' })}</Text>

        <Card>
          <Text style={s.h2}>{t({ uk: 'Чон-Джі · 19 рухів', en: 'Chon-Ji · 19 movements' })}</Text>
          <Text style={[s.h3, { marginTop: 12 }]}>{t({ uk: 'Радник', en: 'Advisor' })}</Text>
          <Text style={s.small}>{t({ uk: 'Поставте на паузу і запитайте про положення ніг, корпусу чи рук.', en: 'Pause and ask about the legs, body or arms.' })}</Text>
          <View style={st.chips}>
            {CHIPS.map(([k, uk, en]) => <Chip key={k} label={lang === 'uk' ? uk : en} onPress={() => onAsk(lang === 'uk' ? uk : en, k)} />)}
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => onAsk(q)} returnKeyType="send"
              placeholder={t({ uk: 'Напр.: куди дивиться задня стопа?', en: 'E.g.: where does the rear foot point?' })}
              placeholderTextColor={C.mute} style={st.input} />
            <Pressable accessibilityRole="button" onPress={() => onAsk(q)} style={st.go}><Text style={{ color: C.bg, fontWeight: '600' }}>{t({ uk: 'Запитати', en: 'Ask' })}</Text></Pressable>
          </View>
          <View style={[st.ctl, { justifyContent: 'space-between', marginTop: 6 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Switch value={voice} onValueChange={(v) => { setVoice(v); if (!v) stopSpeaking(); }} />
              <Text style={s.body}>{t({ uk: 'Відповідати голосом', en: 'Answer by voice' })}</Text>
            </View>
            <Text style={s.small}>{advisorOnline ? 'Claude' : t({ uk: 'офлайн-відповіді', en: 'offline answers' })}</Text>
          </View>
          {answer ? <Text style={st.answer} accessibilityLiveRegion="polite">{answer}</Text> : null}
          <Pressable onPress={() => setShowInfo(!showInfo)} style={{ marginTop: 14, minHeight: 40, justifyContent: 'center' }}>
            <Text style={s.h3}>{showInfo ? '▾ ' : '▸ '}{t({ uk: 'Опис руху', en: 'Movement details' })}</Text>
          </Pressable>
          {showInfo && ([[{ uk: 'Ноги', en: 'Legs' }, info.legs], [{ uk: 'Корпус', en: 'Body' }, info.body], [{ uk: 'Руки', en: 'Arms' }, info.arms], [{ uk: 'Рух', en: 'Motion' }, info.move], [{ uk: 'Погляд', en: 'Eyes' }, info.gaze]] as const).map(([h, v]) => (
            <View key={h.en} style={{ marginTop: 8 }}>
              <Text style={[s.small, { fontWeight: '600' }]}>{t(h)}</Text>
              <Text style={s.body}>{v}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  stage: { height: 420, borderRadius: 16, overflow: 'hidden', backgroundColor: C.mat, borderWidth: 1, borderColor: C.line },
  badge: { position: 'absolute', left: 10, top: 10, right: 10, backgroundColor: C.card, borderRadius: 12, padding: 10, flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  badgeN: { fontSize: 22, fontWeight: '800', color: C.red },
  badgeT: { flex: 1, fontSize: 14, color: C.ink },
  cams: { position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' },
  cam: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 12, minHeight: 40, paddingHorizontal: 10, justifyContent: 'center' },
  camT: { fontWeight: '600', color: C.ink },
  ctl: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cb: { minWidth: 46, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  cbT: { fontSize: 18, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 },
  input: { flex: 1, minHeight: 46, borderColor: C.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 16, color: C.ink, backgroundColor: C.bg },
  go: { minHeight: 46, borderRadius: 12, backgroundColor: C.ink, paddingHorizontal: 14, justifyContent: 'center' },
  answer: { marginTop: 10, padding: 12, borderLeftWidth: 4, borderLeftColor: C.red, backgroundColor: C.bg, fontSize: 16, lineHeight: 23, color: C.ink },
});

import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BODY_ZONES, BodyArt, StanceArt, StanceFigure, ToolArt, TOOL_KIND, hasStanceImage } from '../components/art';
import { Button, Confetti, Icon, P, Press, ProgressBar } from '../components/ui';
import { STANCES } from '../content/extra';
import { speakKorean, stopSpeaking } from '../lib/advisor';
import { dueCards, grade, loadCards, type Deck, type Flash } from '../lib/cards';
import { error as hapticError, success as hapticOk, tap } from '../lib/feedback';
import { addXp } from '../lib/progress';
import { useSettings } from '../lib/settings';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../lib/theme';

const XP_PER_CARD = 3;

/** Flashcards with spaced repetition: tap to flip, swipe right if you know it, left if not. */
export default function Cards() {
  const { deck = 'all' } = useLocalSearchParams<{ deck?: Deck }>();
  const { t, gup, lang, cardVoice, setCardVoice } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const insets = useSafeAreaInsets();
  const [queue, setQueue] = useState<Flash[] | null>(null);
  const [i, setI] = useState(0);
  const [known, setKnown] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const flip = useRef(new Animated.Value(0)).current;
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => { loadCards().then((s) => setQueue(dueCards(s, deck, gup, 12).slice(0, 20))); }, [deck, gup]);
  const card = queue?.[i];
  const done = !!queue && i >= queue.length;
  // Auto-voicing: read each new card aloud when it appears (toggle in the top bar).
  useEffect(() => { if (card && cardVoice) speakKorean(card.hangul ?? card.front.en); }, [card?.id, cardVoice]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { stopSpeaking(); }, []);
  useEffect(() => { if (done && known > 0) addXp(known * XP_PER_CARD); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const turn = (to: boolean) => {
    setFlipped(to);
    Animated.timing(flip, { toValue: to ? 1 : 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const answer = (ok: boolean) => {
    if (!card) return;
    if (ok) hapticOk(); else hapticError();
    grade(card.id, ok);
    Animated.timing(x, { toValue: ok ? 500 : -500, duration: 200, useNativeDriver: true }).start(() => {
      if (ok) setKnown((k) => k + 1);
      flip.setValue(0); setFlipped(false); x.setValue(0);
      setI((n) => n + 1);
    });
  };
  const answerRef = useRef(answer);
  answerRef.current = answer;
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
    // Claim horizontal drags before the navigator does: a right swipe means "know it", not "go back".
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => x.setValue(g.dx),
    onPanResponderRelease: (_, g) => {
      if (g.dx > 90) answerRef.current(true);
      else if (g.dx < -90) answerRef.current(false);
      else Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
    },
  }), [x]);

  const art = (f: Flash) => {
    const k = f.front.en;
    const stance = STANCES.find((s) => s.korean === k);
    if (stance) return hasStanceImage(k) ? <StanceFigure korean={k} height={190} /> : <StanceArt spec={stance} size={150} />;
    if (TOOL_KIND[k]) return <ToolArt zone={k} size={130} />;
    if ((BODY_ZONES as readonly string[]).includes(k)) return <BodyArt zone={k} size={170} />;
    return null;
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}>
      {/* iOS lets a right swipe anywhere pop the screen; here right swipe = "know it", so the back gesture is off (use ✕). */}
      <Stack.Screen options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
      <View style={st.top}>
        <Press onPress={() => router.back()} style={st.x} accessibilityLabel={t({ uk: 'Закрити', en: 'Close' })}><Icon name="close" size={26} color={c.mute} /></Press>
        <View style={{ flex: 1 }}><ProgressBar value={queue?.length ? Math.min(1, i / queue.length) : 0} height={14} color={c.blue} track={c.bg2} /></View>
        <Text style={st.count}>{queue ? `${Math.min(i + (done ? 0 : 1), queue.length)}/${queue.length}` : ''}</Text>
        <Press onPress={() => { if (cardVoice) stopSpeaking(); setCardVoice(!cardVoice); }} style={st.x} accessibilityRole="switch" accessibilityState={{ checked: cardVoice }} accessibilityLabel={t({ uk: 'Озвучувати картки', en: 'Read cards aloud' })}>
          <Icon name={cardVoice ? 'volume-high' : 'volume-mute'} size={24} color={cardVoice ? c.blue : c.mute} />
        </Press>
      </View>

      {card ? (
        <>
          <View style={st.stage}>
            <Animated.View {...pan.panHandlers} style={[st.cardWrap, { transform: [{ translateX: x }, { rotate: x.interpolate({ inputRange: [-300, 300], outputRange: ['-12deg', '12deg'] }) }] }]}>
              <Pressable style={{ flex: 1 }} onPress={() => { tap(); turn(!flipped); }} accessibilityLabel={t({ uk: 'Перевернути картку', en: 'Flip the card' })}>
                <Animated.View style={[st.card, st.face, { transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }]}>
                  <Text style={st.hint}>{t({ uk: 'Що це означає?', en: 'What does it mean?' })}</Text>
                  <Text style={st.front} adjustsFontSizeToFit numberOfLines={2}>{lang === 'uk' ? card.front.uk : card.front.en}</Text>
                  <Text style={st.sub}>{card.hangul ? `${card.hangul} · ` : ''}{lang === 'uk' ? card.front.en : card.front.uk}</Text>
                  <View style={st.sayGap} />
                  <Text style={st.tapHint}>{t({ uk: 'Торкніться, щоб перевернути', en: 'Tap to flip' })}</Text>
                </Animated.View>
                <Animated.View style={[st.card, st.face, st.back, { transform: [{ perspective: 1200 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] }) }] }]}>
                  <Text style={st.hint}>{lang === 'uk' ? card.front.uk : card.front.en}</Text>
                  {art(card)}
                  <Text style={st.backT} adjustsFontSizeToFit numberOfLines={5}>{t(card.back)}</Text>
                </Animated.View>
              </Pressable>
              {/* Outside the flip Pressable: on iOS the hidden back face swallowed taps, so the speaker flipped the card instead of speaking. */}
              {!flipped && <View pointerEvents="box-none" style={st.sayLayer}>
                <Press onPress={() => speakKorean(card.hangul ?? card.front.en)} style={st.say} accessibilityLabel={t({ uk: 'Послухати вимову', en: 'Hear the pronunciation' })}>
                  <Icon name="volume-high" size={22} color={c.blue} />
                </Press>
              </View>}
              <Animated.View pointerEvents="none" style={[st.stamp, { borderColor: c.ok, right: 20, opacity: x.interpolate({ inputRange: [0, 90], outputRange: [0, 1], extrapolate: 'clamp' }) }]}><Text style={[st.stampT, { color: c.ok }]}>{t({ uk: 'ЗНАЮ', en: 'KNOW' })}</Text></Animated.View>
              <Animated.View pointerEvents="none" style={[st.stamp, { borderColor: c.red, left: 20, opacity: x.interpolate({ inputRange: [-90, 0], outputRange: [1, 0], extrapolate: 'clamp' }) }]}><Text style={[st.stampT, { color: c.red }]}>{t({ uk: 'ЩЕ ВИВЧАЮ', en: 'AGAIN' })}</Text></Animated.View>
            </Animated.View>
          </View>
          <View style={st.btns}>
            <Press onPress={() => answer(false)} style={[st.btn, { backgroundColor: c.redSoft }]}><Icon name="refresh" size={20} color={c.red} /><Text style={[st.btnT, { color: c.red }]}>{t({ uk: 'Ще вивчаю', en: 'Again' })}</Text></Press>
            <Press onPress={() => answer(true)} style={[st.btn, { backgroundColor: c.okSoft }]}><Icon name="checkmark" size={20} color={c.ok} /><Text style={[st.btnT, { color: c.ok }]}>{t({ uk: 'Знаю', en: 'I know it' })}</Text></Press>
          </View>
        </>
      ) : queue ? (
        <View style={st.done}>
          <View style={st.doneIc}><Icon name={queue.length ? 'checkmark-done' : 'moon'} size={44} color={c.blue} /></View>
          <Text style={st.doneH}>{queue.length ? t({ uk: 'Картки на сьогодні пройдено', en: 'Cards done for today' }) : t({ uk: 'Усе повторено', en: 'All caught up' })}</Text>
          <P mute style={{ textAlign: 'center' }}>
            {queue.length
              ? t({ uk: `Знаю: ${known} з ${queue.length}. +${known * XP_PER_CARD} XP. Картки, які ви знаєте, повернуться пізніше, а складні — вже завтра.`, en: `Known: ${known} of ${queue.length}. +${known * XP_PER_CARD} XP. Cards you know return later; hard ones come back tomorrow.` })
              : t({ uk: 'Зараз немає карток до повторення. Поверніться завтра.', en: 'No cards are due right now. Come back tomorrow.' })}
          </P>
          <Button label={t({ uk: 'Готово', en: 'Done' })} onPress={() => router.back()} style={{ alignSelf: 'stretch', marginTop: 12 }} />
          {queue.length > 0 && known >= queue.length * 0.7 ? <Confetti /> : null}
        </View>
      ) : null}
    </View>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, height: 56 },
  x: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: F.bold, fontSize: 15, color: c.mute, minWidth: 44, textAlign: 'right' },
  stage: { flex: 1, padding: 20, justifyContent: 'center' },
  cardWrap: { flex: 1, maxHeight: 520 },
  card: { backgroundColor: c.card, borderRadius: R.xl, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 12, ...shadow(c, dark, 1.4) },
  face: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backfaceVisibility: 'hidden' },
  back: { backgroundColor: dark ? c.cardAlt : c.card },
  hint: { position: 'absolute', top: 22, fontFamily: F.semi, fontSize: 12, letterSpacing: 0.9, textTransform: 'uppercase', color: c.mute },
  front: { fontFamily: F.display, fontSize: 44, lineHeight: 52, color: c.ink, letterSpacing: -1.5, textAlign: 'center' },
  sub: { fontFamily: F.medium, fontSize: 17, color: c.mute, textAlign: 'center' },
  say: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' },
  sayGap: { height: 64 },
  sayLayer: { position: 'absolute', left: 0, right: 0, bottom: 56, alignItems: 'center' },
  tapHint: { position: 'absolute', bottom: 22, fontFamily: F.medium, fontSize: 13, color: c.mute },
  backT: { fontFamily: F.displayM, fontSize: 24, lineHeight: 32, color: c.ink, letterSpacing: -0.5, textAlign: 'center' },
  stamp: { position: 'absolute', top: 60, borderWidth: 3, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  stampT: { fontFamily: F.bold, fontSize: 18, letterSpacing: 1 },
  btns: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  btn: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 60, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  btnT: { fontFamily: F.bold, fontSize: 17, letterSpacing: -0.2 },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 },
  doneIc: { width: 96, height: 96, borderRadius: 48, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  doneH: { fontFamily: F.display, fontSize: 28, lineHeight: 34, color: c.ink, letterSpacing: -0.8, textAlign: 'center' },
});

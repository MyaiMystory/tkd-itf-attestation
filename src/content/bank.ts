// The full question bank: hand-written base questions + questions generated from the reference tables + extra theory.
// Generated questions stay in sync with the tables, so fixing a table fixes its questions.
import { ANATOMY_TERMS, BODY_TERMS, COMMAND_TERMS, DAN_TUL_MEANING, DIR_TERMS, RANK_TERMS, STANCE_TERMS, TECH_TERMS, type XTerm } from './extra';
import { KHARKIV } from './kharkiv';
import { QUESTIONS as BASE } from './questions';
import { COUNTING, GUPS, TENETS, TULS } from './reference';
import type { L10n, Question } from './types';

const L = (uk: string, en: string): L10n => ({ uk, en });
const hash = (s: string) => { let x = 7; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return x; };
/** Three deterministic distractors from `pool`, different from `correct` and from each other. */
function wrong(pool: L10n[], correct: L10n, seed: string, n = 3): L10n[] {
  const out: L10n[] = [], seen = new Set([correct.uk]);
  const start = hash(seed) % pool.length, step = 1 + (hash(seed + '#') % Math.max(1, pool.length - 1));
  for (let i = 0; i < pool.length * 3 && out.length < n; i++) {
    const c = pool[(start + i * step + (i >= pool.length ? i : 0)) % pool.length];
    if (!seen.has(c.uk)) { seen.add(c.uk); out.push(c); }
  }
  return out;
}
const num = (n: number | string): L10n => L(String(n), String(n));
const q = (id: string, minGup: number, cat: string, text: L10n, correct: L10n, others: L10n[], explain: L10n, verify = false): Question =>
  ({ id, minGup, cat, q: text, options: [correct, ...others], explain, ...(verify ? { verify: true } : {}) });

/* ── terms: term → meaning, and meaning → term ── */
const CAT: Record<XTerm['group'], string> = { anatomy: 'body', body: 'body', stance: 'stances', tech: 'tech', dir: 'terms', command: 'commands', rank: 'ranks' };
function termQs(list: XTerm[], reverse: boolean): Question[] {
  const out: Question[] = [];
  const meanings = list.map((t) => t.meaning), names = list.map((t) => L(t.term.uk, t.korean));
  list.forEach((t) => {
    const id = 't.' + t.korean.toLowerCase().replace(/[^a-z]+/g, '-');
    const ex = L(`${t.term.uk} (${t.korean}) — ${t.meaning.uk.toLowerCase()}.`, `${t.korean} — ${t.meaning.en.toLowerCase()}.`);
    out.push(q(id, t.minGup, CAT[t.group], L(`«${t.term.uk}» — це…`, `“${t.korean}” means…`), t.meaning, wrong(meanings, t.meaning, id), ex, t.verify));
    if (reverse) {
      const me = L(t.term.uk, t.korean);
      out.push(q(id + '.r', t.minGup, CAT[t.group], L(`Як корейською «${t.meaning.uk.toLowerCase()}»?`, `What is the Korean for “${t.meaning.en.toLowerCase()}”?`), me, wrong(names, me, id + 'r'), ex, t.verify));
    }
  });
  return out;
}

/* ── patterns ── */
const colour = TULS.filter((t) => t.level > 0 && t.moves);
const dans = TULS.filter((t) => t.level < 0);
export const UK_TUL: Record<string, string> = {
  'Saju Jirugi': 'Саджу Джіругі', 'Saju Makgi': 'Саджу Макгі',
  'Chon-Ji': 'Чон-Джі', 'Dan-Gun': 'Дан-Гун', 'Do-San': 'До-Сан', 'Won-Hyo': 'Вон-Хьо', 'Yul-Gok': 'Юль-Гок', 'Joong-Gun': 'Джунг-Гун', 'Toi-Gye': 'Тої-Ге', 'Hwa-Rang': 'Хва-Ранг', 'Choong-Moo': 'Чунг-Му',
  'Kwang-Gae': 'Кванг-Ге', 'Po-Eun': 'По-Ин', 'Gae-Baek': 'Ге-Бек', 'Eui-Am': 'Ий-Ам', 'Choong-Jang': 'Чунг-Джанг', Juche: 'Чучхе', 'Sam-Il': 'Сам-Іль', 'Yoo-Sin': 'Ю-Сін', 'Choi-Yong': 'Чхве-Йонг',
  'Yon-Gae': 'Йон-Ге', 'Ul-Ji': 'Ул-Джі', 'Moon-Moo': 'Мун-Му', 'So-San': 'Со-Сан', 'Se-Jong': 'Се-Джонг', 'Tong-Il': 'Тонг-Іль',
};
const tn = (name: string) => L(UK_TUL[name] ?? name, name);
const hasBase = new Set(['Chon-Ji', 'Dan-Gun', 'Choong-Moo']); // "how many moves" already hand-written for these

function tulQs(): Question[] {
  const out: Question[] = [];
  const cNames = colour.map((t) => tn(t.name)), cMoves = colour.map((t) => num(t.moves!));
  colour.forEach((t, i) => {
    const name = tn(t.name), id = 'tul.' + t.name.toLowerCase();
    const fact = L(`${name.uk} — ${t.moves} рухів, ${t.level} куп.`, `${t.name} has ${t.moves} movements and belongs to ${t.level} gup.`);
    out.push(q(id + '.gup', t.level, 'tul', L(`Який туль вивчає учень ${t.level} купу?`, `Which pattern is learned at ${t.level} gup?`), name, wrong(cNames, name, id + 'g'), fact));
    out.push(q(id + '.by', t.level, 'tul', L(`Який з учнівських тулів має стільки рухів: ${t.moves}?`, `Which colour-belt pattern has ${t.moves} movements?`), name, wrong(cNames, name, id + 'b'), fact));
    if (!hasBase.has(t.name)) out.push(q(id + '.n', t.level, 'tul', L(`Скільки рухів у тулі ${name.uk}?`, `How many movements are in ${t.name}?`), num(t.moves!), wrong(cMoves, num(t.moves!), id + 'n'), fact));
    if (i > 0) {
      const prev = tn(colour[i - 1].name);
      out.push(q(id + '.after', t.level, 'tul', L(`Який туль іде одразу після ${prev.uk}?`, `Which pattern comes right after ${prev.en}?`), name, wrong(cNames.filter((n) => n.uk !== prev.uk), name, id + 'a'),
        L(`Порядок: ${colour.map((x) => UK_TUL[x.name]).join(' → ')}.`, `Order: ${colour.map((x) => x.name).join(' → ')}.`)));
    }
  });
  const dNames = dans.map((t) => tn(t.name)), dMoves = dans.map((t) => num(t.moves!));
  const dMean = dans.map((t) => DAN_TUL_MEANING[t.name]).filter(Boolean);
  const danOpt = [1, 2, 3, 4, 5, 6].map((d) => L(`${d} дан`, `${d}${d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'} dan`));
  dans.forEach((t) => {
    const name = tn(t.name), id = 'tul.' + t.name.toLowerCase(), d = -t.level;
    const fact = L(`${name.uk} — ${t.moves} рухів, ${d} дан.`, `${t.name} has ${t.moves} movements and belongs to ${danOpt[d - 1].en}.`);
    out.push(q(id + '.n', 0, 'tul', L(`Скільки рухів у тулі ${name.uk}?`, `How many movements are in ${t.name}?`), num(t.moves!), wrong(dMoves, num(t.moves!), id + 'n'), fact));
    out.push(q(id + '.dan', 0, 'tul', L(`Для якого дану туль ${name.uk}?`, `Which dan is ${t.name} for?`), danOpt[d - 1], wrong(danOpt, danOpt[d - 1], id + 'd'), fact));
    const m = DAN_TUL_MEANING[t.name];
    if (m) out.push(q(id + '.m', 0, 'tul', L(`Що означає назва туля ${name.uk}?`, `What does the name ${t.name} refer to?`), m, wrong(dMean, m, id + 'm'), L(`${name.uk}: ${m.uk}.`, `${t.name}: ${m.en}.`), true));
    void dNames;
  });
  return out;
}

/* ── counting, belts, tenets ── */
function basicsQs(): Question[] {
  const out: Question[] = [];
  const words = COUNTING.map((c) => { const [uk, en] = c.split(' · '); return L(uk[0].toUpperCase() + uk.slice(1), en[0].toUpperCase() + en.slice(1)); });
  const nums = words.map((_, i) => num(i + 1));
  const NUM_UK = ['один', 'два', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять', 'десять'];
  const NUM_EN = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const row = L(words.map((w, i) => `${i + 1} — ${w.uk.toLowerCase()}`).join(', ') + '.', words.map((w, i) => `${i + 1} — ${w.en.toLowerCase()}`).join(', ') + '.');
  words.forEach((w, i) => {
    if (![2, 6, 9].includes(i)) out.push(q(`cnt.${i + 1}`, i < 5 ? 10 : 9, 'count', L(`Як корейською «${NUM_UK[i]}»?`, `What is the Korean for “${NUM_EN[i]}”?`), w, wrong(words, w, 'c' + i), row));
    out.push(q(`cnt.${i + 1}.r`, i < 5 ? 10 : 9, 'count', L(`Яке число означає «${w.uk.toLowerCase()}»?`, `Which number is “${w.en.toLowerCase()}”?`), nums[i], wrong(nums, nums[i], 'cr' + i), row));
  });
  const belts = GUPS.map((g) => g.name);
  GUPS.forEach((g) => {
    if (g.gup === 8 || g.gup === 4 || g.gup === 0) return;
    const label = L(`${g.gup} купу`, `${g.gup} gup`);
    out.push(q(`belt.${g.gup}`, Math.min(10, g.gup + 1), 'belts', L(`Який пояс відповідає ${label.uk}?`, `Which belt is ${label.en}?`), g.name, wrong(belts, g.name, 'b' + g.gup),
      L(`${g.gup ? g.gup + ' куп' : '1 дан'} — ${g.name.uk.toLowerCase()}.`, `${g.gup ? g.gup + ' gup' : '1st dan'} — ${g.name.en.toLowerCase()}.`)));
  });
  const tm = TENETS.map((t) => t.meaning), tk = TENETS.map((t) => t.korean);
  const extraM = [L('Сила', 'Strength'), L('Швидкість', 'Speed'), L('Слухняність', 'Obedience')];
  const all = L(TENETS.map((t) => `${t.korean.uk} — ${t.meaning.uk.toLowerCase()}`).join(', ') + '.', TENETS.map((t) => `${t.korean.en} — ${t.meaning.en.toLowerCase()}`).join(', ') + '.');
  TENETS.forEach((t, i) => {
    if (t.korean.en !== 'In Nae') out.push(q(`ten.${i}`, 9, 'tenets', L(`«${t.korean.uk}» означає…`, `“${t.korean.en}” means…`), t.meaning, wrong([...tm, ...extraM], t.meaning, 'tn' + i), all));
    out.push(q(`ten.${i}.r`, 8, 'tenets', L(`Як корейською принцип «${t.meaning.uk.toLowerCase()}»?`, `What is the Korean for the tenet “${t.meaning.en.toLowerCase()}”?`), t.korean, wrong(tk, t.korean, 'tr' + i), all));
  });
  return out;
}

/* ── hand-written extras ── */
const F = false, V = true; // F = from the club files, V = ITF Encyclopedia, instructor should confirm
const HAND: Question[] = [
  // founder's biography (club philosophy file)
  q('bio.born', 8, 'history', L('Коли народився генерал Чой Хонг Хі?', 'When was General Choi Hong Hi born?'), L('9 листопада 1918', '9 November 1918'), [L('11 квітня 1918', '11 April 1918'), L('22 березня 1918', '22 March 1918'), L('9 листопада 1908', '9 November 1908')], L('Засновник Taekwon-Do народився 9 листопада 1918 року.', 'The founder of Taekwon-Do was born on 9 November 1918.'), F),
  q('bio.1930', 6, 'history', L('Чому в 1930 році майбутнього генерала виключили зі школи?', 'Why was the future general expelled from school in 1930?'), L('За антияпонську агітацію', 'For anti-Japanese agitation'), [L('За бійку з учителем', 'For fighting a teacher'), L('За пропуски занять', 'For skipping classes'), L('За заняття бойовими мистецтвами', 'For practising martial arts')], L('У 1930 році його виключили зі школи через антияпонську агітацію.', 'In 1930 he was expelled from school for anti-Japanese agitation.'), F),
  q('bio.1937', 6, 'history', L('Куди генерал Чой вирушив на навчання у 1937 році?', 'Where did General Choi go to study in 1937?'), L('До Японії', 'To Japan'), [L('До Китаю', 'To China'), L('До США', 'To the USA'), L('До Росії', 'To Russia')], L('У 1937 році він поїхав навчатися до Японії, де офіційно тренувався карате.', 'In 1937 he went to study in Japan, where he officially trained in karate.'), F),
  q('bio.prison', 5, 'history', L('За що генерала Чоя було засуджено до 7 років ув’язнення?', 'Why was General Choi sentenced to seven years in prison?'), L('За організацію руху за незалежність Кореї', 'For organising the Korean independence movement'), [L('За відмову служити в армії', 'For refusing military service'), L('За викладання бойових мистецтв', 'For teaching martial arts'), L('За втечу з Японії', 'For escaping from Japan')], L('Після повернення до Пхеньяна його засудили до 7 років за організацію руху за незалежність; у в’язниці він продовжував тренуватись.', 'After returning to Pyongyang he was sentenced to seven years for organising the independence movement; he kept training in prison.'), F),
  q('bio.1945', 5, 'history', L('Що сталося в житті генерала Чоя в серпні 1945 року?', 'What happened in General Choi’s life in August 1945?'), L('Він вийшов із в’язниці й почав військову кар’єру', 'He was released from prison and began his military career'), [L('Він заснував ITF', 'He founded the ITF'), L('Він отримав 9 дан', 'He received his 9th dan'), L('Він переїхав до Канади', 'He moved to Canada')], L('У серпні 1945 року він звільнився з в’язниці та розпочав військову кар’єру.', 'In August 1945 he was released from prison and began his military career.'), F),
  q('bio.1954', 4, 'history', L('Що відбулося у 1954 році?', 'What happened in 1954?'), L('Систематизація техніки та відкриття школи (кван)', 'The technique was systematised and a school (kwan) was opened'), [L('Заснування ITF', 'The ITF was founded'), L('Перший чемпіонат світу', 'The first World Championships'), L('Показ в ООН', 'A demonstration at the UN')], L('У 1954 році генерал систематизував техніку й методику викладання та відкрив школу.', 'In 1954 the general systematised the technique and teaching method and opened a school.'), F),
  q('bio.1959', 4, 'history', L('Яку посаду обійняв генерал Чой у 1959 році?', 'What position did General Choi take in 1959?'), L('Президент спілки Taekwon-Do', 'President of the Taekwon-Do association'), [L('Президент ITF', 'President of the ITF'), L('Міністр оборони', 'Minister of Defence'), L('Посол у Малайзії', 'Ambassador to Malaysia')], L('У 1959 році він став президентом спілки Taekwon-Do.', 'In 1959 he became president of the Taekwon-Do association.'), F),
  q('bio.1967', 3, 'history', L('Чим займався генерал Чой у 1967–1971 роках?', 'What did General Choi do in 1967–1971?'), L('Подорожував, проводив семінари, встановлював правила змагань', 'Travelled, held seminars and set competition rules'), [L('Служив в армії', 'Served in the army'), L('Писав енциклопедію у в’язниці', 'Wrote the encyclopedia in prison'), L('Навчався в Японії', 'Studied in Japan')], L('У ці роки він розвивав Taekwon-Do у світі: семінари, правила змагань, перші турніри.', 'In those years he spread Taekwon-Do worldwide: seminars, competition rules and the first tournaments.'), F),
  q('bio.def', 7, 'basics', L('Як генерал Чой визначав Taekwon-Do?', 'How did General Choi define Taekwon-Do?'), L('Мистецтво боротьби без зброї для самооборони', 'The art of unarmed combat for self-defence'), [L('Мистецтво перемагати будь-якою ціною', 'The art of winning at any cost'), L('Вид олімпійської боротьби', 'A form of Olympic wrestling'), L('Мистецтво володіння зброєю', 'The art of weapons')], L('Taekwon-Do — це «боротьба без зброї для самооборони» та «дисципліна розуму через дисципліну тіла».', 'Taekwon-Do is “unarmed combat for self-defence” and “disciplining the mind through disciplining the body”.'), F),
  q('bio.tae', 10, 'basics', L('Що означає «ТХЕ» у слові Taekwon-Do?', 'What does “TAE” mean in Taekwon-Do?'), L('Нога, удар ногою', 'Foot, to kick'), [L('Кулак, удар рукою', 'Fist, to punch'), L('Шлях', 'The way'), L('Дух', 'Spirit')], L('Tae — нога, Kwon — кулак, Do — шлях.', 'Tae — foot, Kwon — fist, Do — the way.'), F),
  q('bio.kwon', 10, 'basics', L('Що означає «КВОН» у слові Taekwon-Do?', 'What does “KWON” mean in Taekwon-Do?'), L('Кулак, удар рукою', 'Fist, to punch'), [L('Нога, удар ногою', 'Foot, to kick'), L('Шлях', 'The way'), L('Сила', 'Power')], L('Tae — нога, Kwon — кулак, Do — шлях.', 'Tae — foot, Kwon — fist, Do — the way.'), F),
  q('bio.do', 10, 'basics', L('Що означає «ДО» у слові Taekwon-Do?', 'What does “DO” mean in Taekwon-Do?'), L('Шлях', 'The way'), [L('Кулак', 'Fist'), L('Нога', 'Foot'), L('Зал', 'Training hall')], L('Tae — нога, Kwon — кулак, Do — шлях.', 'Tae — foot, Kwon — fist, Do — the way.'), F),
  q('his.itfname', 10, 'basics', L('Як розшифровується ITF?', 'What does ITF stand for?'), L('International Taekwon-Do Federation', 'International Taekwon-Do Federation'), [L('International Tul Federation', 'International Tul Federation'), L('Independent Taekwon-Do Fighters', 'Independent Taekwon-Do Fighters'), L('International Training Forum', 'International Training Forum')], L('ITF — Міжнародна федерація Taekwon-Do.', 'ITF — the International Taekwon-Do Federation.'), F),
  q('his.rank', 9, 'history', L('Який дан мав засновник Taekwon-Do?', 'What dan did the founder of Taekwon-Do hold?'), L('9 дан', '9th dan'), [L('10 дан', '10th dan'), L('7 дан', '7th dan'), L('8 дан', '8th dan')], L('Генерал Чой Хонг Хі мав 9 дан — найвищий у Taekwon-Do ITF.', 'General Choi Hong Hi held 9th dan, the highest in ITF Taekwon-Do.'), F),
  q('his.2000', 8, 'history', L('Скільки років тому, за теорією клубу, зародилося Taekwon-Do?', 'According to the club theory, how long ago did Taekwon-Do originate?'), L('Понад 2000 років тому', 'More than 2,000 years ago'), [L('Близько 100 років тому', 'About 100 years ago'), L('Понад 5000 років тому', 'More than 5,000 years ago'), L('Близько 500 років тому', 'About 500 years ago')], L('Корені Taekwon-Do сягають понад 2000 років, а сама назва з’явилась 11 квітня 1955 року.', 'The roots go back more than 2,000 years; the name itself appeared on 11 April 1955.'), F),
  // belt (club philosophy file)
  q('belt.thick', 8, 'belts', L('Якої товщини має бути пояс?', 'How thick should the belt be?'), L('5 мм', '5 mm'), [L('2 мм', '2 mm'), L('1 см', '1 cm'), L('5 см', '5 cm')], L('Пояс: ширина 5 см, товщина 5 мм.', 'The belt is 5 cm wide and 5 mm thick.'), F),
  q('belt.stripe', 8, 'belts', L('Якої ширини смужка на поясі?', 'How wide is the stripe on the belt?'), L('5 мм', '5 mm'), [L('5 см', '5 cm'), L('1 см', '1 cm'), L('2 см', '2 cm')], L('Смужка шириною 5 мм розташована за 5 см від кінця поясу.', 'The stripe is 5 mm wide and sits 5 cm from the end of the belt.'), F),
  q('belt.stripepos', 7, 'belts', L('На якій відстані від кінця поясу розташована смужка?', 'How far from the end of the belt is the stripe?'), L('5 см', '5 cm'), [L('5 мм', '5 mm'), L('10 см', '10 cm'), L('2 см', '2 cm')], L('Смужка шириною 5 мм розташована за 5 см від кінця поясу.', 'The stripe is 5 mm wide and sits 5 cm from the end of the belt.'), F),
  q('belt.once', 8, 'belts', L('Що НЕ символізує пояс, обв’язаний один раз?', 'What does a belt wrapped once NOT symbolise?'), L('Перемогу будь-якою ціною', 'Victory at any cost'), [L('Зосередженість на одній меті', 'Pursuing one goal'), L('Вірність одному майстру', 'Loyalty to one master'), L('Перемогу одним ударом', 'Victory with one blow')], L('Один оберт: одна мета, повага і вірність одному майстру, перемога одним ударом.', 'One wrap: one goal, respect and loyalty to one master, victory with one blow.'), F),
  // ranks and sparring (club theory file)
  q('rank.bosabom', 1, 'ranks', L('Як називають володаря 1–3 дану?', 'What is a 1st–3rd dan holder called?'), L('Бо-сабом', 'Boosabum'), [L('Сабом', 'Sabum'), L('Сахйон', 'Sahyun'), L('Сасун', 'Sasung')], L('1–3 дан — бо-сабом, 4–6 — сабом, 7–8 — сахйон, 9 — сасун.', '1st–3rd dan — Boosabum, 4th–6th — Sabum, 7th–8th — Sahyun, 9th — Sasung.'), F),
  q('rank.sahyun', 1, 'ranks', L('Як називають майстра 7–8 дану?', 'What is a 7th–8th dan master called?'), L('Сахйон', 'Sahyun'), [L('Сабом', 'Sabum'), L('Бо-сабом', 'Boosabum'), L('Сасун', 'Sasung')], L('1–3 дан — бо-сабом, 4–6 — сабом, 7–8 — сахйон, 9 — сасун.', '1st–3rd dan — Boosabum, 4th–6th — Sabum, 7th–8th — Sahyun, 9th — Sasung.'), F),
  q('rank.sasung', 1, 'ranks', L('Хто такий «Сасун»?', 'Who is a “Sasung”?'), L('Грандмастер, 9 дан', 'Grand Master, 9th dan'), [L('Майстер, 7 дан', 'Master, 7th dan'), L('Інструктор, 4 дан', 'Instructor, 4th dan'), L('Помічник інструктора', 'Assistant instructor')], L('Сасун — грандмастер, володар 9 дану.', 'Sasung is a Grand Master, a 9th dan holder.'), F),
  q('rank.intl', 2, 'ranks', L('З якого дану починається звання міжнародного інструктора?', 'From which dan is one an international instructor?'), L('З 4 дану', 'From 4th dan'), [L('З 1 дану', 'From 1st dan'), L('З 7 дану', 'From 7th dan'), L('З 9 дану', 'From 9th dan')], L('1–3 дан — помічник, 4–6 — міжнародний інструктор, 7–8 — майстер, 9 — грандмастер.', '1st–3rd dan — assistant, 4th–6th — international instructor, 7th–8th — master, 9th — grand master.'), F),
  q('spar.ibo', 7, 'sparring', L('Як називається двокроковий спаринг?', 'What is two-step sparring called?'), L('Ібо матсоґі', 'Ibo matsogi'), [L('Самбо матсоґі', 'Sambo matsogi'), L('Ільбо матсоґі', 'Ilbo matsogi'), L('Джаю матсоґі', 'Jayu matsogi')], L('Самбо — 3 кроки, ібо — 2 кроки, ільбо — 1 крок.', 'Sambo — three steps, ibo — two, ilbo — one.'), F),
  q('spar.ilbo', 6, 'sparring', L('Як називається однокроковий спаринг?', 'What is one-step sparring called?'), L('Ільбо матсоґі', 'Ilbo matsogi'), [L('Ібо матсоґі', 'Ibo matsogi'), L('Самбо матсоґі', 'Sambo matsogi'), L('Джаю матсоґі', 'Jayu matsogi')], L('Самбо — 3 кроки, ібо — 2 кроки, ільбо — 1 крок.', 'Sambo — three steps, ibo — two, ilbo — one.'), F),
  q('spar.extra', 5, 'sparring', L('Що відбувається, якщо після двох раундів нічия?', 'What happens if the bout is tied after two rounds?'), L('Призначають додаткову хвилину', 'One extra minute is added'), [L('Перемагає старший за поясом', 'The higher belt wins'), L('Поєдинок переграють наступного дня', 'The bout is replayed the next day'), L('Перемогу віддають обом', 'Both are declared winners')], L('Формула: 2 раунди по 2 хвилини; при нічиїй додаткова хвилина.', 'Format: two rounds of two minutes; one extra minute if tied.'), F),
  q('spar.golden', 4, 'sparring', L('Що відбувається, якщо й після додаткової хвилини нічия?', 'What if the bout is still tied after the extra minute?'), L('Раунд до першого балу', 'A round to the first point'), [L('Жеребкування', 'A coin toss'), L('Ще два повних раунди', 'Two more full rounds'), L('Зважування спортсменів', 'The athletes are weighed')], L('Якщо знову нічия, проводять раунд до першого балу.', 'If still tied, a round is fought to the first point.'), F),
  q('spar.kesot', 8, 'commands', L('Команда «Кесот» означає…', 'The command “Gyesok” means…'), L('Продовжити бій', 'Continue'), [L('Зупинити бій', 'Stop'), L('Уклін', 'Bow'), L('Розійтись', 'Separate')], L('Хечо — зупинка бою, кесот — продовження.', 'Haechyo stops the bout, gyesok continues it.'), F),
  q('cmd.moyot', 10, 'commands', L('Команда «Мойот» означає…', 'The command “Moyo” means…'), L('Стати в стрій', 'Line up'), [L('Сумирно', 'Attention'), L('Розійтись', 'Dismiss'), L('Почати', 'Begin')], L('Мойот — команда на шикування.', 'Moyo is the command to line up.'), F),
  q('lvl.kaunde', 9, 'levels', L('«Каунде» — це…', '“Kaunde” means…'), L('Середній рівень', 'Middle section'), [L('Нижній рівень', 'Low section'), L('Верхній рівень', 'High section'), L('Бокова стійка', 'Side stance')], L('Назенде — нижній, каунде — середній, нопунде — верхній рівень.', 'Najunde — low, kaunde — middle, nopunde — high section.'), F),
  q('etq.questions', 9, 'etiquette', L('Коли слід ставити запитання тренеру?', 'When should you ask the instructor questions?'), L('Після тренування', 'After training'), [L('Під час виконання вправи', 'While performing an exercise'), L('Під час спарингу', 'During sparring'), L('У будь-який момент, перебиваючи', 'At any moment, interrupting')], L('За правилами залу всі питання тренеру ставлять після тренування.', 'By dojang rules, questions to the instructor are asked after training.'), F),
  q('etq.permission', 10, 'etiquette', L('Чи можна виконувати вправи в залі без дозволу тренера?', 'May you do exercises in the dojang without the instructor’s permission?'), L('Ні', 'No'), [L('Так, якщо тихо', 'Yes, if quietly'), L('Так, старшим поясам', 'Yes, for senior belts'), L('Так, до початку заняття', 'Yes, before class')], L('Вправи не можна виконувати без дозволу тренера.', 'Exercises may not be performed without the instructor’s permission.'), F),
  // tul meanings (club philosophy file)
  q('tulm.hwarang', 3, 'tul', L('Що означає назва туля Хва-Ранг?', 'What does the name Hwa-Rang refer to?'), L('Молодіжний патріотичний загін', 'A patriotic youth group'), [L('Псевдонім філософа', 'A philosopher’s pseudonym'), L('Ім’я адмірала', 'An admiral’s name'), L('Небо і земля', 'Heaven and earth')], L('Хва-Ранг — молодіжний загін держави Сілла.', 'Hwa-Rang was a youth group of the Silla dynasty.'), F),
  q('tulm.toigye37', 4, 'tul', L('Що символізують 37 рухів туля Тої-Ге?', 'What do the 37 movements of Toi-Gye represent?'), L('Місце народження на 37° широти', 'His birthplace on the 37th parallel'), [L('Вік, у якому він помер', 'The age at which he died'), L('37 учнів', '37 students'), L('37 написаних книг', '37 books he wrote')], L('Тої-Ге (Лі Хван) народився на 37° широти.', 'Toi-Gye (Yi Hwang) was born on the 37th degree of latitude.'), F),
  q('tulm.yulgok', 6, 'tul', L('Як називали філософа Юль-Гока?', 'What was the philosopher Yul-Gok called?'), L('«Корейський Конфуцій»', '“The Confucius of Korea”'), [L('«Батько нації»', '“Father of the nation”'), L('«Корейський Сунь-цзи»', '“The Sun Tzu of Korea”'), L('«Великий монах»', '“The great monk”')], L('Юль-Гок — псевдонім філософа Лі І, «корейського Конфуція».', 'Yul-Gok is the pseudonym of the philosopher Yi I, “the Confucius of Korea”.'), F),
  q('tulm.wonhyo', 7, 'tul', L('У якому столітті жив монах Вон-Хьо?', 'In which century did the monk Won-Hyo live?'), L('У VII столітті', 'In the 7th century'), [L('У XVI столітті', 'In the 16th century'), L('У XX столітті', 'In the 20th century'), L('У III столітті до н.е.', 'In the 3rd century BC')], L('Вон-Хьо — буддійський монах VII століття.', 'Won-Hyo was a Buddhist monk of the 7th century.'), F),
  q('tulm.dangun', 9, 'tul', L('Який рік пов’язаний з легендарним Дан-Гуном?', 'Which year is linked to the legendary Dan-Gun?'), L('2333 до н.е.', '2333 BC'), [L('686 н.е.', '686 AD'), L('1955', '1955'), L('37 до н.е.', '37 BC')], L('Дан-Гун — легендарний засновник Кореї (2333 р. до н.е.).', 'Dan-Gun is the legendary founder of Korea (2333 BC).'), F),
  // ITF Encyclopedia — instructor should confirm
  q('th.power', 4, 'theory', L('Скільки складових у «теорії сили» Taekwon-Do?', 'How many elements are in the Taekwon-Do “theory of power”?'), num(6), [num(3), num(5), num(9)], L('Сила реакції, концентрація, рівновага, контроль дихання, маса, швидкість.', 'Reaction force, concentration, equilibrium, breath control, mass and speed.'), V),
  q('th.power.not', 4, 'theory', L('Що з переліку НЕ входить до теорії сили?', 'Which is NOT part of the theory of power?'), L('Гнучкість', 'Flexibility'), [L('Концентрація', 'Concentration'), L('Контроль дихання', 'Breath control'), L('Рівновага', 'Equilibrium')], L('Шість складових: сила реакції, концентрація, рівновага, контроль дихання, маса, швидкість.', 'The six elements: reaction force, concentration, equilibrium, breath control, mass, speed.'), V),
  q('th.breath', 6, 'theory', L('Коли виконують різкий видих у техніці?', 'When is the sharp exhale made in a technique?'), L('У момент завершення руху (удару)', 'At the moment the movement lands'), [L('На початку руху', 'At the start of the movement'), L('Між двома рухами', 'Between two movements'), L('Лише після закінчення туля', 'Only after the pattern ends')], L('Різкий видих у момент удару напружує корпус і збільшує силу; це частина контролю дихання.', 'A sharp exhale at impact tenses the body and adds power; this is part of breath control.'), V),
  q('th.comp', 5, 'theory', L('Скільки частин у складі Taekwon-Do?', 'How many parts make up the composition of Taekwon-Do?'), num(5), [num(3), num(4), num(7)], L('Базова техніка, загартування (дальйон), тулі, спаринг, самозахист.', 'Fundamental movements, conditioning (dallyon), patterns, sparring and self-defence.'), V),
  q('th.24', 7, 'tul', L('Скільки всього тулів у Taekwon-Do ITF?', 'How many patterns are there in ITF Taekwon-Do?'), num(24), [num(19), num(26), num(30)], L('24 тулі символізують 24 години — один день, тобто все життя.', 'The 24 patterns stand for 24 hours — one day, or a whole life.'), V),
  q('th.24why', 5, 'tul', L('Що символізують 24 тулі?', 'What do the 24 patterns symbolise?'), L('24 години доби — усе життя людини', '24 hours of a day — a whole lifetime'), [L('24 провінції Кореї', '24 provinces of Korea'), L('24 учні генерала Чоя', '24 students of General Choi'), L('24 прийоми самозахисту', '24 self-defence techniques')], L('Генерал Чой порівнював людське життя з одним днем у вічності.', 'General Choi compared a human life to a single day in eternity.'), V),
  q('th.samespot', 9, 'tul', L('Де має закінчуватися туль?', 'Where must a pattern end?'), L('У точці, де він почався', 'On the spot where it began'), [L('На крок попереду', 'One step ahead'), L('Обличчям до суддів у будь-якому місці', 'Anywhere, facing the judges'), L('У центрі залу', 'In the centre of the hall')], L('Туль починають і закінчують в одній точці — це показник точності.', 'A pattern begins and ends on the same spot, which shows accuracy.'), V),
  q('th.oath', 8, 'tenets', L('З чого починається клятва учня Taekwon-Do?', 'How does the Taekwon-Do student oath begin?'), L('Я дотримуватимусь принципів Taekwon-Do', 'I shall observe the tenets of Taekwon-Do'), [L('Я ніколи не програю', 'I shall never lose'), L('Я стану чемпіоном', 'I shall become a champion'), L('Я буду найсильнішим', 'I shall be the strongest')], L('Перший рядок клятви: «Я дотримуватимусь принципів Taekwon-Do».', 'The first line of the oath: “I shall observe the tenets of Taekwon-Do”.'), V),
  q('th.oath.n', 7, 'tenets', L('Скільки рядків у клятві учня?', 'How many lines are in the student oath?'), num(5), [num(3), num(7), num(10)], L('Клятва учня має п’ять рядків.', 'The student oath has five lines.'), V),
  q('th.chonji2', 9, 'tul', L('З яких двох частин складається туль Чон-Джі?', 'Which two parts does Chon-Ji consist of?'), L('Небо і Земля', 'Heaven and Earth'), [L('Вогонь і Вода', 'Fire and Water'), L('День і Ніч', 'Day and Night'), L('Атака і Захист', 'Attack and Defence')], L('Перша частина символізує Небо, друга — Землю.', 'The first part represents Heaven, the second the Earth.'), V),
  q('th.dosan', 7, 'tul', L('Чому присвятив життя Ан Чанг Хо (До-Сан)?', 'What did Ahn Chang-Ho (Do-San) devote his life to?'), L('Освіті Кореї та руху за незалежність', 'The education of Korea and its independence movement'), [L('Буддизму', 'Buddhism'), L('Військовій службі', 'Military service'), L('Створенню абетки', 'Creating the alphabet')], L('24 рухи туля символізують усе його життя, присвячене освіті та незалежності Кореї.', 'The 24 movements represent his whole life, devoted to education and Korean independence.'), V),
  q('th.joonggun', 5, 'tul', L('Чим відомий Ан Джунг Гин?', 'What is Ahn Joong-Gun known for?'), L('Убив Хіробумі Іто, першого японського генерал-губернатора Кореї', 'He assassinated Hiro-Bumi Ito, the first Japanese governor-general of Korea'), [L('Створив корейську абетку', 'He created the Korean alphabet'), L('Побудував корабель-черепаху', 'He built the turtle ship'), L('Об’єднав три королівства', 'He united the three kingdoms')], L('Його стратили у в’язниці Люй-Шун у 1910 році у віці 32 років.', 'He was executed at Lui-Shung prison in 1910, aged 32.'), V),
  q('th.choongmoo', 2, 'tul', L('Чому туль Чунг-Му закінчується атакою лівою рукою?', 'Why does Choong-Moo end with a left-hand attack?'), L('Це символ передчасної смерті адмірала, який не встиг розкрити свій потенціал', 'It symbolises the admiral’s untimely death before he could show his full potential'), [L('Адмірал був шульгою', 'The admiral was left-handed'), L('Це найсильніший удар туля', 'It is the strongest strike of the pattern'), L('Так простіше повернутись у вихідну точку', 'It makes returning to the start easier')], L('Завершення лівою рукою символізує його смерть без можливості проявити відданість королю.', 'The left-hand ending symbolises his death without a chance to show his loyalty to the king.'), V),
  q('th.hwarang', 3, 'tul', L('У якій державі виник молодіжний загін Хва-Ранг?', 'In which dynasty did the Hwa-Rang youth group originate?'), L('Сілла', 'Silla'), [L('Когурьо', 'Koguryo'), L('Пекче', 'Baek Je'), L('Чосон', 'Joseon')], L('Хва-Ранг виник у державі Сілла на початку VII століття.', 'Hwa-Rang originated in the Silla dynasty in the early 7th century.'), V),
  q('th.ency', 3, 'history', L('Скільки томів має Енциклопедія Taekwon-Do генерала Чоя?', 'How many volumes does General Choi’s Encyclopedia of Taekwon-Do have?'), num(15), [num(5), num(9), num(24)], L('Енциклопедія Taekwon-Do складається з 15 томів.', 'The Encyclopedia of Taekwon-Do has 15 volumes.'), V),
  q('th.died', 3, 'history', L('Де помер генерал Чой Хонг Хі у 2002 році?', 'Where did General Choi Hong Hi die in 2002?'), L('У Пхеньяні', 'In Pyongyang'), [L('У Сеулі', 'In Seoul'), L('У Торонто', 'In Toronto'), L('У Відні', 'In Vienna')], L('Генерал помер 15 червня 2002 року в Пхеньяні.', 'The general died on 15 June 2002 in Pyongyang.'), V),
  // stances — Encyclopedia
  q('st.gunnun.len', 8, 'stances', L('Яка довжина передньої стійки (гуннун соги)?', 'How long is the walking stance (gunnun sogi)?'), L('1,5 ширини плечей', 'One and a half shoulder widths'), [L('1 ширина плечей', 'One shoulder width'), L('2 ширини плечей', 'Two shoulder widths'), L('3 довжини стопи', 'Three foot lengths')], L('Гуннун соги: довжина 1,5 ширини плечей, ширина 1 ширина плечей.', 'Gunnun sogi: one and a half shoulder widths long, one shoulder width wide.'), V),
  q('st.gunnun.w', 8, 'stances', L('Яка ширина передньої стійки (гуннун соги)?', 'How wide is the walking stance (gunnun sogi)?'), L('1 ширина плечей', 'One shoulder width'), [L('1,5 ширини плечей', 'One and a half shoulder widths'), L('Стопи на одній лінії', 'Feet on one line'), L('2 ширини плечей', 'Two shoulder widths')], L('Гуннун соги: довжина 1,5 ширини плечей, ширина 1 ширина плечей.', 'Gunnun sogi: one and a half shoulder widths long, one shoulder width wide.'), V),
  q('st.annun.w', 8, 'stances', L('Яка ширина стійки вершника (аннун соги)?', 'How wide is the sitting stance (annun sogi)?'), L('1,5 ширини плечей', 'One and a half shoulder widths'), [L('1 ширина плечей', 'One shoulder width'), L('2 ширини плечей', 'Two shoulder widths'), L('Стопи разом', 'Feet together')], L('Аннун соги: 1,5 ширини плечей між стопами, вага порівну.', 'Annun sogi: one and a half shoulder widths between the feet, weight even.'), V),
  q('st.narani', 10, 'stances', L('Як стоять стопи в паралельній стійці (нарані соги)?', 'How are the feet placed in the parallel stance (narani sogi)?'), L('Паралельно на ширині плечей', 'Parallel, one shoulder width apart'), [L('П’яти разом, носки нарізно', 'Heels together, toes apart'), L('Одна попереду іншої', 'One in front of the other'), L('Схрещені', 'Crossed')], L('Нарані соги — стопи паралельно на ширині плечей.', 'Narani sogi — feet parallel, one shoulder width apart.'), V),
  q('st.charyot', 10, 'stances', L('Під яким кутом стоять стопи у стійці «чарйот»?', 'At what angle are the feet in the attention stance?'), L('45°', '45°'), [L('90°', '90°'), L('0° (паралельно)', '0° (parallel)'), L('15°', '15°')], L('Чарйот соги: п’яти разом, стопи під кутом 45°.', 'Charyot sogi: heels together, feet at 45°.'), V),
  q('st.gojung', 6, 'stances', L('Чим фіксована стійка (годжунг соги) відрізняється від L-стійки?', 'How does the fixed stance (gojung sogi) differ from the L-stance?'), L('Вага порівну на обох ногах, стійка довша', 'Weight is even on both legs and the stance is longer'), [L('Вся вага на передній нозі', 'All weight is on the front leg'), L('Стопи паралельні', 'The feet are parallel'), L('Ноги схрещені', 'The legs are crossed')], L('У годжунг соги вага 50/50, у ніунджа соги близько 70% на задній нозі.', 'Gojung sogi is 50/50; niunja sogi has about 70% on the rear leg.'), V),
  q('st.dwitbal', 4, 'stances', L('Де більшість ваги у стійці «двітбаль соги»?', 'Where is most of the weight in the rear foot stance?'), L('На задній нозі', 'On the rear leg'), [L('На передній нозі', 'On the front leg'), L('Порівну', 'Evenly'), L('На колінах', 'On the knees')], L('У двітбаль соги майже вся вага на задній нозі, передня торкається підлоги подушечкою.', 'In dwitbal sogi nearly all weight is on the rear leg; the front foot touches with its ball.'), V),
  q('st.name', 6, 'stances', L('За якою ногою називають L-стійку (праву чи ліву)?', 'Which leg names an L-stance (right or left)?'), L('За задньою ногою', 'The rear leg'), [L('За передньою ногою', 'The front leg'), L('За ногою, що ближче до суперника', 'The leg nearer the opponent'), L('Завжди права', 'Always right')], L('L-стійку називають за задньою (опорною) ногою, передню стійку — за передньою.', 'An L-stance is named after the rear (supporting) leg, a walking stance after the front leg.'), V),
];

const NEW: Question[] = [
  ...termQs(COMMAND_TERMS, false), ...termQs(ANATOMY_TERMS, true), ...termQs(BODY_TERMS, true), ...termQs(STANCE_TERMS, true),
  ...termQs(TECH_TERMS, true), ...termQs(DIR_TERMS, true), ...termQs(RANK_TERMS, false),
  ...tulQs(), ...basicsQs(), ...HAND, ...KHARKIV,
];

export const QUESTIONS: Question[] = [...BASE, ...NEW];

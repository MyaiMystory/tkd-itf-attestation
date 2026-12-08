// Extra reference data that feeds the reference tab, flashcards and generated questions.
// `verify: true` = taken from Gen. Choi Hong Hi's Encyclopedia of Taekwon-Do (checked against the online text at
// romashikk.github.io/Encyclopedia-of-Taekwon-Do and the ITKD stances essay), not from the club's own files; an instructor should confirm.
import type { L10n, Term } from './types';

const L = (uk: string, en: string): L10n => ({ uk, en });

export interface XTerm extends Term { group: 'anatomy' | 'body' | 'stance' | 'tech' | 'dir' | 'command' | 'rank'; minGup: number; verify?: boolean }
const x = (group: XTerm['group'], minGup: number, uk: string, korean: string, mUk: string, mEn: string, verify = true): XTerm =>
  ({ group, minGup, term: L(uk, korean), korean, meaning: L(mUk, mEn), verify });

/** Attacking and blocking tools from the ITF body-parts chart in the project files; meanings per the ITF Encyclopedia. */
export const BODY_TERMS: XTerm[] = [
  x('body', 7, 'Сун сонкут', 'Sun sonkut', 'Прямі кінчики пальців («спис»)', 'Straight fingertips'),
  x('body', 4, 'Сонгарак бадак', 'Songarak badak', 'Подушечки пальців', 'Finger belly'),
  x('body', 3, 'Джіап', 'Jiap', 'Натискний палець', 'Press finger'),
  x('body', 6, 'Балкут', 'Balkut', 'Пальці стопи', 'Toes'),
  x('body', 5, 'Двіт кумчі', 'Dwit kumchi', 'Задня частина підошви', 'Back sole'),
  x('body', 7, 'Дунг джумок', 'Dung joomuk', 'Тильна частина кулака', 'Back fist'),
  x('body', 6, 'Йоп джумок', 'Yop joomuk', 'Бокова частина кулака', 'Side fist'),
  x('body', 8, 'Ан палмок', 'An palmok', 'Внутрішнє передпліччя', 'Inner forearm'),
  x('body', 9, 'Бакат палмок', 'Bakat palmok', 'Зовнішнє передпліччя', 'Outer forearm'),
  x('body', 5, 'Сонкаль дунг', 'Sonkal dung', 'Зворотне ребро долоні', 'Reverse knife-hand'),
  x('body', 6, 'Баль дунг', 'Bal dung', 'Підйом стопи', 'Instep'),
  x('body', 3, 'Йоп баль дунг', 'Yop bal dung', 'Бокова частина підйому стопи', 'Side instep'),
  x('body', 4, 'Балкаль дунг', 'Balkal dung', 'Зворотне ребро стопи', 'Reverse footsword'),
  x('body', 3, 'Умджі батанг', 'Umji batang', 'Основа великого пальця', 'Thumb ridge'),
];

/** General body parts, from the video in the project files (IMG_7292). */
export const ANATOMY_TERMS: XTerm[] = [
  x('anatomy', 9, 'Морі', 'Mori', 'Голова', 'Head', false),
  x('anatomy', 9, 'Ко', 'Ko', 'Ніс', 'Nose', false),
  x('anatomy', 9, 'Ток', 'Tok', 'Підборіддя', 'Chin', false),
  x('anatomy', 9, 'Мок', 'Mok', 'Шия', 'Neck', false),
  x('anatomy', 9, 'Паль', 'Pal', 'Рука', 'Arm', false),
  x('anatomy', 9, 'Сон', 'Son', 'Кисть', 'Hand', false),
  x('anatomy', 8, 'Мьонг чі', 'Myong chi', 'Сонячне сплетіння', 'Solar plexus', false),
  x('anatomy', 8, 'Хабокбу', 'Habokbu', 'Низ живота', 'Lower abdomen', false),
  x('anatomy', 9, 'Дарі', 'Dari', 'Нога', 'Leg', false),
  x('anatomy', 9, 'Баль', 'Bal', 'Стопа', 'Foot', false),
];

export const STANCE_TERMS: XTerm[] = [
  x('stance', 10, 'Чарйот соги', 'Charyot sogi', 'Стійка «струнко»', 'Attention stance'),
  x('stance', 10, 'Нарані соги', 'Narani sogi', 'Паралельна стійка', 'Parallel stance'),
  x('stance', 10, 'Аннун соги', 'Annun sogi', 'Стійка вершника (сидяча)', 'Sitting stance'),
  x('stance', 7, 'Годжунг соги', 'Gojung sogi', 'Фіксована стійка', 'Fixed stance'),
  x('stance', 6, 'Губурьо соги', 'Guburyo sogi', 'Зігнута стійка (на одній нозі)', 'Bending stance'),
  x('stance', 5, 'Кьоча соги', 'Kyocha sogi', 'Схрещена стійка', 'X-stance'),
  x('stance', 4, 'Двітбаль соги', 'Dwitbal sogi', 'Стійка на задній нозі', 'Rear foot stance'),
  x('stance', 4, 'Начуо соги', 'Nachuo sogi', 'Низька стійка', 'Low stance'),
  x('stance', 6, 'Моа соги', 'Moa sogi', 'Стійка «ноги разом»', 'Close stance'),
  x('stance', 3, 'Сооджик соги', 'Soojik sogi', 'Вертикальна стійка', 'Vertical stance'),
];

export const TECH_TERMS: XTerm[] = [
  x('tech', 10, 'Ап чагі', 'Ap chagi', 'Прямий удар ногою вперед', 'Front kick'),
  x('tech', 8, 'Йоп чагі', 'Yop chagi', 'Боковий удар ногою', 'Side kick'),
  x('tech', 8, 'Доллйо чагі', 'Dollyo chagi', 'Круговий удар ногою', 'Turning kick'),
  x('tech', 6, 'Двіт чагі', 'Dwit chagi', 'Удар ногою назад', 'Back kick'),
  x('tech', 6, 'Нерйо чагі', 'Naeryo chagi', 'Удар ногою зверху вниз', 'Downward kick'),
  x('tech', 4, 'Бандае доллйо чагі', 'Bandae dollyo chagi', 'Зворотний круговий удар ногою', 'Reverse turning kick'),
  x('tech', 4, 'Горо чагі', 'Golcho chagi', 'Удар-гак ногою', 'Hooking kick'),
  x('tech', 3, 'Твімйо чагі', 'Twimyo chagi', 'Удар ногою у стрибку', 'Flying kick'),
  x('tech', 9, 'Чукйо макгі', 'Chookyo makgi', 'Блок, що піднімається (верхній)', 'Rising block'),
  x('tech', 8, 'Дебі макгі', 'Daebi makgi', 'Захисний блок двома руками', 'Guarding block'),
  x('tech', 7, 'Хечо макгі', 'Hechyo makgi', 'Розвідний (клиноподібний) блок', 'Wedging block'),
  x('tech', 6, 'Доллімйо макгі', 'Dollimyo makgi', 'Круговий блок', 'Circular block'),
  x('tech', 9, 'Тулгі', 'Tulgi', 'Колючий удар кінчиками пальців', 'Thrust'),
  x('tech', 9, 'Терігі', 'Taerigi', 'Рубаючий удар', 'Strike'),
  x('tech', 5, 'Гьокпа', 'Gyokpa', 'Розбивання предметів', 'Breaking'),
  x('tech', 5, 'Дальйон', 'Dallyon', 'Загартування тіла', 'Conditioning'),
];

export const DIR_TERMS: XTerm[] = [
  x('dir', 9, 'Ап', 'Ap', 'Передній, вперед', 'Front'),
  x('dir', 9, 'Йоп', 'Yop', 'Боковий, убік', 'Side'),
  x('dir', 9, 'Двіт', 'Dwit', 'Задній, назад', 'Back'),
  x('dir', 9, 'Орун', 'Orun', 'Правий', 'Right'),
  x('dir', 9, 'Вен', 'Wen', 'Лівий', 'Left'),
  x('dir', 8, 'Ан', 'An', 'Внутрішній', 'Inner'),
  x('dir', 8, 'Бакат', 'Bakat', 'Зовнішній', 'Outer'),
  x('dir', 8, 'Баро', 'Baro', 'Однойменний (рука і нога з одного боку)', 'Obverse'),
  x('dir', 8, 'Бандае', 'Bandae', 'Різнойменний (протилежний)', 'Reverse'),
];

/** Commands from the club theory file that were missing from the base list (source spelling kept, standard romanisation added). */
export const COMMAND_TERMS: XTerm[] = [
  x('command', 10, 'Мацогі джюнбі', 'Matsogi junbi', 'Прийняти бойову стійку', 'Take a fighting stance', false),
  x('command', 10, 'Комон (Гуман)', 'Goman', 'Закінчити вправу', 'Stop, finish', false),
  x('command', 9, 'Свійо', 'Swiyo', 'Вільно, відпочити', 'At ease'),
  x('command', 9, 'Хесан', 'Haessan', 'Розійтись', 'Dismiss'),
  x('command', 9, 'Двіро тора', 'Dwiro torah', 'Кругом', 'About turn'),
];

export const RANK_TERMS: XTerm[] = [
  x('rank', 1, 'Бо-сабом', 'Boosabum', 'Помічник інструктора (1–3 дан)', 'Assistant instructor (1st–3rd dan)', false),
  x('rank', 1, 'Сабом', 'Sabum', 'Інструктор (4–6 дан)', 'Instructor (4th–6th dan)', false),
  x('rank', 1, 'Сахйон', 'Sahyun', 'Майстер (7–8 дан)', 'Master (7th–8th dan)', false),
  x('rank', 1, 'Сасун', 'Sasung', 'Грандмастер (9 дан)', 'Grand Master (9th dan)', false),
];

export const EXTRA_TERMS: XTerm[] = [...COMMAND_TERMS, ...ANATOMY_TERMS, ...STANCE_TERMS, ...TECH_TERMS, ...DIR_TERMS, ...BODY_TERMS, ...RANK_TERMS];

/** Meanings of black-belt patterns (ITF Encyclopedia). */
export const DAN_TUL_MEANING: Record<string, L10n> = {
  'Kwang-Gae': L('Кванг Ге То Ван, 19-й король Когурьо, що повернув втрачені землі; 39 рухів — перші цифри 391 р.', 'Kwang-Gae-Toh-Wang, 19th king of Koguryo, who regained lost territories; 39 moves — the first two figures of 391 AD'),
  'Po-Eun': L('Псевдонім поета і вченого Чон Мон Джу (XIV ст.), символ вірності королю', 'Pseudonym of the poet and scholar Chong Mong-Chu (14th c.), a symbol of loyalty'),
  'Gae-Baek': L('Ге Бек, великий полководець держави Пекче (660 р.)', 'Gae-Baek, a great general of the Baek Je dynasty (660 AD)'),
  'Eui-Am': L('Псевдонім Сон Бьон Хі, лідера руху за незалежність 1 березня 1919 р.', 'Pseudonym of Son Byong Hi, leader of the independence movement of 1 March 1919'),
  'Choong-Jang': L('Псевдонім генерала Кім Док Рьона (династія Лі, XIV ст.)', 'Pseudonym of General Kim Duk Ryang (Yi dynasty, 14th c.)'),
  'Juche': L('Філософська ідея: людина — господар усього і сама вирішує свою долю', 'The philosophical idea that man is the master of everything and decides his own destiny'),
  'Sam-Il': L('Рух за незалежність Кореї 1 березня 1919 р.; 33 рухи — 33 патріоти', 'The Korean independence movement of 1 March 1919; 33 moves — the 33 patriots'),
  'Yoo-Sin': L('Генерал Кім Ю Сін (Сілла); 68 рухів — 668 р., рік об’єднання Кореї', 'General Kim Yoo Sin (Silla); 68 moves — 668 AD, the year Korea was united'),
  'Choi-Yong': L('Генерал Чхве Йон, головнокомандувач династії Корьо (XIV ст.)', 'General Choi Yong, commander-in-chief of the Koryo dynasty (14th c.)'),
  'Yon-Gae': L('Полководець Йон Ге Сомун (Когурьо); 49 рухів — 649 р.', 'General Yon Gae Somoon (Koguryo); 49 moves — 649 AD'),
  'Ul-Ji': L('Полководець Ильчі Мундок, що захистив Корею від вторгнення Тан у 612 р.', 'General Ul-Ji Moon Dok, who defended Korea against the Tang invasion in 612 AD'),
  'Moon-Moo': L('Мун Му, 30-й король Сілла; 61 рух — 661 р., початок правління', 'Moon-Moo, 30th king of Silla; 61 moves — 661 AD, when he came to the throne'),
  'So-San': L('Псевдонім монаха Чхве Хьон Уна (1520–1604), що зібрав загін монахів-воїнів', 'Pseudonym of the monk Choi Hyong Ung (1520–1604), who organised a corps of monk soldiers'),
  'Se-Jong': L('Король Седжон, творець корейської абетки (1443); 24 рухи — 24 літери', 'King Se-Jong, who invented the Korean alphabet (1443); 24 moves — its 24 letters'),
  'Tong-Il': L('Об’єднання Кореї, розділеної з 1945 р.', 'The unification of Korea, divided since 1945'),
};

/** Hangul for text-to-speech pronunciation. Keyed by the romanised term. */
export const HANGUL: Record<string, string> = {
  Dobok: '도복', Dojang: '도장', Ti: '띠', Tul: '틀', Kihap: '기합', Charyot: '차렷', Kyungye: '경례', Junbi: '준비', Sijak: '시작',
  Haechyo: '헤쳐', Gyesok: '계속', Goman: '그만', Najunde: '낮은데', Kaunde: '가운데', Nopunde: '높은데',
  'Gunnun sogi': '걷는 서기', 'Niunja sogi': '니은자 서기', 'Annun sogi': '앉는 서기', 'Narani sogi': '나란히 서기', 'Charyot sogi': '차렷 서기', 'Moa sogi': '모아 서기',
  Makgi: '막기', Jirugi: '지르기', Chagi: '차기', 'Ap chagi': '앞차기', 'Yop chagi': '옆차기', 'Dollyo chagi': '돌려차기', 'Dwit chagi': '뒤차기', 'Naeryo chagi': '내려차기',
  'Ap joomuk': '앞주먹', Sonkal: '손칼', Balkal: '발칼', 'Ap kumchi': '앞꿈치', Dwitchook: '뒤축', Palmok: '팔목', Palkup: '팔굽', Murup: '무릎',
  Mori: '머리', Ko: '코', Tok: '턱', Mok: '목', Pal: '팔', Son: '손', 'Myong chi': '명치', Habokbu: '하복부', Dari: '다리', Bal: '발',
  Balkut: '발끝', 'Bal dung': '발등', 'Dung joomuk': '등주먹', 'Yop joomuk': '옆주먹', 'An palmok': '안팔목', 'Bakat palmok': '바깥팔목', 'Sonkal dung': '손칼등', 'Sun sonkut': '선 손끝',
  Ap: '앞', Yop: '옆', Dwit: '뒤', Orun: '오른', Wen: '왼', An: '안', Bakat: '바깥', Baro: '바로', Bandae: '반대',
  'Jayu matsogi': '자유 맞서기', Hosinsool: '호신술',
  hana: '하나', dul: '둘', set: '셋', net: '넷', dasot: '다섯', yosot: '여섯', ilgop: '일곱', yodul: '여덟', ahop: '아홉', yol: '열',
  'Ye Ui': '예의', 'Yom Chi': '염치', 'In Nae': '인내', 'Guk Gi': '극기', 'Baekjul Boolgool': '백절불굴',
  // Terms and pattern names that are otherwise read from Latin letters; hangul makes the Korean voice pronounce them properly.
  Doyang: '도장', Moa: '모아', 'Narani junbi sogi': '나란히 준비 서기', 'Sambo matsogi': '삼보 맞서기', 'Ibo matsogi': '이보 맞서기', 'Ilbo matsogi': '일보 맞서기',
  'Matsogi junbi': '맞서기 준비', Swiyo: '쉬어', Haessan: '해산', 'Dwiro torah': '뒤로 돌아',
  'Gojung sogi': '고정 서기', 'Guburyo sogi': '굽혀 서기', 'Kyocha sogi': '교차 서기', 'Dwitbal sogi': '뒷발 서기', 'Nachuo sogi': '낮추어 서기', 'Soojik sogi': '수직 서기',
  'Bandae dollyo chagi': '반대 돌려차기', 'Golcho chagi': '걸쳐 차기', 'Twimyo chagi': '뛰며 차기', 'Chookyo makgi': '추켜 막기', 'Daebi makgi': '대비 막기', 'Hechyo makgi': '헤쳐 막기', 'Dollimyo makgi': '돌리며 막기',
  Tulgi: '틀기', Taerigi: '때리기', Gyokpa: '격파', Dallyon: '단련', 'Songarak badak': '손가락 바닥', Jiap: '지압', 'Dwit kumchi': '뒤꿈치', 'Yop bal dung': '옆 발등', 'Balkal dung': '발칼등', 'Umji batang': '엄지 바탕',
  Boosabum: '부사범', Sabum: '사범', Sahyun: '사현', Sasung: '사성',
  'Saju Jirugi': '사주 지르기', 'Saju Makgi': '사주 막기', 'Chon-Ji': '천지', 'Dan-Gun': '단군', 'Do-San': '도산', 'Won-Hyo': '원효', 'Yul-Gok': '율곡', 'Joong-Gun': '중근', 'Toi-Gye': '퇴계', 'Hwa-Rang': '화랑', 'Choong-Moo': '충무',
  'Kwang-Gae': '광개', 'Po-Eun': '포은', 'Gae-Baek': '계백', 'Eui-Am': '의암', 'Choong-Jang': '충장', Juche: '주체', 'Sam-Il': '삼일', 'Yoo-Sin': '유신', 'Choi-Yong': '최영',
  'Yon-Gae': '연개', 'Ul-Ji': '을지', 'Moon-Moo': '문무', 'So-San': '서산', 'Se-Jong': '세종', 'Tong-Il': '통일',
};

/** Top-view footprint diagram of a stance. Units: 1 = one shoulder width. y grows forward. */
export interface StanceSpec {
  korean: string;
  /** [x, y, rotation°, light?] for the left and right foot; light = only the ball of the foot touches or the foot is raised */
  L: [number, number, number, boolean?];
  R: [number, number, number, boolean?];
  /** share of body weight on the left / right foot, % */
  weight: [number, number];
  note: L10n;
}
export const STANCES: StanceSpec[] = [
  { korean: 'Charyot sogi', L: [-0.09, 0, -22], R: [0.09, 0, 22], weight: [50, 50], note: L('П’яти разом, стопи під кутом 45°. Руки вздовж тіла, кулаки злегка стиснуті.', 'Heels together, feet at 45°. Arms hang naturally, fists lightly clenched.') },
  { korean: 'Moa sogi', L: [-0.13, 0, 0], R: [0.13, 0, 0], weight: [50, 50], note: L('Стопи разом і паралельно.', 'Feet together and parallel.') },
  { korean: 'Narani sogi', L: [-0.5, 0, 0], R: [0.5, 0, 0], weight: [50, 50], note: L('Стопи паралельно на ширині плечей.', 'Feet parallel, one shoulder width apart.') },
  { korean: 'Annun sogi', L: [-0.75, 0, 0], R: [0.75, 0, 0], weight: [50, 50], note: L('Ширина 1,5 ширини плечей, коліна зігнуті й розведені назовні, спина пряма.', 'One and a half shoulder widths wide, knees bent and pushed outward, back straight.') },
  { korean: 'Gunnun sogi', L: [-0.5, 0.75, 0], R: [0.5, -0.75, 25], weight: [50, 50], note: L('Довжина 1,5 ширини плечей, ширина 1. Передня нога зігнута, задня пряма; задня стопа розвернута до 25° назовні.', 'One and a half shoulder widths long, one wide. Front knee bent, rear leg straight; rear foot turned out up to 25°.') },
  { korean: 'Niunja sogi', L: [-0.05, 0.7, 15], R: [0.15, -0.6, 75], weight: [30, 70], note: L('Довжина близько 1,5 ширини плечей. Стопи майже під прямим кутом, обидві на 15° всередину. Близько 70% ваги на задній нозі.', 'About one and a half shoulder widths long. Feet almost at a right angle, both turned 15° inward. About 70% of the weight on the rear leg.') },
  { korean: 'Gojung sogi', L: [-0.05, 0.85, 15], R: [0.15, -0.7, 75], weight: [50, 50], note: L('Схожа на L-стійку, але довша, і вага порівну на обох ногах.', 'Like the L-stance but longer, with the weight evenly on both legs.') },
  { korean: 'Dwitbal sogi', L: [-0.05, 0.5, 25, true], R: [0.12, -0.4, 75], weight: [10, 90], note: L('Довжина 1 ширина плечей. Майже вся вага на задній нозі, передня торкається підлоги лише подушечкою.', 'One shoulder width long. Almost all weight on the rear leg; only the ball of the front foot touches the floor.') },
  { korean: 'Soojik sogi', L: [-0.05, 0.5, 15], R: [0.12, -0.4, 75], weight: [40, 60], note: L('Довжина 1 ширина плечей, ноги прямі. Близько 60% ваги на задній нозі.', 'One shoulder width long, legs straight. About 60% of the weight on the rear leg.') },
  { korean: 'Nachuo sogi', L: [-0.5, 1.0, 0], R: [0.5, -1.0, 25], weight: [50, 50], note: L('Як передня стійка, але довша на одну стопу.', 'Like the walking stance but one foot longer.') },
  { korean: 'Kyocha sogi', L: [0.12, 0.12, 10, true], R: [-0.08, -0.05, 0], weight: [10, 90], note: L('Ноги схрещені: вага на опорній нозі, друга торкається підлоги подушечкою стопи.', 'Legs crossed: weight on the supporting foot, the ball of the other foot touches the floor.') },
  { korean: 'Guburyo sogi', L: [-0.3, 0.25, -20, true], R: [0.1, 0, 0], weight: [0, 100], note: L('Стійка на одній зігнутій нозі; друга стопа піднята до коліна опорної ноги. Готовність до удару ногою.', 'Standing on one bent leg with the other foot raised to the knee of the supporting leg. A ready position for kicking.') },
];

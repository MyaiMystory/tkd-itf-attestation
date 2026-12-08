import type { Category, Gup, Tul, Term, Tenet } from './types';

export const CATEGORIES: Record<string, Category> = {
 "basics": {
  "uk": "Основи",
  "en": "Basics"
 },
 "history": {
  "uk": "Історія",
  "en": "History"
 },
 "terms": {
  "uk": "Терміни",
  "en": "Terms"
 },
 "commands": {
  "uk": "Команди",
  "en": "Commands"
 },
 "count": {
  "uk": "Рахунок",
  "en": "Counting"
 },
 "etiquette": {
  "uk": "Етикет",
  "en": "Etiquette"
 },
 "belts": {
  "uk": "Пояси",
  "en": "Belts"
 },
 "tenets": {
  "uk": "Принципи",
  "en": "Tenets"
 },
 "levels": {
  "uk": "Рівні",
  "en": "Sections"
 },
 "tul": {
  "uk": "Тулі",
  "en": "Patterns"
 },
 "stances": {
  "uk": "Стійки",
  "en": "Stances"
 },
 "theory": {
  "uk": "Теорія",
  "en": "Theory"
 },
 "sparring": {
  "uk": "Спаринг",
  "en": "Sparring"
 },
 "body": {
  "uk": "Частини тіла",
  "en": "Body parts"
 },
 "ranks": {
  "uk": "Звання",
  "en": "Ranks"
 },
 "tech": {
  "uk": "Техніка",
  "en": "Techniques"
 }
};

export const GUPS: Gup[] = [
 {
  "gup": 10,
  "name": {
   "uk": "Білий",
   "en": "White"
  },
  "color": "#f4f4f0",
  "stripe": null
 },
 {
  "gup": 9,
  "name": {
   "uk": "Білий, жовта смужка",
   "en": "White, yellow stripe"
  },
  "color": "#f4f4f0",
  "stripe": "#f2c500"
 },
 {
  "gup": 8,
  "name": {
   "uk": "Жовтий",
   "en": "Yellow"
  },
  "color": "#f2c500",
  "stripe": null
 },
 {
  "gup": 7,
  "name": {
   "uk": "Жовтий, зелена смужка",
   "en": "Yellow, green stripe"
  },
  "color": "#f2c500",
  "stripe": "#1f9a3e"
 },
 {
  "gup": 6,
  "name": {
   "uk": "Зелений",
   "en": "Green"
  },
  "color": "#1f9a3e",
  "stripe": null
 },
 {
  "gup": 5,
  "name": {
   "uk": "Зелений, синя смужка",
   "en": "Green, blue stripe"
  },
  "color": "#1f9a3e",
  "stripe": "#1f4fd1"
 },
 {
  "gup": 4,
  "name": {
   "uk": "Синій",
   "en": "Blue"
  },
  "color": "#1f4fd1",
  "stripe": null
 },
 {
  "gup": 3,
  "name": {
   "uk": "Синій, червона смужка",
   "en": "Blue, red stripe"
  },
  "color": "#1f4fd1",
  "stripe": "#d8262c"
 },
 {
  "gup": 2,
  "name": {
   "uk": "Червоний",
   "en": "Red"
  },
  "color": "#d8262c",
  "stripe": null
 },
 {
  "gup": 1,
  "name": {
   "uk": "Червоний, чорна смужка",
   "en": "Red, black stripe"
  },
  "color": "#d8262c",
  "stripe": "#111"
 },
 {
  "gup": 0,
  "name": {
   "uk": "Чорний (1 дан)",
   "en": "Black (1st dan)"
  },
  "color": "#141414",
  "stripe": null
 }
];

// level: gup (10..1) or dan as a negative number (-1 = 1st dan)
export const TULS: Tul[] = [
 {
  "name": "Saju Jirugi",
  "moves": null,
  "level": 10,
  "meaning": {
   "uk": "Чотиристоронній удар",
   "en": "Four-direction punch"
  }
 },
 {
  "name": "Saju Makgi",
  "moves": null,
  "level": 10,
  "meaning": {
   "uk": "Чотиристоронній блок",
   "en": "Four-direction block"
  }
 },
 {
  "name": "Chon-Ji",
  "moves": 19,
  "level": 9,
  "meaning": {
   "uk": "Небо і земля; початок історії людства",
   "en": "Heaven and earth; the creation of the world"
  }
 },
 {
  "name": "Dan-Gun",
  "moves": 21,
  "level": 8,
  "meaning": {
   "uk": "Легендарний засновник Кореї (2333 р. до н.е.)",
   "en": "Legendary founder of Korea (2333 BC)"
  }
 },
 {
  "name": "Do-San",
  "moves": 24,
  "level": 7,
  "meaning": {
   "uk": "Псевдонім патріота Ан Чанг Хо; 24 рухи — його життя",
   "en": "Pseudonym of patriot Ahn Chang-Ho; 24 moves — his whole life"
  }
 },
 {
  "name": "Won-Hyo",
  "moves": 28,
  "level": 6,
  "meaning": {
   "uk": "Монах, що приніс буддизм у Сілла (686 р.)",
   "en": "Monk who introduced Buddhism to Silla (686 AD)"
  }
 },
 {
  "name": "Yul-Gok",
  "moves": 38,
  "level": 5,
  "meaning": {
   "uk": "Філософ Лі І, «корейський Конфуцій»; 38° широти",
   "en": "Philosopher Yi I, \"Confucius of Korea\"; 38th latitude"
  }
 },
 {
  "name": "Joong-Gun",
  "moves": 32,
  "level": 4,
  "meaning": {
   "uk": "Патріот Ан Джунг Гин; страчений у 32 роки",
   "en": "Patriot Ahn Joong-Gun; executed at 32"
  }
 },
 {
  "name": "Toi-Gye",
  "moves": 37,
  "level": 3,
  "meaning": {
   "uk": "Вчений Лі Хван; 37° широти",
   "en": "Scholar Yi Hwang; 37th latitude"
  }
 },
 {
  "name": "Hwa-Rang",
  "moves": 29,
  "level": 2,
  "meaning": {
   "uk": "Молодіжний загін Сілла; 29-та піхотна дивізія",
   "en": "Silla youth group; 29th Infantry Division"
  }
 },
 {
  "name": "Choong-Moo",
  "moves": 30,
  "level": 1,
  "meaning": {
   "uk": "Адмірал Лі Сун Сін, «корабель-черепаха»",
   "en": "Admiral Yi Soon-Sin, the turtle ship"
  }
 },
 {
  "name": "Kwang-Gae",
  "moves": 39,
  "level": -1,
  "meaning": null
 },
 {
  "name": "Po-Eun",
  "moves": 36,
  "level": -1,
  "meaning": null
 },
 {
  "name": "Gae-Baek",
  "moves": 44,
  "level": -1,
  "meaning": null
 },
 {
  "name": "Eui-Am",
  "moves": 45,
  "level": -2,
  "meaning": null
 },
 {
  "name": "Choong-Jang",
  "moves": 52,
  "level": -2,
  "meaning": null
 },
 {
  "name": "Juche",
  "moves": 45,
  "level": -2,
  "meaning": null
 },
 {
  "name": "Sam-Il",
  "moves": 33,
  "level": -3,
  "meaning": null
 },
 {
  "name": "Yoo-Sin",
  "moves": 68,
  "level": -3,
  "meaning": null
 },
 {
  "name": "Choi-Yong",
  "moves": 46,
  "level": -3,
  "meaning": null
 },
 {
  "name": "Yon-Gae",
  "moves": 49,
  "level": -4,
  "meaning": null
 },
 {
  "name": "Ul-Ji",
  "moves": 42,
  "level": -4,
  "meaning": null
 },
 {
  "name": "Moon-Moo",
  "moves": 61,
  "level": -4,
  "meaning": null
 },
 {
  "name": "So-San",
  "moves": 72,
  "level": -5,
  "meaning": null
 },
 {
  "name": "Se-Jong",
  "moves": 24,
  "level": -5,
  "meaning": null
 },
 {
  "name": "Tong-Il",
  "moves": 56,
  "level": -6,
  "meaning": null
 }
];

export const TERMS: Term[] = [
 {
  "term": {
   "uk": "Добок",
   "en": "Dobok"
  },
  "korean": "Dobok",
  "meaning": {
   "uk": "Костюм",
   "en": "Uniform"
  }
 },
 {
  "term": {
   "uk": "Доджан",
   "en": "Dojang"
  },
  "korean": "Dojang",
  "meaning": {
   "uk": "Зал",
   "en": "Training hall"
  }
 },
 {
  "term": {
   "uk": "Доянг",
   "en": "Doyang"
  },
  "korean": "Doyang",
  "meaning": {
   "uk": "Майданчик для змагань",
   "en": "Competition area"
  }
 },
 {
  "term": {
   "uk": "Ті",
   "en": "Ti"
  },
  "korean": "Ti",
  "meaning": {
   "uk": "Пояс",
   "en": "Belt"
  }
 },
 {
  "term": {
   "uk": "Туль",
   "en": "Tul"
  },
  "korean": "Tul",
  "meaning": {
   "uk": "Комплекс вправ",
   "en": "Pattern"
  }
 },
 {
  "term": {
   "uk": "Кіхап",
   "en": "Kihap"
  },
  "korean": "Kihap",
  "meaning": {
   "uk": "Викрик",
   "en": "Shout"
  }
 },
 {
  "term": {
   "uk": "Мойот",
   "en": "Moa"
  },
  "korean": "Moa",
  "meaning": {
   "uk": "Стати в стрій",
   "en": "Line up"
  }
 },
 {
  "term": {
   "uk": "Чарйот",
   "en": "Charyot"
  },
  "korean": "Charyot",
  "meaning": {
   "uk": "Сумирно",
   "en": "Attention"
  }
 },
 {
  "term": {
   "uk": "Кюне",
   "en": "Kyungye"
  },
  "korean": "Kyungye",
  "meaning": {
   "uk": "Уклін",
   "en": "Bow"
  }
 },
 {
  "term": {
   "uk": "Джюнбі",
   "en": "Junbi"
  },
  "korean": "Junbi",
  "meaning": {
   "uk": "Приготуватися",
   "en": "Ready"
  }
 },
 {
  "term": {
   "uk": "Сіджак",
   "en": "Sijak"
  },
  "korean": "Sijak",
  "meaning": {
   "uk": "Почати",
   "en": "Begin"
  }
 },
 {
  "term": {
   "uk": "Хечо",
   "en": "Haechyo"
  },
  "korean": "Haechyo",
  "meaning": {
   "uk": "Зупинка бою",
   "en": "Break"
  }
 },
 {
  "term": {
   "uk": "Кесот",
   "en": "Gyesok"
  },
  "korean": "Gyesok",
  "meaning": {
   "uk": "Продовжити",
   "en": "Continue"
  }
 },
 {
  "term": {
   "uk": "Назенде",
   "en": "Najunde"
  },
  "korean": "Najunde",
  "meaning": {
   "uk": "Нижній рівень",
   "en": "Low section"
  }
 },
 {
  "term": {
   "uk": "Каунде",
   "en": "Kaunde"
  },
  "korean": "Kaunde",
  "meaning": {
   "uk": "Середній рівень",
   "en": "Middle section"
  }
 },
 {
  "term": {
   "uk": "Нопунде",
   "en": "Nopunde"
  },
  "korean": "Nopunde",
  "meaning": {
   "uk": "Верхній рівень",
   "en": "High section"
  }
 },
 {
  "term": {
   "uk": "Гуннун соги",
   "en": "Gunnun sogi"
  },
  "korean": "Gunnun sogi",
  "meaning": {
   "uk": "Передня стійка",
   "en": "Walking stance"
  }
 },
 {
  "term": {
   "uk": "Ніунджа соги",
   "en": "Niunja sogi"
  },
  "korean": "Niunja sogi",
  "meaning": {
   "uk": "L-стійка",
   "en": "L-stance"
  }
 },
 {
  "term": {
   "uk": "Нарані джюнбі соги",
   "en": "Narani junbi sogi"
  },
  "korean": "Narani junbi sogi",
  "meaning": {
   "uk": "Паралельна стійка готовності",
   "en": "Parallel ready stance"
  }
 },
 {
  "term": {
   "uk": "Макгі",
   "en": "Makgi"
  },
  "korean": "Makgi",
  "meaning": {
   "uk": "Блок",
   "en": "Block"
  }
 },
 {
  "term": {
   "uk": "Джиругі",
   "en": "Jirugi"
  },
  "korean": "Jirugi",
  "meaning": {
   "uk": "Удар (прямий)",
   "en": "Punch / thrust"
  }
 },
 {
  "term": {
   "uk": "Чагі",
   "en": "Chagi"
  },
  "korean": "Chagi",
  "meaning": {
   "uk": "Удар ногою",
   "en": "Kick"
  }
 },
 {
  "term": {
   "uk": "Ап джумок",
   "en": "Ap joomuk"
  },
  "korean": "Ap joomuk",
  "meaning": {
   "uk": "Передній кулак",
   "en": "Forefist"
  }
 },
 {
  "term": {
   "uk": "Сонкаль",
   "en": "Sonkal"
  },
  "korean": "Sonkal",
  "meaning": {
   "uk": "Ребро долоні",
   "en": "Knife-hand"
  }
 },
 {
  "term": {
   "uk": "Балкаль",
   "en": "Balkal"
  },
  "korean": "Balkal",
  "meaning": {
   "uk": "Ребро стопи",
   "en": "Footsword"
  }
 },
 {
  "term": {
   "uk": "Ап кумчі",
   "en": "Ap kumchi"
  },
  "korean": "Ap kumchi",
  "meaning": {
   "uk": "Подушечка стопи",
   "en": "Ball of the foot"
  }
 },
 {
  "term": {
   "uk": "Дві чук",
   "en": "Dwitchook"
  },
  "korean": "Dwitchook",
  "meaning": {
   "uk": "П'ятка",
   "en": "Heel"
  }
 },
 {
  "term": {
   "uk": "Палмок",
   "en": "Palmok"
  },
  "korean": "Palmok",
  "meaning": {
   "uk": "Передпліччя",
   "en": "Forearm"
  }
 },
 {
  "term": {
   "uk": "Палкуп",
   "en": "Palkup"
  },
  "korean": "Palkup",
  "meaning": {
   "uk": "Лікоть",
   "en": "Elbow"
  }
 },
 {
  "term": {
   "uk": "Муруп",
   "en": "Murup"
  },
  "korean": "Murup",
  "meaning": {
   "uk": "Коліно",
   "en": "Knee"
  }
 },
 {
  "term": {
   "uk": "Самбо матсоґі",
   "en": "Sambo matsogi"
  },
  "korean": "Sambo matsogi",
  "meaning": {
   "uk": "3-кроковий спаринг",
   "en": "3-step sparring"
  }
 },
 {
  "term": {
   "uk": "Ібо матсоґі",
   "en": "Ibo matsogi"
  },
  "korean": "Ibo matsogi",
  "meaning": {
   "uk": "2-кроковий спаринг",
   "en": "2-step sparring"
  }
 },
 {
  "term": {
   "uk": "Ільбо матсоґі",
   "en": "Ilbo matsogi"
  },
  "korean": "Ilbo matsogi",
  "meaning": {
   "uk": "1-кроковий спаринг",
   "en": "1-step sparring"
  }
 },
 {
  "term": {
   "uk": "Джаю матсоґі",
   "en": "Jayu matsogi"
  },
  "korean": "Jayu matsogi",
  "meaning": {
   "uk": "Вільний спаринг",
   "en": "Free sparring"
  }
 },
 {
  "term": {
   "uk": "Хосінсуль",
   "en": "Hosinsool"
  },
  "korean": "Hosinsool",
  "meaning": {
   "uk": "Самозахист",
   "en": "Self-defence"
  }
 }
];

export const COUNTING: string[] = ["хана · hana","дуль · dul","сет · set","нет · net","дасот · dasot","йосот · yosot","ільгоп · ilgop","йодоль · yodul","агоп · ahop","йоль · yol"];

export const TENETS: Tenet[] = [
 {
  "korean": {
   "uk": "Е Уі",
   "en": "Ye Ui"
  },
  "meaning": {
   "uk": "Ввічливість",
   "en": "Courtesy"
  }
 },
 {
  "korean": {
   "uk": "Йом Чі",
   "en": "Yom Chi"
  },
  "meaning": {
   "uk": "Чесність",
   "en": "Integrity"
  }
 },
 {
  "korean": {
   "uk": "Ін Не",
   "en": "In Nae"
  },
  "meaning": {
   "uk": "Наполегливість",
   "en": "Perseverance"
  }
 },
 {
  "korean": {
   "uk": "Гук Гі",
   "en": "Guk Gi"
  },
  "meaning": {
   "uk": "Самовладання",
   "en": "Self-control"
  }
 },
 {
  "korean": {
   "uk": "Бекджул Бульгул",
   "en": "Baekjul Boolgool"
  },
  "meaning": {
   "uk": "Незламний дух",
   "en": "Indomitable spirit"
  }
 }
];

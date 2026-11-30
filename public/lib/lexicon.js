import { soundKey } from './text.js';

// Every entry: language -> words. Languages also vote on what the passenger is speaking.
const NUMBERS = {
  1: { en: 'one', hi: 'ek', kn: 'ondu obbaru', ta: 'onnu ondru oru', te: 'okati oka okka' },
  2: { en: 'two', hi: 'do', kn: 'eradu ibbaru', ta: 'rendu irandu', te: 'rendu iddaru' },
  3: { en: 'three', hi: 'teen', kn: 'mooru muvaru', ta: 'moonu moondru', te: 'moodu mugguru' },
  4: { en: 'four', hi: 'char chaar', kn: 'nalku naalku', ta: 'naalu naangu', te: 'naalugu' },
  5: { en: 'five', hi: 'paanch panch', kn: 'aidu', ta: 'anju ainthu', te: 'aidu' },
  6: { en: 'six', hi: 'chhe chhah', kn: 'aaru', ta: 'aaru', te: 'aaru' },
  7: { en: 'seven', hi: 'saat', kn: 'elu', ta: 'ezhu', te: 'edu' },
  8: { en: 'eight', hi: 'aath', kn: 'entu', ta: 'ettu', te: 'enimidi' },
  9: { en: 'nine', hi: 'nau', kn: 'ombattu', ta: 'onbathu', te: 'tommidi' },
  10: { en: 'ten', hi: 'das', kn: 'hattu', ta: 'pathu', te: 'padi' },
};

const TYPES = {
  adult: { en: 'adult adults full', hi: 'bada bade vayask', kn: 'dodda doddavaru vayaskaru', ta: 'periyavar periyavanga', te: 'pedda peddavaru' },
  child: { en: 'child children kid kids half', hi: 'bachcha bachche bachchi chota aadha adha', kn: 'magu makkalu makkala chikka ardha', ta: 'kuzhandai kuzhanthai pillai arai', te: 'pilla pillalu chinnari sagam' },
  senior: { en: 'senior seniors elderly', hi: 'buzurg budha varishth', kn: 'hiriya hiriyaru hiriyara', ta: 'mudiyor muthiyor mootha', te: 'vruddhulu vruddha' },
  ladies_free: { en: 'ladies lady women woman', hi: 'mahila aurat', kn: 'mahile mahileyaru mahileyara shakti', ta: 'pengal magalir', te: 'mahilalu' },
};

const CATEGORIES = {
  hospital: 'hospital hospitalu aspatre aspatal asptal aaspatal maruthuvamanai aasupatri',
  temple: 'temple mandir devasthana kovil gudi',
  college: 'college kaleju vidyalaya',
  mall: 'mall',
  station: 'station',
};

const TICKET = 'ticket tickets tikit tikat seat seats';
const CORRECTION = 'no nahi nahin illa alla illai kaadu sorry wait';

// Function words that carry no destination but do tell us the language.
const FILLERS = {
  en: 'to for the a please give me want go going near stop bus and citizen citizens free',
  hi: 'ke ka ki ko se tak jaana jana hai dena dijiye mujhe humko bhaiya aur paas wala wale dedo mein kal tha yaar kya nahi',
  kn: 'ge ige kke hogbeku hogabeku beku kodi kodu nanage naanu mattu hatra hattira anna',
  ta: 'ku venum vendum kudunga kodunga poganum enakku matrum pakkathula',
  te: 'ki kavali kaavali ivvandi vellali naaku mariyu daggara',
};

function index(target, words, value) {
  for (const word of words.split(' ')) {
    const key = soundKey(word);
    if (!target.has(key)) target.set(key, value);
  }
}

const numbers = new Map();
const types = new Map();
const categories = new Map();
const tickets = new Map();
const corrections = new Map();
const languages = new Map(); // sound key -> set of languages using that word

function noteLanguage(words, lang) {
  for (const word of words.split(' ')) {
    const key = soundKey(word);
    if (!languages.has(key)) languages.set(key, new Set());
    languages.get(key).add(lang);
  }
}

for (const [value, byLang] of Object.entries(NUMBERS)) {
  for (const [lang, words] of Object.entries(byLang)) { index(numbers, words, Number(value)); noteLanguage(words, lang); }
}
for (const [type, byLang] of Object.entries(TYPES)) {
  for (const [lang, words] of Object.entries(byLang)) { index(types, words, type); noteLanguage(words, lang); }
}
for (const [category, words] of Object.entries(CATEGORIES)) index(categories, words, category);
for (const [lang, words] of Object.entries(FILLERS)) noteLanguage(words, lang);
index(tickets, TICKET, true);
index(corrections, CORRECTION, true);

const fillers = new Map();
for (const words of Object.values(FILLERS)) index(fillers, words, true);

export function classify(token) {
  if (/^\d{1,2}$/.test(token)) return { kind: 'number', value: Number(token) };
  const key = soundKey(token);
  if (numbers.has(key)) return { kind: 'number', value: numbers.get(key) };
  if (types.has(key)) return { kind: 'type', value: types.get(key) };
  if (tickets.has(key)) return { kind: 'ticket' };
  if (corrections.has(key)) return { kind: 'correction' };
  if (categories.has(key)) return { kind: 'category', value: categories.get(key) };
  if (fillers.has(key)) return { kind: 'filler' };
  return { kind: 'word' };
}

// English ticket words appear in every Indian language, so an Indian-language word outvotes them.
export function wordLanguage(tokens) {
  const votes = {};
  for (const token of tokens) {
    const langs = languages.get(soundKey(token));
    if (!langs) continue;
    for (const lang of langs) votes[lang] = (votes[lang] || 0) + (lang === 'en' ? 0.4 : 1 / langs.size);
  }
  const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

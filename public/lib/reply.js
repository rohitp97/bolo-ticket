// Short spoken answers on the confirm and pay screens: "haan", "houdu", "sari", "UPI aaytu", "cash".
// Each word list is matched by sound, after Indic scripts are turned into Latin letters.
import { tokenize, soundKey } from './text.js';
import { classify } from './lexicon.js';

const WORDS = {
  yes: 'yes yeah yep ok okay okk correct right confirm done print haan haa han haanji ji theek thik thiik sahi bilkul '
    + 'houdu haudu howdu hoodu hu sari seri aaytu aayitu aitu aytu kodi '
    + 'aamaa aama aamam amam chari sari sare saree avunu avnu',
  no: 'no nope wrong nahi nahin nahiin naa galat illa illla alla beda tappu tapu venda vendam illai ledu kaadu kadu vaddu',
  upi: 'upi yupiai yupi gpay googlepay phonepe paytm scan scanned qr online',
  cash: 'cash kyaash kash nagadu nagdu nakad nakd naqad rokda rokka rokkha chillare change',
};

const sets = Object.fromEntries(Object.entries(WORDS).map(([kind, words]) => [kind, new Set(words.split(' ').map(soundKey))]));
// Glue words that carry no answer: "yes ticket", "UPI aaytu ji", "cash kodthini".
const GLUE = new Set(['filler', 'ticket', 'have']);

/**
 * Reads a short answer.
 * kind: 'upi' | 'cash' | 'yes' | 'no' | null. A payment word wins over a plain yes ("haan, UPI").
 * extra: words that are not part of an answer, such as a stop name, so the caller can treat it as a new request.
 */
export function reply(text) {
  const tokens = tokenize(text);
  const found = new Set();
  const extra = [];
  const words = tokens.map((token) => {
    const key = soundKey(token);
    const kind = Object.keys(sets).find((k) => sets[k].has(key));
    if (kind) found.add(kind);
    else if (!GLUE.has(classify(token).kind)) extra.push(token);
    return { token, kind: kind ?? 'other' };
  });
  let kind = null;
  if (found.has('upi') !== found.has('cash')) kind = found.has('upi') ? 'upi' : 'cash';
  else if (!found.has('upi') && found.has('yes') !== found.has('no')) kind = found.has('yes') ? 'yes' : 'no';
  return { kind, extra, words };
}

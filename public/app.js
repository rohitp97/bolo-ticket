import { understand, keytermsAhead } from './lib/understand.js';
import { boardingIndex, fareFor, progressFromGps } from './lib/route.js';
import { label, typeName, say, stopName, readback, LANGUAGE_NAMES } from './lib/i18n.js';
import { recordRequest } from './lib/audio.js';

const TYPES = ['adult', 'child', 'senior', 'ladies_free'];
const CONCESSIONS = new Set(['child', 'senior', 'ladies_free']);
const SILENCE_MS = 6000;
const DICTATION_MS = 20000; // Wispr Flow types only after the speaker finishes
const SETTLE_MS = 1200;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const SAMPLES = [
  'Silk Board ge eradu ticket', 'Electronic City, do adult ek bachcha', 'Madiwala ondu senior citizen, ondu child',
  'ಸಿಲ್ಕ್ ಬೋರ್ಡ್ ಗೆ ಎರಡು ಟಿಕೆಟ್', 'मडिवाला दो टिकट', 'மடிவாளா ஒரு டிக்கெட்', 'సిల్క్ బోర్డ్ కి రెండు టికెట్',
  'hospital ke paas ek ticket', 'Infosys ondu ticket', 'Kudlu Gate ondu ladies ticket',
  'arre phone kaun utha raha tha Silk Board do ticket kal milte office mein',
  'Silk Board two adults, no, one adult one child', 'silk bode eradu', 'Majestic ondu ticket', 'Whitefield ek ticket', 'kal office mein meeting tha yaar',
];

const stored = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };

const state = {
  data: null, sarvam: false, progress: 0, gps: null,
  settings: { screenLang: 'en', listenLang: 'hi-IN', engine: 'auto', mute: false, ...stored('bolo.settings', {}) },
  trip: stored('bolo.trip', []), misheard: stored('bolo.misheard', []),
  order: null, fails: 0, stopListening: null,
};
const screen = document.getElementById('screen');
const panel = document.getElementById('panel');

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else if (key in node && key !== 'list') node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}
function svg(markup) {
  const holder = document.createElement('div');
  holder.innerHTML = markup; // static markup only, never speech
  return holder.firstElementChild;
}
const t = (key) => label(state.settings.screenLang, key);
const button = (text, onclick, kind = '') => h('button', { class: `btn ${kind}`, type: 'button', onclick }, text);
const show = (...children) => { screen.replaceChildren(...children.flat().filter(Boolean)); screen.scrollTop = 0; };
const stopById = (id) => state.data.stops.find((stop) => stop.id === id);
const boarding = () => state.data.stops[Math.min(boardingIndex(state.progress), state.data.stops.length - 1)];
const stopsAhead = () => state.data.stops.slice(boardingIndex(state.progress) + 1);
const nameFor = (stop) => stopName(stop, state.settings.screenLang);

async function api(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'failed');
  return response.json();
}
const post = (path, body) => api(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

/* ---------- speaking back ---------- */

let playing = null;
async function speak(text, lang, english = text) {
  if (state.settings.mute) return;
  playing?.pause();
  window.speechSynthesis?.cancel();
  if (state.sarvam) {
    try {
      const { audio } = await post('/api/tts', { text, language: `${lang}-IN` });
      if (audio) { playing = new Audio(`data:audio/wav;base64,${audio}`); await playing.play(); return; }
    } catch { /* fall through to the browser voice */ }
  }
  if (!window.speechSynthesis) return;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  const utterance = new SpeechSynthesisUtterance(voice || lang === 'en' ? text : english);
  utterance.lang = voice ? voice.lang : 'en-IN';
  if (voice) utterance.voice = voice;
  speechSynthesis.speak(utterance);
}

/* ---------- listening ---------- */

function engine() {
  const wanted = state.settings.engine;
  if (wanted === 'sarvam' || wanted === 'auto') { if (state.sarvam && navigator.mediaDevices) return 'sarvam'; }
  if (wanted === 'flow') return 'flow';
  return Recognition ? 'browser' : 'flow';
}

function listen() {
  state.stopListening?.();
  const mode = engine();
  const abort = new AbortController();
  let settle, silence, finished = false;
  const box = h('textarea', { 'aria-label': t('listening'), placeholder: mode === 'flow' ? 'Dictate with Wispr Flow here' : '', spellcheck: false });
  const fill = h('i');
  const meter = h('div', { class: 'meter', hidden: mode !== 'sarvam' }, fill);
  const note = h('p', { class: 'small center' }, t('hold'));

  const stop = () => { finished = true; clearTimeout(settle); clearTimeout(silence); abort.abort(); state.stopListening = null; };
  const finish = (text, heardLanguage) => { if (finished) return; stop(); text.trim() ? handle(text, heardLanguage) : heardNothing(); };
  state.stopListening = stop;

  // Wispr Flow, or a keyboard, types straight into the box.
  box.addEventListener('input', () => {
    abort.abort();
    clearTimeout(silence); clearTimeout(settle);
    settle = setTimeout(() => finish(box.value), SETTLE_MS);
  });
  box.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); finish(box.value); } });

  show(h('div', { class: 'pulse' }), h('p', { class: 'mid center' }, t('listening')), note, box, meter, h('div', { class: 'grow' }),
    h('div', { class: 'row' }, button(t('cancel'), () => { stop(); home(); }), button(t('submit'), () => finish(box.value), 'go')));
  box.focus();

  const waitInBox = (message) => { if (message) note.textContent = message; clearTimeout(silence); silence = setTimeout(() => finish(box.value), DICTATION_MS); };

  if (mode === 'sarvam') {
    recordRequest({
      silenceMs: SILENCE_MS, signal: abort.signal,
      onLevel: (rms, open) => { fill.style.width = `${Math.min(100, rms * 400)}%`; meter.classList.toggle('open', open); },
    }).then(async (audio) => {
      if (finished || abort.signal.aborted) return;
      if (!audio) return finish('');
      const headers = { 'content-type': 'audio/wav', 'x-keyterms': encodeURIComponent(JSON.stringify(keytermsAhead(state.data, state.progress))) };
      const { transcript, language } = await api('/api/stt', { method: 'POST', headers, body: audio });
      finish(transcript, language);
    }).catch((error) => { if (!finished && !abort.signal.aborted) waitInBox(`Voice unavailable (${error.message}). Type or dictate here.`); });
  } else if (mode === 'browser') {
    const recognition = new Recognition();
    recognition.lang = state.settings.listenLang;
    recognition.interimResults = true;
    let heard = '';
    abort.signal.addEventListener('abort', () => recognition.abort());
    recognition.onresult = (event) => {
      clearTimeout(silence);
      heard = [...event.results].map((result) => result[0].transcript).join(' ');
      box.value = heard;
    };
    recognition.onerror = (event) => { if (!finished && !['aborted', 'no-speech'].includes(event.error)) waitInBox(`Voice unavailable (${event.error}). Type or dictate here.`); };
    recognition.onend = () => { if (heard && !abort.signal.aborted) finish(heard, state.settings.listenLang.slice(0, 2)); };
    silence = setTimeout(() => finish(heard), SILENCE_MS);
    try { recognition.start(); } catch { waitInBox('Voice unavailable. Type or dictate here.'); }
  } else {
    waitInBox();
  }
}

/* ---------- understanding ---------- */

function logMisheard(transcript, status, chosen = null) {
  state.misheard = [...state.misheard, { transcript, status, chosen, at: boarding().id, time: new Date().toISOString() }].slice(-100);
  store('bolo.misheard', state.misheard);
}

async function handle(transcript, heardLanguage) {
  state.stopListening?.();
  const result = understand(transcript, state.data, state.progress, heardLanguage);
  const lang = result.language;

  if (result.status === 'empty') return heardNothing();
  if (result.status === 'ok') { state.fails = 0; return confirm({ ...result, transcript }); }
  if (result.status === 'choose') { state.fails = 0; return choose({ ...result, transcript }); }
  if (result.status === 'passed' || result.status === 'off_route') {
    state.fails = 0;
    logMisheard(transcript, result.status);
    return refuse({ ...result, transcript });
  }

  // The local parser found no place. A model may suggest stops, but the conductor still picks.
  if (state.sarvam && navigator.onLine) {
    try {
      show(h('div', { class: 'grow' }), h('div', { class: 'pulse' }), h('p', { class: 'small center' }, `${t('heard')}: “${transcript}”`), h('div', { class: 'grow' }));
      const marks = (stop) => state.data.landmarks.filter((mark) => Math.hypot(mark.lat - stop.lat, mark.lng - stop.lng) < 0.01).map((mark) => mark.name);
      const stops = stopsAhead().map((stop) => ({ id: stop.id, names: Object.values(stop.name), also: stop.aliases, near: marks(stop) }));
      const { stopIds } = await post('/api/understand', { transcript, stops });
      if (stopIds.length) return choose({ ...result, transcript, options: stopIds.map((stopId) => ({ stopId, distance: 0, via: null })) });
    } catch { /* keep going without it */ }
  }

  logMisheard(transcript, 'no_match');
  state.fails++;
  if (state.fails >= 2) { state.fails = 0; return keypad(result.passengers, lang); }
  speak(say(lang).retry, lang, say('en').retry);
  show(h('div', { class: 'grow' }), h('p', { class: 'small' }, `${t('heard')}: “${transcript}”`), h('p', { class: 'mid' }, say(lang).retry),
    lang !== state.settings.screenLang && h('p', { class: 'small' }, say(state.settings.screenLang).retry), h('div', { class: 'grow' }),
    button(t('speak'), listen, 'go'), h('div', { class: 'row' }, button(t('keypad'), () => keypad(result.passengers, lang)), button(t('cancel'), home)));
}

/* ---------- screens ---------- */

function home() {
  state.stopListening?.();
  state.order = null;
  const ahead = stopsAhead();
  const online = navigator.onLine;
  show(
    h('div', { class: 'row' },
      h('div', { class: 'card' }, h('div', { class: 'small' }, t('from')), h('div', { class: 'mid' }, nameFor(boarding()))),
      h('div', { class: 'card' }, h('div', { class: 'small' }, t('next')), h('div', { class: 'mid' }, ahead[0] ? nameFor(ahead[0]) : '—'))),
    h('div', { class: 'grow' }),
    !ahead.length ? h('p', { class: 'note center' }, t('lastStop'))
      : online ? h('button', { class: 'speak', type: 'button', onclick: () => { state.fails = 0; listen(); } },
        svg('<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'), t('speak'))
        : h('p', { class: 'note center' }, t('offline')),
    h('div', { class: 'grow' }),
    h('p', { class: 'small center' }, 'Speech is used only to read this request. Bolo Ticket stores no audio.'),
    h('div', { class: 'row' }, ahead.length ? button(t('keypad'), () => keypad()) : null, button(`${t('log')} (${state.trip.length})`, tripLog)),
  );
}

function heardNothing() {
  const lang = state.settings.screenLang;
  show(h('div', { class: 'grow' }), h('p', { class: 'big center' }, say(lang).silence), h('div', { class: 'grow' }),
    button(t('retry'), listen, 'go'), h('div', { class: 'row' }, button(t('keypad'), () => keypad()), button(t('cancel'), home)));
}

function fareLines(fare) {
  return h('div', { class: 'card' }, fare.lines.map((line) => h('div', { class: 'line' },
    h('span', {}, `${line.count} × ${typeName(state.settings.screenLang, line.type)} `, CONCESSIONS.has(line.type) && h('span', { class: 'tag' }, t('check'))),
    h('strong', {}, `₹${line.amount}`))));
}

function confirm(order, { silent = false } = {}) {
  state.order = order;
  const stop = stopById(order.stopId);
  const fare = fareFor(state.data, boarding(), stop, order.passengers);
  const lang = order.language || state.settings.screenLang;
  if (!silent) speak(readback(lang, stop, order.passengers, fare.total), lang, readback('en', stop, order.passengers, fare.total));
  show(
    order.transcript && h('p', { class: 'small' }, `${t('heard')} (${LANGUAGE_NAMES[lang]}): “${order.transcript}”`),
    h('div', { class: 'big', id: 'stop-name' }, nameFor(stop)),
    h('div', { class: 'small' }, [lang !== state.settings.screenLang && stopName(stop, lang), order.via && `${t('near')}: ${order.via}`].filter(Boolean).join(' · ')),
    order.corrected && h('p', { class: 'note' }, t('changed')),
    fareLines(fare),
    h('div', { class: 'line' }, h('span', { class: 'mid' }, t('total')), h('span', { class: 'total' }, `₹${fare.total}`)),
    h('div', { class: 'grow' }),
    h('div', { class: 'row' }, button(t('change'), () => edit(order)), button(t('correct'), () => (fare.total ? pay(order, fare) : issue(order, fare, 'free')), 'go')),
  );
}

function choose(order) {
  const lang = order.language;
  show(
    h('p', { class: 'small' }, `${t('heard')} (${LANGUAGE_NAMES[lang]}): “${order.transcript}”`),
    h('div', { class: 'big' }, t('choose')),
    order.options.map((option) => {
      const stop = stopById(option.stopId);
      const detail = [lang !== state.settings.screenLang && stopName(stop, lang), option.via && `${option.via}, ${option.distance} ${t('away')}`].filter(Boolean).join(' · ');
      return h('button', { class: 'btn left', type: 'button', onclick: () => { logMisheard(order.transcript, 'choose', stop.id); confirm({ ...order, stopId: stop.id, via: option.via }); } },
        nameFor(stop), detail && h('span', { class: 'small' }, detail));
    }),
    h('div', { class: 'grow' }),
    h('div', { class: 'row' }, button(t('retry'), listen), button(t('keypad'), () => keypad(order.passengers, lang))),
  );
}

function refuse(order) {
  const lang = order.language;
  const message = say(lang)[order.status](order.place);
  const suggestion = order.suggestion && stopById(order.suggestion);
  speak(message, lang, say('en')[order.status](order.place));
  show(
    h('p', { class: 'small' }, `${t('heard')} (${LANGUAGE_NAMES[lang]}): “${order.transcript}”`),
    h('div', { class: 'note bad mid' }, message),
    lang !== state.settings.screenLang && h('p', { class: 'small' }, say(state.settings.screenLang)[order.status](order.place)),
    h('div', { class: 'grow' }),
    suggestion && h('button', { class: 'btn left', type: 'button', onclick: () => confirm({ ...order, stopId: suggestion.id, via: null }) }, nameFor(suggestion), h('span', { class: 'small' }, t('suggest'))),
    h('div', { class: 'row' }, button(t('retry'), listen, 'go'), button(t('cancel'), home)),
  );
}

function keypad(passengers = [{ type: 'adult', count: 1 }], language = state.settings.screenLang) {
  state.stopListening?.();
  show(h('div', { class: 'mid' }, t('pick')),
    stopsAhead().map((stop) => h('button', { class: 'btn left', type: 'button', onclick: () => edit({ stopId: stop.id, passengers, language }) }, nameFor(stop))),
    button(t('cancel'), home));
}

function edit(order) {
  const counts = Object.fromEntries(TYPES.map((type) => [type, order.passengers.find((p) => p.type === type)?.count || 0]));
  const select = h('select', { class: 'btn', 'aria-label': t('pick') }, stopsAhead().map((stop) => h('option', { value: stop.id, selected: stop.id === order.stopId }, nameFor(stop))));
  const rows = TYPES.map((type) => {
    const output = h('output', {}, String(counts[type]));
    const step = (by) => () => { counts[type] = Math.min(20, Math.max(0, counts[type] + by)); output.textContent = counts[type]; };
    const name = typeName(state.settings.screenLang, type);
    return h('div', { class: 'line' }, h('span', { class: 'mid' }, name), h('div', { class: 'step' },
      h('button', { type: 'button', 'aria-label': `${name} −`, onclick: step(-1) }, '−'), output, h('button', { type: 'button', 'aria-label': `${name} +`, onclick: step(1) }, '+')));
  });
  show(select, h('div', { class: 'card' }, rows), h('div', { class: 'grow' }),
    h('div', { class: 'row' }, button(t('cancel'), home), button(t('done'), () => {
      const passengers = TYPES.filter((type) => counts[type]).map((type) => ({ type, count: counts[type] }));
      if (passengers.length) confirm({ ...order, stopId: select.value, via: select.value === order.stopId ? order.via : null, passengers, corrected: false }, { silent: true });
    }, 'go')));
}

function pay(order, fare) {
  show(
    h('p', { class: 'mid center' }, t('pay')),
    svg('<svg class="qr" viewBox="0 0 21 21" aria-hidden="true"><path fill="#10201a" fill-rule="evenodd" d="M0 0h7v7H0zm1 1v5h5V1zm1 1h3v3H2zM14 0h7v7h-7zm1 1v5h5V1zm1 1h3v3h-3zM0 14h7v7H0zm1 1v5h5v-5zm1 1h3v3H2zM9 1h2v3H9zm1 5h3v2h-3zM1 9h3v2H1zm5 0h2v3H6zm4 1h2v2h-2zm4-1h3v1h-3zm5 1h2v3h-2zM9 14h2v2H9zm4-1h2v3h-2zm3 3h3v2h-3zm-6 2h3v3h-3zm9 1h2v2h-2z"/></svg>'),
    h('div', { class: 'total center' }, `₹${fare.total}`),
    h('p', { class: 'note' }, t('notVerified')),
    h('div', { class: 'grow' }),
    button(t('upi'), () => issue(order, fare, 'UPI'), 'go'),
    h('div', { class: 'row' }, button(t('cash'), () => issue(order, fare, 'cash')), button(t('cancel'), home)),
  );
}

function issue(order, fare, paidBy) {
  const number = `${state.data.route.id}-${String(state.trip.length + 1).padStart(4, '0')}`;
  const ticket = { number, from: boarding().id, to: order.stopId, lines: fare.lines, total: fare.total, paidBy, byVoice: Boolean(order.transcript), time: new Date().toISOString() };
  state.trip = [...state.trip, ticket];
  store('bolo.trip', state.trip);
  show(
    h('p', { class: 'mid center' }, `✓ ${t('printed')}`),
    h('div', { class: 'ticket' },
      h('strong', {}, `${state.data.route.id} · ${number.slice(-4)}`), h('br'),
      `${nameFor(stopById(ticket.from))} → ${nameFor(stopById(ticket.to))}`, h('br'),
      ticket.lines.map((line) => [`${line.count} ${typeName(state.settings.screenLang, line.type)}  ₹${line.amount}`, h('br')]),
      h('strong', {}, `${t('total')} ₹${ticket.total} (${paidBy})`), h('br'), new Date(ticket.time).toLocaleString('en-IN')),
    h('p', { class: 'small center' }, 'Demo ticket. No real fare was charged.'),
    h('div', { class: 'grow' }), button(t('done'), home, 'go'));
  const shown = screen.firstElementChild;
  setTimeout(() => { if (screen.firstElementChild === shown) home(); }, 3000);
}

function tripLog() {
  const sums = {};
  for (const ticket of state.trip) sums[ticket.paidBy] = (sums[ticket.paidBy] || 0) + ticket.total;
  const voice = state.trip.filter((ticket) => ticket.byVoice).length;
  show(
    h('div', { class: 'mid' }, t('log')),
    h('div', { class: 'card' },
      Object.entries(sums).map(([paidBy, total]) => h('div', { class: 'line' }, paidBy, h('strong', {}, `₹${total}`))),
      h('div', { class: 'line' }, 'By voice', h('strong', {}, `${voice} / ${state.trip.length}`)),
      h('div', { class: 'line' }, 'Unclear requests logged', h('strong', {}, String(state.misheard.length)))),
    [...state.trip].reverse().map((ticket) => h('div', { class: 'card small' }, `${ticket.number.slice(-4)} · ${nameFor(stopById(ticket.from))} → ${nameFor(stopById(ticket.to))} · ₹${ticket.total} ${ticket.paidBy}`)),
    h('div', { class: 'grow' }),
    h('div', { class: 'row' }, button('New trip', () => { state.trip = []; state.misheard = []; store('bolo.trip', []); store('bolo.misheard', []); tripLog(); }), button(t('done'), home, 'go')),
  );
}

/* ---------- demo controls ---------- */

function setting(text, key, options) {
  return h('label', {}, text, h('select', { onchange: (event) => { state.settings[key] = event.target.value; store('bolo.settings', state.settings); drawPanel(); home(); } },
    Object.entries(options).map(([value, name]) => h('option', { value, selected: state.settings[key] === value }, name))));
}

function drawPanel() {
  const where = h('p', { class: 'small' });
  const describe = () => { where.textContent = `At or after ${boarding().name.en}. ${stopsAhead().length} stops ahead.`; };
  const slider = h('input', { type: 'range', min: 0, max: state.data.stops.length - 1, step: 0.1, value: state.progress, 'aria-label': 'Bus position',
    oninput: (event) => { stopGps(); state.progress = Number(event.target.value); describe(); home(); } });
  describe();
  const using = { sarvam: 'Sarvam speech with near-field gate', browser: 'browser speech recognition', flow: 'text box (Wispr Flow dictation or typing)' }[engine()];
  panel.replaceChildren(
    h('section', {}, h('h2', {}, 'Move the bus (GPS simulator)'), slider, where,
      h('button', { class: 'chip', type: 'button', onclick: toggleGps }, state.gps === null ? 'Use this device’s GPS' : 'Stop using device GPS')),
    h('section', {}, h('h2', {}, 'No microphone? Tap what a passenger might say'),
      h('div', { class: 'chips' }, SAMPLES.map((text) => h('button', { class: 'chip', type: 'button', onclick: () => handle(text) }, text)))),
    h('section', {}, h('h2', {}, t('settings')),
      h('p', { class: 'small' }, `Listening with: ${using}.`),
      !state.sarvam && h('p', { class: 'note' }, 'Sarvam key not set. Browser speech and the text box still work.'),
      setting('Conductor’s screen language', 'screenLang', { en: 'English', hi: 'हिन्दी', kn: 'ಕನ್ನಡ' }),
      setting('Voice input', 'engine', { auto: 'Automatic', browser: 'Browser speech', flow: 'Wispr Flow dictation', ...(state.sarvam && { sarvam: 'Sarvam' }) }),
      engine() === 'browser' && setting('Browser speech listens in', 'listenLang', { 'hi-IN': 'Hindi', 'kn-IN': 'Kannada', 'en-IN': 'English', 'ta-IN': 'Tamil', 'te-IN': 'Telugu' }),
      h('label', {}, h('input', { type: 'checkbox', checked: state.settings.mute, onchange: (event) => { state.settings.mute = event.target.checked; store('bolo.settings', state.settings); } }), ' Mute readback')),
    h('section', {}, h('p', { class: 'small' }, state.data.note)),
  );
}

function stopGps() {
  if (state.gps !== null) navigator.geolocation.clearWatch(state.gps);
  state.gps = null;
}

function toggleGps() {
  if (state.gps !== null || !navigator.geolocation) { stopGps(); return drawPanel(); }
  state.gps = navigator.geolocation.watchPosition(({ coords }) => {
    const { progress, distance } = progressFromGps(state.data.stops, { lat: coords.latitude, lng: coords.longitude });
    if (distance > 2000) { stopGps(); drawPanel(); panel.firstElementChild.append(h('p', { class: 'note' }, 'This device is not near the demo route. Keeping the last known stop.')); return; }
    state.progress = progress;
    drawPanel();
    if (!state.order && !state.stopListening) home();
  }, () => { stopGps(); drawPanel(); panel.firstElementChild.append(h('p', { class: 'note' }, 'No GPS. Keeping the last known stop; move the slider to set it.')); });
  drawPanel();
}

async function start() {
  state.data = await api('/data/route.json');
  state.sarvam = (await api('/api/config').catch(() => ({}))).sarvam === true;
  document.getElementById('route').textContent = state.data.route.id;
  addEventListener('online', () => { if (!state.order) home(); });
  addEventListener('offline', () => { if (!state.order) home(); });
  drawPanel();
  home();
}

start().catch(() => { screen.textContent = 'Could not load the route. Reload the page.'; });

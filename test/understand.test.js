import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { understand, keytermsAhead } from '../public/lib/understand.js';
import { fareFor, progressFromGps, boardingIndex, pointAt } from '../public/lib/route.js';
import { toLatin, similarity } from '../public/lib/text.js';
import { gateFrames } from '../public/lib/audio.js';
import { say } from '../public/lib/i18n.js';

const data = JSON.parse(readFileSync(new URL('../public/data/route.json', import.meta.url)));
const people = (result) => Object.fromEntries(result.passengers.map((p) => [p.type, p.count]));
const START = 0;

const understood = [
  ['Silk Board ge eradu ticket', START, 'silk_board', { adult: 2 }, 'kn'],
  ['Silk Board, do adult ek bachcha', START, 'silk_board', { adult: 2, child: 1 }, 'hi'],
  ['Madiwala ondu senior citizen, ondu child', START, 'madiwala', { senior: 1, child: 1 }, 'kn'],
  ['Electronic City ticket do', START, 'electronic_city', { adult: 1 }, 'hi'],
  ['Electronic City do ticket', START, 'electronic_city', { adult: 2 }, 'hi'],
  ['Madiwalakke ondu ladies ticket', START, 'madiwala', { ladies_free: 1 }, 'kn'],
  ['one ticket to Kudlu Gate please', START, 'kudlu_gate', { adult: 1 }, 'en'],
  ['Bommanahalli ku rendu ticket venum', START, 'bommanahalli', { adult: 2 }, 'ta'],
  ['Christ College ki moodu ticket kavali', START, 'christ', { adult: 3 }, 'te'],
  ['ಸಿಲ್ಕ್ ಬೋರ್ಡ್ ಗೆ ಎರಡು ಟಿಕೆಟ್', START, 'silk_board', { adult: 2 }, 'kn'],
  ['मडिवाला दो टिकट', START, 'madiwala', { adult: 2 }, 'hi'],
  ['Infosys ek ticket', START, 'electronic_city', { adult: 1 }, 'hi'],
  ['Kidwai hospital ke paas do ticket', START, 'dairy_circle', { adult: 2 }, 'hi'],
  ['shanti nagar 2 tickets', START, 'shanthinagar', { adult: 2 }, 'en'],
  ['sil bord eradu', START, 'silk_board', { adult: 2 }, 'kn'],
  ['cancer aspatre hatra ondu', START, 'dairy_circle', { adult: 1 }, 'kn'],
  ['aa reshme mandali bus stop ge ondu', START, 'silk_board', { adult: 1 }, 'kn'],
  ['woh mental hospital ke paas ek ticket', START, 'dairy_circle', { adult: 1 }, 'hi'],
];

for (const [spoken, progress, stopId, counts, language] of understood) {
  test(`understands "${spoken}"`, () => {
    const result = understand(spoken, data, progress);
    assert.equal(result.status, 'ok', JSON.stringify(result));
    assert.equal(result.stopId, stopId);
    assert.deepEqual(people(result), counts);
    assert.equal(result.language, language);
  });
}

test('ignores nearby chatter around the request', () => {
  const result = understand('arre phone kaun utha raha tha Silk Board do ticket kal milte office mein', data, START);
  assert.equal(result.stopId, 'silk_board');
  assert.deepEqual(people(result), { adult: 2 });
});

test('chatter alone is never turned into a ticket', () => {
  assert.equal(understand('kal office mein meeting tha yaar', data, START).status, 'no_match');
});

test('last stated count wins after a correction', () => {
  const result = understand('Silk Board two adults, no, one adult one child', data, START);
  assert.equal(result.stopId, 'silk_board');
  assert.deepEqual(people(result), { adult: 1, child: 1 });
  assert.equal(result.corrected, true);
});

test('last stated place wins after a correction', () => {
  const result = understand('Madiwala nahi Silk Board do ticket', data, START);
  assert.equal(result.stopId, 'silk_board');
  assert.equal(result.corrected, true);
});

test('a bare "hospital" asks the conductor to choose', () => {
  const result = understand('hospital ke paas ek ticket', data, START);
  assert.equal(result.status, 'choose');
  assert.deepEqual(result.options.map((o) => o.stopId).sort(), ['dairy_circle', 'madiwala']);
});

test('a bare "college" also counts stops named after one', () => {
  const result = understand('college ek ticket', data, START);
  assert.equal(result.status, 'choose');
  assert.deepEqual(result.options.map((o) => o.stopId).sort(), ['bommanahalli', 'christ']);
});

test('GPS settles the same "hospital" once one is behind the bus', () => {
  const result = understand('hospital ke paas ek ticket', data, 4);
  assert.equal(result.status, 'ok');
  assert.equal(result.stopId, 'madiwala');
});

test('a passed stop is refused with the next stop suggested', () => {
  const result = understand('Majestic ondu ticket', data, 5);
  assert.equal(result.status, 'passed');
  assert.equal(result.placeStopId, 'majestic');
  assert.equal(result.suggestion, 'silk_board');
});

test('the passed-stop message tells the passenger where to get down, in their language', () => {
  assert.equal(say('en').passed('Majestic', 'Silk Board'), 'This bus has already passed Majestic. Please get down at the next stop, Silk Board.');
  assert.match(say('kn').passed('ಮೆಜೆಸ್ಟಿಕ್', 'ಸಿಲ್ಕ್ ಬೋರ್ಡ್'), /ಮುಂದಿನ ನಿಲ್ದಾಣ, ಸಿಲ್ಕ್ ಬೋರ್ಡ್/);
  assert.equal(say('en').passed('Majestic', null), 'This bus has already passed Majestic.');
});

test('"half ticket" is a child ticket in any language', () => {
  for (const spoken of ['Silk Board ondu half ticket', 'Silk Board ek aadha ticket', 'Silk Board ondu ardha ticket']) {
    assert.deepEqual(people(understand(spoken, data, START)), { child: 1 }, spoken);
  }
});

test('a place off the route is refused', () => {
  const result = understand('Whitefield ek ticket', data, START);
  assert.equal(result.status, 'off_route');
  assert.equal(result.place, 'Whitefield');
  assert.equal(result.suggestion, undefined);
});

test('an off-route place close to the route gets a nearby stop', () => {
  assert.equal(understand('Koramangala ondu ticket', data, START).suggestion, 'madiwala');
});

test('empty speech is reported as empty', () => {
  assert.equal(understand('  ', data, START).status, 'empty');
});

test('no count means one adult', () => {
  assert.deepEqual(people(understand('Kudlu Gate', data, START)), { adult: 1 });
});

test('fares apply minimum and concessions', () => {
  const [from, to] = [data.stops[0], data.stops[5]];
  const fare = fareFor(data, from, to, [{ type: 'adult', count: 1 }, { type: 'child', count: 1 }, { type: 'senior', count: 1 }, { type: 'ladies_free', count: 1 }]);
  assert.deepEqual(fare.lines.map((l) => l.amount), [25, 13, 19, 0]);
  assert.equal(fare.total, 57);
  assert.equal(fareFor(data, data.stops[0], data.stops[1], [{ type: 'adult', count: 1 }]).total, 10);
});

test('GPS snaps back to the same place on the route', () => {
  const { progress, distance } = progressFromGps(data.stops, pointAt(data.stops, 3.4));
  assert.ok(Math.abs(progress - 3.4) < 0.02 && distance < 5);
  assert.equal(boardingIndex(3.95), 4);
});

test('keyterms only name places still ahead', () => {
  const terms = keytermsAhead(data, 6);
  assert.ok(terms.includes('Electronic City') && !terms.includes('Madiwala'));
  assert.ok(terms.length <= 50);
});

test('scripts and spellings meet in the middle', () => {
  assert.equal(toLatin('मडिवाला'), 'madivaalaa');
  assert.equal(similarity('madivaalaa', 'madiwala'), 1);
  assert.ok(similarity('majestic', 'madiwala') < 0.6);
});

test('near-field gate keeps the loud speaker and mutes the quiet one', () => {
  const tone = (amp) => Float32Array.from({ length: 320 }, (_, i) => amp * Math.sin(i / 3));
  const kept = gateFrames([...Array(10).fill(tone(0.01)), ...Array(10).fill(tone(0.04)), ...Array(10).fill(tone(0.4))]).map((f) => f.open);
  assert.equal(kept.slice(0, 20).some(Boolean), false);
  assert.ok(kept.slice(21).every(Boolean));
});

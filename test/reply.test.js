// Spoken answers on the confirm and pay screens, in the languages a Bengaluru bus hears.
import test from 'node:test';
import assert from 'node:assert/strict';
import { reply } from '../public/lib/reply.js';

const cases = {
  yes: ['haan', 'haan ji theek hai', 'yes correct', 'okay', 'ಹೌದು', 'ಸರಿ', 'ಆಯ್ತು', 'houdu', 'sari', 'சரி', 'ஆமா', 'అవును', 'సరే', 'हाँ', 'ok ticket'],
  no: ['no', 'nahi galat', 'ಇಲ್ಲ', 'illa', 'beda', 'नहीं', 'venda', 'ledu'],
  upi: ['UPI', 'UPI aaytu', 'GPay done', 'PhonePe', 'scan aaytu', 'ಯುಪಿಐ', 'haan UPI'],
  cash: ['cash', 'ಕ್ಯಾಶ್', 'nagadu', 'नकद दिया', 'cash kodthini', 'haan cash'],
};

for (const [kind, phrases] of Object.entries(cases)) {
  for (const phrase of phrases) {
    test(`“${phrase}” is ${kind}`, () => assert.equal(reply(phrase).kind, kind));
  }
}

test('mixed or empty answers are not guessed', () => {
  for (const phrase of ['yes no', 'UPI cash', '', 'kal office', 'ondu', 'do']) assert.equal(reply(phrase).kind, null, phrase);
});

test('a stop name is left over, so the screen can read it as a new request', () => {
  assert.deepEqual(reply('no, Madiwala').extra, ['madiwala']);
  assert.deepEqual(reply('haan Silk Board').extra, ['silk', 'board']);
  assert.deepEqual(reply('haan ji').extra, []);
});

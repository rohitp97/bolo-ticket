// Conductor screen labels (en, hi, kn) and passenger readbacks (en, hi, kn, ta, te).

export const LANGUAGE_NAMES = { en: 'English', hi: 'हिन्दी', kn: 'ಕನ್ನಡ', ta: 'தமிழ்', te: 'తెలుగు' };

const UI = {
  en: { speak: 'Speak', next: 'Next stop', from: 'Boarding at', keypad: 'Keypad', log: 'Trip log', listening: 'Listening…', hold: 'Hold the machine towards the passenger', heard: 'Heard', correct: 'Correct', change: 'Change', total: 'Total', check: 'Check eligibility', choose: 'Which stop?', pay: 'Ask passenger to scan the bus QR code', upi: 'Paid by UPI', cash: 'Paid by cash', notVerified: 'Payment not auto-verified. Check the passenger’s screen.', retry: 'Try again', cancel: 'Cancel', done: 'Done', offline: 'Voice offline, use keypad', near: 'near', changed: 'Passenger corrected themselves', issue: 'Print ticket', pick: 'Pick the stop', lastStop: 'Last stop reached', ticket: 'Ticket', settings: 'Settings', suggest: 'Nearest stop ahead', away: 'm away', printed: 'Ticket printed', submit: 'Read this', man: 'Man', adult: 'Adult', woman: 'Woman · free', half: 'Half (child)', senior: 'Senior', tapWoman: 'Tap to confirm', confirmWomen: 'Look, then tap ✓ to confirm each free ticket for women.', changeStop: 'Change stop' },
  hi: { speak: 'बोलिए', next: 'अगला स्टॉप', from: 'चढ़ने का स्टॉप', keypad: 'कीपैड', log: 'ट्रिप लॉग', listening: 'सुन रहा है…', hold: 'मशीन यात्री की ओर रखें', heard: 'सुना', correct: 'सही है', change: 'बदलें', total: 'कुल', check: 'पात्रता जाँचें', choose: 'कौन सा स्टॉप?', pay: 'यात्री से बस का QR कोड स्कैन करवाएँ', upi: 'UPI से मिला', cash: 'नकद मिला', notVerified: 'भुगतान अपने-आप जाँचा नहीं गया। यात्री की स्क्रीन देखें।', retry: 'फिर से', cancel: 'रद्द करें', done: 'हो गया', offline: 'आवाज़ बंद है, कीपैड इस्तेमाल करें', near: 'के पास', changed: 'यात्री ने अपनी बात सुधारी', issue: 'टिकट छापें', pick: 'स्टॉप चुनें', lastStop: 'आख़िरी स्टॉप आ गया', ticket: 'टिकट', settings: 'सेटिंग', suggest: 'आगे का सबसे पास स्टॉप', away: 'मी दूर', printed: 'टिकट छप गया', submit: 'यह पढ़ें', man: 'पुरुष', adult: 'वयस्क', woman: 'महिला · मुफ़्त', half: 'आधा (बच्चा)', senior: 'वरिष्ठ', tapWoman: 'पुष्टि करें', confirmWomen: 'देखकर ✓ दबाएँ, फिर महिला का मुफ़्त टिकट बनेगा।', changeStop: 'स्टॉप बदलें' },
  kn: { speak: 'ಮಾತನಾಡಿ', next: 'ಮುಂದಿನ ನಿಲ್ದಾಣ', from: 'ಹತ್ತಿದ ನಿಲ್ದಾಣ', keypad: 'ಕೀಪ್ಯಾಡ್', log: 'ಟ್ರಿಪ್ ಲಾಗ್', listening: 'ಕೇಳುತ್ತಿದೆ…', hold: 'ಯಂತ್ರವನ್ನು ಪ್ರಯಾಣಿಕರ ಕಡೆ ಹಿಡಿಯಿರಿ', heard: 'ಕೇಳಿದ್ದು', correct: 'ಸರಿ', change: 'ಬದಲಿಸಿ', total: 'ಒಟ್ಟು', check: 'ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ', choose: 'ಯಾವ ನಿಲ್ದಾಣ?', pay: 'ಬಸ್‌ನ QR ಕೋಡ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಲು ಹೇಳಿ', upi: 'UPI ಪಾವತಿ', cash: 'ನಗದು ಪಾವತಿ', notVerified: 'ಪಾವತಿ ತಾನಾಗಿ ಪರಿಶೀಲನೆಯಾಗಿಲ್ಲ. ಪ್ರಯಾಣಿಕರ ಸ್ಕ್ರೀನ್ ನೋಡಿ.', retry: 'ಮತ್ತೆ', cancel: 'ರದ್ದು', done: 'ಆಯಿತು', offline: 'ಧ್ವನಿ ಇಲ್ಲ, ಕೀಪ್ಯಾಡ್ ಬಳಸಿ', near: 'ಹತ್ತಿರ', changed: 'ಪ್ರಯಾಣಿಕರು ತಿದ್ದಿಕೊಂಡರು', issue: 'ಟಿಕೆಟ್ ಮುದ್ರಿಸಿ', pick: 'ನಿಲ್ದಾಣ ಆರಿಸಿ', lastStop: 'ಕೊನೆಯ ನಿಲ್ದಾಣ ಬಂದಿದೆ', ticket: 'ಟಿಕೆಟ್', settings: 'ಸೆಟ್ಟಿಂಗ್ಸ್', suggest: 'ಮುಂದಿನ ಹತ್ತಿರದ ನಿಲ್ದಾಣ', away: 'ಮೀ ದೂರ', printed: 'ಟಿಕೆಟ್ ಮುದ್ರಣವಾಯಿತು', submit: 'ಇದನ್ನು ಓದಿ', man: 'ಪುರುಷ', adult: 'ವಯಸ್ಕರು', woman: 'ಮಹಿಳೆ · ಉಚಿತ', half: 'ಅರ್ಧ (ಮಗು)', senior: 'ಹಿರಿಯರು', tapWoman: 'ದೃಢೀಕರಿಸಿ', confirmWomen: 'ನೋಡಿ, ನಂತರ ✓ ಒತ್ತಿ ಮಹಿಳೆಯ ಉಚಿತ ಟಿಕೆಟ್ ದೃಢೀಕರಿಸಿ.', changeStop: 'ನಿಲ್ದಾಣ ಬದಲಿಸಿ' },
};

const TYPES = {
  en: { adult: 'adult', child: 'child', senior: 'senior', ladies_free: 'ladies free' },
  hi: { adult: 'वयस्क', child: 'बच्चा', senior: 'वरिष्ठ', ladies_free: 'महिला मुफ़्त' },
  kn: { adult: 'ವಯಸ್ಕರು', child: 'ಮಗು', senior: 'ಹಿರಿಯರು', ladies_free: 'ಮಹಿಳೆ ಉಚಿತ' },
  ta: { adult: 'பெரியவர்', child: 'குழந்தை', senior: 'மூத்தவர்', ladies_free: 'பெண் இலவசம்' },
  te: { adult: 'పెద్దవారు', child: 'చిన్నారి', senior: 'వృద్ధులు', ladies_free: 'మహిళ ఉచితం' },
};

const SAY = {
  en: { rupees: 'rupees', free: 'free', retry: 'Couldn’t catch the stop, please say it again.', silence: 'Didn’t hear anything.', passed: (p, n) => `This bus has already passed ${p}.${n ? ` Please get down at the next stop, ${n}.` : ''}`, off_route: (p) => `This bus does not go to ${p}.` },
  hi: { rupees: 'रुपये', free: 'मुफ़्त', retry: 'स्टॉप समझ नहीं आया, कृपया फिर से बोलिए।', silence: 'कुछ सुनाई नहीं दिया।', passed: (p, n) => `यह बस ${p} से आगे निकल चुकी है।${n ? ` कृपया अगले स्टॉप, ${n}, पर उतर जाइए।` : ''}`, off_route: (p) => `यह बस ${p} नहीं जाती।` },
  kn: { rupees: 'ರೂಪಾಯಿ', free: 'ಉಚಿತ', retry: 'ನಿಲ್ದಾಣ ಅರ್ಥವಾಗಲಿಲ್ಲ, ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.', silence: 'ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ.', passed: (p, n) => `ಈ ಬಸ್ ${p} ದಾಟಿ ಬಂದಿದೆ.${n ? ` ದಯವಿಟ್ಟು ಮುಂದಿನ ನಿಲ್ದಾಣ, ${n}, ನಲ್ಲಿ ಇಳಿಯಿರಿ.` : ''}`, off_route: (p) => `ಈ ಬಸ್ ${p} ಕಡೆ ಹೋಗುವುದಿಲ್ಲ.` },
  ta: { rupees: 'ரூபாய்', free: 'இலவசம்', retry: 'நிறுத்தம் புரியவில்லை, மீண்டும் சொல்லுங்கள்.', silence: 'எதுவும் கேட்கவில்லை.', passed: (p, n) => `இந்த பேருந்து ${p} தாண்டிவிட்டது.${n ? ` தயவுசெய்து அடுத்த நிறுத்தம், ${n}, இல் இறங்குங்கள்.` : ''}`, off_route: (p) => `இந்த பேருந்து ${p} செல்லாது.` },
  te: { rupees: 'రూపాయలు', free: 'ఉచితం', retry: 'స్టాప్ అర్థం కాలేదు, దయచేసి మళ్ళీ చెప్పండి.', silence: 'ఏమీ వినిపించలేదు.', passed: (p, n) => `ఈ బస్సు ${p} దాటిపోయింది.${n ? ` దయచేసి తర్వాతి స్టాప్, ${n}, వద్ద దిగండి.` : ''}`, off_route: (p) => `ఈ బస్సు ${p} వెళ్ళదు.` },
};

export const label = (lang, key) => UI[lang]?.[key] ?? UI.en[key];
export const typeName = (lang, type) => (TYPES[lang] || TYPES.en)[type];
export const say = (lang) => SAY[lang] || SAY.en;
export const stopName = (stop, lang) => stop.name[lang] || stop.name.en;

export function readback(lang, stop, passengers, total) {
  const people = passengers.map((p) => `${p.count} ${typeName(lang, p.type)}`).join(', ');
  return `${stopName(stop, lang)}, ${people}, ${total ? `${total} ${say(lang).rupees}` : say(lang).free}.`;
}

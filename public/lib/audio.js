// Near-field gate: the person speaking into the machine is far louder than the next seat.
// It is a loudness gate, not voice identification, so a shout close by can still get through.

const RATE = 16000;
const FRAME = 320; // 20 ms
const OPEN_RATIO = 6; // how far above the bus noise floor a voice must be
const MIN_LEVEL = 0.03;
const PEAK_SHARE = 0.25; // and at least a quarter of the loudest voice heard so far
const HANG_FRAMES = 12; // keep 240 ms after speech so word endings survive

export function level(frame) {
  let sum = 0;
  for (const sample of frame) sum += sample * sample;
  return Math.sqrt(sum / frame.length);
}

export function createGate() {
  let floor = null;
  let peak = 0;
  let hang = 0;
  return (frame) => {
    const rms = level(frame);
    if (floor === null) floor = rms;
    const open = rms > Math.max(MIN_LEVEL, floor * OPEN_RATIO, peak * PEAK_SHARE);
    if (open) {
      peak = Math.max(peak, rms);
      hang = HANG_FRAMES;
    } else {
      floor = rms < floor ? rms : floor * 0.95 + rms * 0.05;
      if (hang > 0) hang--;
    }
    return { rms, voiced: open, open: open || hang > 0 };
  };
}

export function gateFrames(frames) {
  const gate = createGate();
  return frames.map(gate);
}

function toWav(chunks) {
  const length = chunks.reduce((n, c) => n + c.length, 0);
  const view = new DataView(new ArrayBuffer(44 + length * 2));
  const text = (at, s) => [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + length * 2, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, length * 2, true);
  let at = 44;
  for (const chunk of chunks) for (const s of chunk) { view.setInt16(at, Math.max(-1, Math.min(1, s)) * 0x7fff, true); at += 2; }
  return new Blob([view], { type: 'audio/wav' });
}

/** Records one gated request. Resolves to a WAV blob, or null if nobody spoke into the machine. */
export async function recordRequest({ silenceMs = 6000, endMs = 900, maxMs = 12000, onLevel, signal }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, channelCount: 1 } });
  const context = new AudioContext({ sampleRate: RATE });
  const source = context.createMediaStreamSource(stream);
  const node = context.createScriptProcessor(1024, 1, 1);
  const gate = createGate();
  const kept = [];
  let rest = new Float32Array(0);
  let spoke = false;
  let quietFrames = 0;
  const startedAt = performance.now();

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      node.disconnect(); source.disconnect(); context.close();
      stream.getTracks().forEach((track) => track.stop());
      resolve(spoke && !signal?.aborted ? toWav(kept) : null);
    };
    signal?.addEventListener('abort', finish);
    node.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      const joined = new Float32Array(rest.length + input.length);
      joined.set(rest); joined.set(input, rest.length);
      let at = 0;
      for (; at + FRAME <= joined.length; at += FRAME) {
        const frame = joined.slice(at, at + FRAME);
        const { rms, voiced, open } = gate(frame);
        onLevel?.(rms, open);
        if (voiced) { spoke = true; quietFrames = 0; } else quietFrames++;
        if (spoke) kept.push(open ? frame : new Float32Array(FRAME));
      }
      rest = joined.slice(at);
      const elapsed = performance.now() - startedAt;
      if ((spoke && quietFrames * 20 > endMs) || (!spoke && elapsed > silenceMs) || elapsed > maxMs) finish();
    };
    source.connect(node);
    node.connect(context.destination);
  });
}

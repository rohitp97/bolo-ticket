// Where the bus is, which stops are still ahead, and what a ticket costs.

const EARTH_M = 6371000;
const rad = (deg) => (deg * Math.PI) / 180;

export function metres(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.sqrt(h));
}

// Position along the route as a fractional stop index: 2.4 is 40% of the way from stop 2 to stop 3.
export function pointAt(stops, progress) {
  const p = Math.min(Math.max(progress, 0), stops.length - 1);
  const i = Math.min(Math.floor(p), stops.length - 2);
  const t = p - i;
  return { lat: stops[i].lat + (stops[i + 1].lat - stops[i].lat) * t, lng: stops[i].lng + (stops[i + 1].lng - stops[i].lng) * t };
}

export function progressFromGps(stops, point) {
  let best = { progress: 0, distance: Infinity };
  const scale = Math.cos(rad(point.lat));
  for (let i = 0; i < stops.length - 1; i++) {
    const ax = stops[i].lng * scale, ay = stops[i].lat;
    const dx = stops[i + 1].lng * scale - ax, dy = stops[i + 1].lat - ay;
    const t = Math.min(1, Math.max(0, ((point.lng * scale - ax) * dx + (point.lat - ay) * dy) / (dx * dx + dy * dy)));
    const distance = metres(point, pointAt(stops, i + t));
    if (distance < best.distance) best = { progress: i + t, distance };
  }
  return best;
}

// A bus pulling in (last 10% of a leg) already counts as being at that stop.
export function boardingIndex(progress) {
  return Math.floor(progress + 0.1);
}

export function nearestStop(stops, point) {
  let best = null;
  for (const stop of stops) {
    const distance = metres(stop, point);
    if (!best || distance < best.distance) best = { stop, distance };
  }
  return best;
}

// Real routes carry BMTC's fare for every boarding/drop pair; the hand-made demo route uses fare stages.
function adultFare(data, from, to) {
  const table = data.fare.table;
  if (!table) return Math.max(data.fare.minimum, Math.max(0, to.stage - from.stage) * data.fare.perStage);
  const i = data.stops.indexOf(from);
  const j = data.stops.indexOf(to);
  if (table[i]?.[j] != null) return table[i][j];
  // A pair the feed lacks costs what the nearest known shorter trip from the same stop costs.
  for (let k = j - 1; k > i; k--) if (table[i][k] != null) return table[i][k];
  return data.fare.minimum;
}

export function fareFor(data, from, to, passengers) {
  const stages = Math.max(0, data.stops.indexOf(to) - data.stops.indexOf(from));
  const adult = adultFare(data, from, to);
  const lines = passengers.map(({ type, count }) => {
    const each = Math.ceil(adult * data.fare.multiplier[type]);
    return { type, count, each, amount: each * count };
  });
  return { stages, lines, total: lines.reduce((sum, line) => sum + line.amount, 0) };
}

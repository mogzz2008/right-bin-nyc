import { ITEMS } from './items.js';

// Deterministic PRNG so a round can be replayed in tests.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A round favors "trap" items (the ones people miss) but always mixes in every bin.
export function makeRound(seed = Date.now(), size = 10) {
  const rnd = mulberry32(seed);
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const traps = shuffle(ITEMS.filter((i) => i.trap));
  const others = shuffle(ITEMS.filter((i) => !i.trap));
  const picked = [...traps.slice(0, Math.ceil(size * 0.7)), ...others].slice(0, size);
  return shuffle(picked).map((it) => it.id);
}

export function scoreRound(ids, answers) {
  let right = 0;
  const misses = [];
  ids.forEach((id, i) => {
    const it = ITEMS.find((x) => x.id === id);
    if (answers[i] === it.bin) right++;
    else misses.push({ id, picked: answers[i], correct: it.bin });
  });
  return { right, total: ids.length, misses };
}

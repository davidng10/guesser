import { shuffle } from './deck';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('shuffle', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8];

  it('returns the same multiset', () => {
    expect([...shuffle(items, seeded(1))].sort()).toEqual([...items].sort());
  });

  it('does not mutate the input', () => {
    const copy = [...items];
    const out = shuffle(items, seeded(2));
    expect(items).toEqual(copy);
    expect(out).not.toBe(items);
  });

  it('is deterministic with a seeded rng', () => {
    expect(shuffle(items, seeded(42))).toEqual(shuffle(items, seeded(42)));
  });
});

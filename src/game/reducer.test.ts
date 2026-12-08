import { createGame, gameReducer, rankTeams, teamScore } from './reducer';
import type { GameAction, GameState, TeamResult } from './types';

const rng = () => 0;
const words = ['a', 'b', 'c', 'd'];
const fresh = () => createGame(['A', 'B'], 60, words, rng);
const run = (s: GameState, ...actions: GameAction[]) => actions.reduce(gameReducer, s);
const playing = () => run(fresh(), { type: 'start' });

describe('createGame', () => {
  it('starts in ready with a full timer and shuffled deck', () => {
    const g = fresh();
    expect(g.phase).toBe('ready');
    expect(g.remainingMs).toBe(60000);
    expect(g.durationMs).toBe(60000);
    expect(g.deck).toHaveLength(4);
    expect(g.teamIndex).toBe(0);
    expect(g.teams).toEqual([
      { name: 'A', results: [], played: false },
      { name: 'B', results: [], played: false },
    ]);
  });
});

describe('gameReducer', () => {
  it('start draws a word and marks the team played', () => {
    const g = playing();
    expect(g.phase).toBe('playing');
    expect(g.currentWord).not.toBeNull();
    expect(g.deck).toHaveLength(3);
    expect(g.teams[0].played).toBe(true);
  });

  it('start with an empty deck goes to leaderboard', () => {
    const g = run(createGame(['A'], 60, [], rng), { type: 'start' });
    expect(g.phase).toBe('leaderboard');
    expect(g.outOfWords).toBe(true);
  });

  it('correct then skip records results and scores', () => {
    const first = playing().currentWord;
    const g = run(playing(), { type: 'correct' }, { type: 'skip' });
    expect(g.teams[0].results).toHaveLength(2);
    expect(g.teams[0].results[0]).toEqual({ word: first, outcome: 'correct' });
    expect(g.teams[0].results[1].outcome).toBe('skipped');
    expect(teamScore(g.teams[0])).toBe(1);
  });

  it('undo restores the previous word and returns the current one to the deck', () => {
    const s0 = playing();
    const first = s0.currentWord;
    const s1 = run(s0, { type: 'correct' });
    const second = s1.currentWord;
    const g = run(s1, { type: 'undo' });
    expect(g.teams[0].results).toEqual([]);
    expect(g.currentWord).toBe(first);
    expect(g.deck[0]).toBe(second);
    expect(g.deck).toHaveLength(3);
  });

  it('undo with no results is a no-op', () => {
    const s = playing();
    expect(gameReducer(s, { type: 'undo' })).toBe(s);
  });

  it('ignores correct while paused', () => {
    const s = { ...playing(), paused: true };
    expect(gameReducer(s, { type: 'correct' })).toBe(s);
    expect(gameReducer(s, { type: 'tick', ms: 1000 })).toBe(s);
    expect(gameReducer(s, { type: 'resume' }).paused).toBe(false);
  });

  it('tick ends the round at zero and discards the current word', () => {
    const s1 = run(playing(), { type: 'tick', ms: 59000 });
    expect(s1.phase).toBe('playing');
    expect(s1.remainingMs).toBe(1000);
    const s2 = run(s1, { type: 'tick', ms: 2000 });
    expect(s2.phase).toBe('summary');
    expect(s2.remainingMs).toBe(0);
    expect(s2.currentWord).toBeNull();
    expect(gameReducer(s2, { type: 'correct' })).toBe(s2);
  });

  it('endRound goes to summary', () => {
    const g = run(playing(), { type: 'endRound' });
    expect(g.phase).toBe('summary');
    expect(g.currentWord).toBeNull();
  });

  it('running out of words ends the round; next goes to leaderboard', () => {
    const g = run(
      playing(),
      { type: 'correct' }, { type: 'correct' }, { type: 'correct' }, { type: 'correct' },
    );
    expect(g.phase).toBe('summary');
    expect(g.outOfWords).toBe(true);
    expect(g.currentWord).toBeNull();
    expect(run(g, { type: 'next' }).phase).toBe('leaderboard');
  });

  it('never repeats words across teams', () => {
    const g = run(
      playing(),
      { type: 'correct' }, { type: 'correct' }, { type: 'endRound' },
    );
    const used = g.teams[0].results.map((r) => r.word);
    // the word that was current at round end was discarded
    const all = [...words];
    const discarded = all.filter((w) => !used.includes(w) && !g.deck.includes(w));
    expect(discarded).toHaveLength(1);
    const b = run(g, { type: 'next' }, { type: 'start' });
    expect(b.teamIndex).toBe(1);
    expect(b.remainingMs).toBe(60000);
    expect(b.phase).toBe('playing');
    expect(b.currentWord).not.toBeNull();
    expect(used).not.toContain(b.currentWord);
    expect(discarded).not.toContain(b.currentWord);
  });

  it('toggle flips an outcome and changes the score', () => {
    const g = run(playing(), { type: 'correct' }, { type: 'endRound' });
    expect(teamScore(g.teams[0])).toBe(1);
    const t = run(g, { type: 'toggle', index: 0 });
    expect(t.teams[0].results[0].outcome).toBe('skipped');
    expect(teamScore(t.teams[0])).toBe(0);
    expect(run(t, { type: 'toggle', index: 0 }).teams[0].results[0].outcome).toBe('correct');
  });

  it('next on the last team goes to leaderboard', () => {
    const g = run(
      playing(), { type: 'endRound' }, { type: 'next' }, { type: 'start' },
      { type: 'endRound' }, { type: 'next' },
    );
    expect(g.phase).toBe('leaderboard');
  });

  it('next with an empty deck and teams remaining sets outOfWords', () => {
    const g = run(
      playing(), { type: 'correct' }, { type: 'correct' }, { type: 'correct' }, { type: 'endRound' },
    );
    expect(g.deck).toHaveLength(0); // 4th word was drawn and discarded at round end
    expect(g.outOfWords).toBe(false);
    const n = gameReducer(g, { type: 'next' });
    expect(n.phase).toBe('leaderboard');
    expect(n.outOfWords).toBe(true);
  });

  it('ignores actions in the wrong phase', () => {
    const r = fresh();
    expect(gameReducer(r, { type: 'correct' })).toBe(r);
    expect(gameReducer(r, { type: 'next' })).toBe(r);
    expect(gameReducer(r, { type: 'toggle', index: 0 })).toBe(r);
    const p = playing();
    expect(gameReducer(p, { type: 'start' })).toBe(p);
    expect(gameReducer(p, { type: 'next' })).toBe(p);
  });
});

describe('rankTeams', () => {
  const team = (name: string, correct: number, played = true): TeamResult => ({
    name,
    played,
    results: Array.from({ length: correct }, (_, i) => ({ word: `${name}${i}`, outcome: 'correct' as const })),
  });

  it('uses competition ranking with stable ties', () => {
    const ranked = rankTeams([team('t0', 5), team('t1', 3), team('t2', 5)]);
    expect(ranked.map((r) => r.name)).toEqual(['t0', 't2', 't1']);
    expect(ranked.map((r) => r.rank)).toEqual([1, 1, 3]);
  });

  it('lists unplayed teams last with null rank', () => {
    const ranked = rankTeams([team('t0', 0, false), team('t1', 2), team('t2', 1)]);
    expect(ranked.map((r) => r.name)).toEqual(['t1', 't2', 't0']);
    expect(ranked[2]).toEqual({ name: 't0', score: 0, rank: null, played: false });
  });
});

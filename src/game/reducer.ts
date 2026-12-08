import { shuffle } from './deck';
import type { GameAction, GameState, Outcome, RankedTeam, TeamResult } from './types';

export function createGame(
  teamNames: string[],
  durationSec: number,
  words: string[],
  rng?: () => number,
): GameState {
  return {
    phase: 'ready',
    teams: teamNames.map((name) => ({ name, results: [], played: false })),
    teamIndex: 0,
    deck: shuffle(words, rng),
    currentWord: null,
    durationMs: durationSec * 1000,
    remainingMs: durationSec * 1000,
    paused: false,
    outOfWords: false,
  };
}

export function teamScore(team: TeamResult): number {
  return team.results.filter((r) => r.outcome === 'correct').length;
}

function withCurrentTeam(state: GameState, fn: (t: TeamResult) => TeamResult): TeamResult[] {
  return state.teams.map((t, i) => (i === state.teamIndex ? fn(t) : t));
}

function answer(state: GameState, outcome: Outcome): GameState {
  if (state.phase !== 'playing' || state.paused || state.currentWord === null) return state;
  const word = state.currentWord;
  const teams = withCurrentTeam(state, (t) => ({ ...t, results: [...t.results, { word, outcome }] }));
  const [next, ...deck] = state.deck;
  if (next === undefined) {
    return { ...state, teams, deck, currentWord: null, phase: 'summary', outOfWords: true };
  }
  return { ...state, teams, deck, currentWord: next };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'start': {
      if (state.phase !== 'ready') return state;
      const teams = withCurrentTeam(state, (t) => ({ ...t, played: true }));
      const [next, ...deck] = state.deck;
      if (next === undefined) {
        return { ...state, teams, phase: 'leaderboard', outOfWords: true };
      }
      return { ...state, teams, deck, currentWord: next, phase: 'playing' };
    }
    case 'correct':
      return answer(state, 'correct');
    case 'skip':
      return answer(state, 'skipped');
    case 'undo': {
      if (state.phase !== 'playing' || state.paused || state.currentWord === null) return state;
      const results = state.teams[state.teamIndex].results;
      const last = results[results.length - 1];
      if (!last) return state;
      const teams = withCurrentTeam(state, (t) => ({ ...t, results: t.results.slice(0, -1) }));
      return { ...state, teams, deck: [state.currentWord, ...state.deck], currentWord: last.word };
    }
    case 'tick': {
      if (state.phase !== 'playing' || state.paused) return state;
      const remainingMs = state.remainingMs - action.ms;
      if (remainingMs <= 0) {
        return { ...state, remainingMs: 0, phase: 'summary', currentWord: null };
      }
      return { ...state, remainingMs };
    }
    case 'endRound':
      if (state.phase !== 'playing') return state;
      return { ...state, phase: 'summary', currentWord: null };
    case 'toggle': {
      if (state.phase !== 'summary') return state;
      if (!state.teams[state.teamIndex].results[action.index]) return state;
      const teams = withCurrentTeam(state, (t) => ({
        ...t,
        results: t.results.map((r, i) =>
          i === action.index ? { ...r, outcome: r.outcome === 'correct' ? 'skipped' : 'correct' } : r,
        ),
      }));
      return { ...state, teams };
    }
    case 'next': {
      if (state.phase !== 'summary') return state;
      const isLast = state.teamIndex >= state.teams.length - 1;
      const empty = state.deck.length === 0;
      if (isLast || empty) {
        return { ...state, phase: 'leaderboard', outOfWords: state.outOfWords || (empty && !isLast) };
      }
      return { ...state, phase: 'ready', teamIndex: state.teamIndex + 1, remainingMs: state.durationMs };
    }
    case 'resume':
      if (state.phase !== 'playing' || !state.paused) return state;
      return { ...state, paused: false };
    default:
      return state;
  }
}

export function rankTeams(teams: TeamResult[]): RankedTeam[] {
  const scored = teams.map((t) => ({ name: t.name, score: teamScore(t), played: t.played }));
  const played = scored.filter((t) => t.played).sort((a, b) => b.score - a.score); // stable
  const unplayed = scored.filter((t) => !t.played);
  let rank = 0;
  const ranked: RankedTeam[] = played.map((t, i) => {
    if (i === 0 || t.score !== played[i - 1].score) rank = i + 1;
    return { ...t, rank };
  });
  return [...ranked, ...unplayed.map((t) => ({ ...t, rank: null }))];
}

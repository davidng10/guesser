export type Outcome = 'correct' | 'skipped';
export interface WordResult { word: string; outcome: Outcome }
export interface TeamResult { name: string; results: WordResult[]; played: boolean }
export type Phase = 'ready' | 'playing' | 'summary' | 'leaderboard';
export interface GameState {
  phase: Phase;
  teams: TeamResult[];
  teamIndex: number;
  deck: string[]; // remaining words; draw from index 0
  currentWord: string | null;
  durationMs: number;
  remainingMs: number;
  paused: boolean;
  outOfWords: boolean;
}
export type GameAction =
  | { type: 'start' } | { type: 'correct' } | { type: 'skip' } | { type: 'undo' }
  | { type: 'tick'; ms: number } | { type: 'endRound' } | { type: 'toggle'; index: number }
  | { type: 'next' } | { type: 'resume' };
export interface Settings { teamNames: string[]; durationSec: number }
export interface RankedTeam { name: string; score: number; rank: number | null; played: boolean }

import type { GameState, Phase, Settings } from './types'
import { STARTER_WORDS } from './starterWords'
import { normalizeWords } from './normalizeWords'

const KEY_WORDS = 'guesser:v1:words'
const KEY_SETTINGS = 'guesser:v1:settings'
const KEY_GAME = 'guesser:v1:game'

export const DEFAULT_SETTINGS: Settings = {
  teamNames: ['Team 1', 'Team 2', 'Team 3', 'Team 4', 'Team 5', 'Team 6'],
  durationSec: 60,
}

const PHASES: readonly Phase[] = ['ready', 'playing', 'summary', 'leaderboard']

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or unavailable: persistence is best-effort
  }
}

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

export function loadWords(): string[] {
  const v = read(KEY_WORDS)
  if (!isStringArray(v)) return [...STARTER_WORDS]
  const words = normalizeWords(v.join('\n'))
  return words.length > 0 ? words : [...STARTER_WORDS]
}

export function saveWords(words: string[]): void {
  write(KEY_WORDS, words)
}

export function loadSettings(): Settings {
  const v = read(KEY_SETTINGS)
  if (!isObj(v) || !isStringArray(v.teamNames) || !isNum(v.durationSec)) return DEFAULT_SETTINGS
  if (v.teamNames.length < 2 || v.teamNames.length > 12) return DEFAULT_SETTINGS
  return { teamNames: v.teamNames, durationSec: Math.min(300, Math.max(15, v.durationSec)) }
}

export function saveSettings(s: Settings): void {
  write(KEY_SETTINGS, s)
}

function isTeam(t: unknown): boolean {
  return (
    isObj(t) &&
    typeof t.name === 'string' &&
    typeof t.played === 'boolean' &&
    Array.isArray(t.results) &&
    t.results.every(
      (r) => isObj(r) && typeof r.word === 'string' && (r.outcome === 'correct' || r.outcome === 'skipped'),
    )
  )
}

function isGame(v: unknown): v is GameState {
  return (
    isObj(v) &&
    PHASES.includes(v.phase as Phase) &&
    Array.isArray(v.teams) &&
    v.teams.length > 0 &&
    v.teams.every(isTeam) &&
    isNum(v.teamIndex) &&
    v.teamIndex >= 0 &&
    v.teamIndex < v.teams.length &&
    isStringArray(v.deck) &&
    (v.currentWord === null || typeof v.currentWord === 'string') &&
    isNum(v.durationMs) &&
    isNum(v.remainingMs) &&
    typeof v.paused === 'boolean' &&
    typeof v.outOfWords === 'boolean'
  )
}

export function loadGame(): GameState | null {
  const v = read(KEY_GAME)
  if (!isGame(v)) return null
  return v.phase === 'playing' ? { ...v, paused: true } : v
}

export function saveGame(g: GameState | null): void {
  try {
    if (g === null) localStorage.removeItem(KEY_GAME)
    else localStorage.setItem(KEY_GAME, JSON.stringify(g))
  } catch {
    // best-effort
  }
}

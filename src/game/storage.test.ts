import { describe, it, expect } from 'vitest'
import { loadWords, saveWords, loadSettings, saveSettings, loadGame, saveGame, DEFAULT_SETTINGS } from './storage'
import { STARTER_WORDS } from './starterWords'
import { createGame } from './reducer'

describe('storage', () => {
  it('words default to starter list and round-trip', () => {
    expect(loadWords()).toEqual([...STARTER_WORDS])
    saveWords(['x'])
    expect(loadWords()).toEqual(['x'])
  })
  it('empty saved words fall back to starter', () => {
    saveWords([])
    expect(loadWords()).toEqual([...STARTER_WORDS])
  })
  it('normalizes stored words and falls back when none are usable', () => {
    saveWords(['a', 'A', '  ', 'b', ' a '])
    expect(loadWords()).toEqual(['a', 'b'])
    saveWords(['', '  '])
    expect(loadWords()).toEqual([...STARTER_WORDS])
  })
  it('settings default, clamp, and round-trip', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    expect(DEFAULT_SETTINGS.teamNames).toEqual(['Team 1', 'Team 2', 'Team 3', 'Team 4', 'Team 5', 'Team 6'])
    saveSettings({ teamNames: ['A', 'B'], durationSec: 5 })
    expect(loadSettings()).toEqual({ teamNames: ['A', 'B'], durationSec: 15 })
    saveSettings({ teamNames: ['A', 'B'], durationSec: 999 })
    expect(loadSettings().durationSec).toBe(300)
  })
  it('settings with bad team count fall back to defaults', () => {
    saveSettings({ teamNames: ['A'], durationSec: 60 })
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
  })
  it('corrupt data yields defaults without throwing', () => {
    localStorage.setItem('guesser:v1:words', '{oops')
    localStorage.setItem('guesser:v1:settings', '{oops')
    localStorage.setItem('guesser:v1:game', '{oops')
    expect(loadWords()).toEqual([...STARTER_WORDS])
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    expect(loadGame()).toBeNull()
    localStorage.setItem('guesser:v1:game', '[1,2]')
    expect(loadGame()).toBeNull()
  })
  it('playing game loads paused; null removes', () => {
    const g = { ...createGame(['A', 'B'], 60, ['a', 'b', 'c', 'd']), phase: 'playing' as const, paused: false }
    saveGame(g)
    expect(loadGame()).toEqual({ ...g, paused: true })
    saveGame(null)
    expect(loadGame()).toBeNull()
  })
})

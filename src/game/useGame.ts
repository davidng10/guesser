import { useCallback, useEffect, useReducer, useRef } from 'react'
import { createGame, gameReducer } from './reducer'
import { loadGame, saveGame } from './storage'
import type { GameAction, GameState, Settings } from './types'

type Action = GameAction | { type: 'replace'; state: GameState | null }

function reducer(state: GameState | null, action: Action): GameState | null {
  if (action.type === 'replace') return action.state
  return state === null ? null : gameReducer(state, action)
}

export function useGame() {
  const [game, rawDispatch] = useReducer(reducer, null, loadGame)

  useEffect(() => {
    saveGame(game)
  }, [game])

  const running = game !== null && game.phase === 'playing' && !game.paused
  const last = useRef(0)
  useEffect(() => {
    if (!running) return
    last.current = Date.now()
    const id = setInterval(() => {
      const now = Date.now()
      const ms = now - last.current
      last.current = now
      rawDispatch({ type: 'tick', ms: Math.max(0, ms) })
    }, 200)
    return () => clearInterval(id)
  }, [running])

  const dispatch = useCallback((a: GameAction) => rawDispatch(a), [])
  const startNewGame = useCallback((settings: Settings, words: string[]) => {
    rawDispatch({
      type: 'replace',
      state: createGame(settings.teamNames, settings.durationSec, words),
    })
  }, [])
  const abandon = useCallback(() => rawDispatch({ type: 'replace', state: null }), [])

  return { game, dispatch, startNewGame, abandon }
}

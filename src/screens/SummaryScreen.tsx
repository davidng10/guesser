import type { Dispatch } from 'react'
import { teamScore } from '../game/reducer'
import { useKeys } from '../game/useKeys'
import type { GameAction, GameState } from '../game/types'

interface Props { game: GameState; dispatch: Dispatch<GameAction> }

export default function SummaryScreen({ game, dispatch }: Props) {
  const next = () => dispatch({ type: 'next' })
  useKeys({ ' ': next, Enter: next })
  const team = game.teams[game.teamIndex]
  const last = game.teamIndex >= game.teams.length - 1 || game.deck.length === 0
  return (
    <main className="screen summary">
      <h1>{team.name}: {teamScore(team)} points</h1>
      {game.outOfWords && <p className="notice">Out of words</p>}
      <ul className="results">
        {team.results.map((r, i) => (
          <li key={i}>
            <button
              type="button"
              className={`result ${r.outcome}`}
              onClick={() => dispatch({ type: 'toggle', index: i })}
            >
              {r.outcome === 'correct' ? '✔' : '⏭'} {r.word}
            </button>
          </li>
        ))}
      </ul>
      <p className="hint">Press Space for {last ? 'results' : 'next team'}</p>
    </main>
  )
}

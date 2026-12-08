import type { Dispatch } from 'react'
import { useKeys } from '../game/useKeys'
import type { GameAction, GameState } from '../game/types'

interface Props { game: GameState; dispatch: Dispatch<GameAction> }

export default function ReadyScreen({ game, dispatch }: Props) {
  const start = () => dispatch({ type: 'start' })
  useKeys({ ' ': start, Enter: start })
  return (
    <main className="screen ready">
      <h1>{game.teams[game.teamIndex].name}, get ready</h1>
      <p className="team-count">Team {game.teamIndex + 1} of {game.teams.length}</p>
      <p className="hint">Press Space to start</p>
    </main>
  )
}

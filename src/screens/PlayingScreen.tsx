import { useEffect, useRef, useState, type Dispatch } from 'react'
import { teamScore } from '../game/reducer'
import { useKeys } from '../game/useKeys'
import type { GameAction, GameState } from '../game/types'

interface Props { game: GameState; dispatch: Dispatch<GameAction> }

function formatTime(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export default function PlayingScreen({ game, dispatch }: Props) {
  const [confirming, setConfirming] = useState(false)
  const team = game.teams[game.teamIndex]
  const last = team.results[team.results.length - 1]
  const flashKey = last ? `${team.results.length}-${last.outcome}` : ''
  const mountKey = useRef(flashKey)

  useEffect(() => {
    if (!confirming) return
    const id = setTimeout(() => setConfirming(false), 3000)
    return () => clearTimeout(id)
  }, [confirming])

  const correct = () => dispatch({ type: 'correct' })
  const skip = () => dispatch({ type: 'skip' })
  const resume = () => dispatch({ type: 'resume' })
  const esc = () => {
    if (confirming) {
      setConfirming(false)
      dispatch({ type: 'endRound' })
    } else {
      setConfirming(true)
    }
  }

  useKeys(
    {
      ArrowRight: correct,
      PageDown: correct,
      ArrowLeft: skip,
      PageUp: skip,
      Backspace: () => dispatch({ type: 'undo' }),
      Escape: esc,
    },
    !game.paused,
  )
  useKeys({ ' ': resume, Enter: resume }, game.paused)

  return (
    <main className="screen playing">
      {flashKey && flashKey !== mountKey.current && (
        <div key={flashKey} className={`flash ${last.outcome}`} aria-hidden="true" />
      )}
      <header>
        <span className="team-name">{team.name}</span>
        <span className={game.remainingMs <= 10000 ? 'timer warning' : 'timer'}>
          {formatTime(game.remainingMs)}
        </span>
        <span className="score">{teamScore(team)}</span>
      </header>
      <div className="word">{game.currentWord}</div>
      <p className="hint">← skip · → correct · Backspace undo · Esc end</p>
      {confirming && <p className="confirm">End round? Press Esc again</p>}
      {game.paused && <div className="overlay">Paused — press Space to continue</div>}
    </main>
  )
}

import { useEffect, useRef, useState, type Dispatch } from 'react'
import { teamScore } from '../game/reducer'
import { useKeys } from '../game/useKeys'
import type { GameAction, GameState } from '../game/types'
import { ArrowLeft, ArrowRight, Backspace, Check } from '@phosphor-icons/react'

interface Props { game: GameState; dispatch: Dispatch<GameAction> }

function formatTime(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export default function PlayingScreen({ game, dispatch }: Props) {
  const [confirming, setConfirming] = useState(false)
  const team = game.teams[game.teamIndex]
  const resultCount = team.results.length
  const lastOutcome = team.results[resultCount - 1]?.outcome
  const prevCount = useRef(resultCount)
  const [flash, setFlash] = useState<{ seq: number; outcome: string } | null>(null)

  // Flash only when a result is added (correct/skip), never on undo or resume.
  useEffect(() => {
    if (resultCount > prevCount.current && lastOutcome) {
      setFlash((f) => ({ seq: (f?.seq ?? 0) + 1, outcome: lastOutcome }))
    }
    prevCount.current = resultCount
  }, [resultCount, lastOutcome])

  useEffect(() => {
    if (!confirming) return
    const id = setTimeout(() => setConfirming(false), 3000)
    return () => clearTimeout(id)
  }, [confirming])

  const correct = () => {
    setConfirming(false)
    dispatch({ type: 'correct' })
  }
  const skip = () => {
    setConfirming(false)
    dispatch({ type: 'skip' })
  }
  const undo = () => {
    setConfirming(false)
    dispatch({ type: 'undo' })
  }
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
      Backspace: undo,
      Escape: esc,
    },
    !game.paused,
  )
  useKeys({ ' ': resume, Enter: resume }, game.paused)

  return (
    <main className="screen playing">
      {flash && (
        <div key={flash.seq} className={`flash ${flash.outcome}`} aria-hidden="true">
          {flash.outcome === 'correct' && <Check className="check" weight="bold" aria-hidden="true" />}
        </div>
      )}
      <header>
        <span className="team-name">{team.name}</span>
        <span className={game.remainingMs <= 10000 ? 'timer warning' : 'timer'}>
          {formatTime(game.remainingMs)}
        </span>
        <span className="score">{teamScore(team)}</span>
      </header>
      <div className="word">{game.currentWord}</div>
      <p className="hint">
        <span><ArrowLeft weight="bold" aria-hidden="true" /> skip</span>
        <span><ArrowRight weight="bold" aria-hidden="true" /> correct</span>
        <span><Backspace weight="bold" aria-hidden="true" /> undo</span>
        <span>Esc end</span>
      </p>
      {confirming && <p className="confirm">End round? Press Esc again</p>}
      {game.paused && <div className="overlay">Paused — press Space to continue</div>}
    </main>
  )
}

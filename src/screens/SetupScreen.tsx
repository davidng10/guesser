import { useState } from 'react'
import { Link } from 'react-router'
import { loadSettings, loadWords, saveSettings } from '../game/storage'
import type { Settings } from '../game/types'

interface Props {
  hasSavedGame: boolean
  onStart: (s: Settings) => void
  onResume: () => void
  onAbandon: () => void
}

const MIN_TEAMS = 2
const MAX_TEAMS = 12
const clamp = (n: number) => Math.min(300, Math.max(15, Math.round(n) || 15))

export default function SetupScreen({ hasSavedGame, onStart, onResume, onAbandon }: Props) {
  const initial = loadSettings()
  const [teamNames, setTeamNames] = useState(initial.teamNames)
  const [durationText, setDurationText] = useState(String(initial.durationSec))
  const [wordCount] = useState(() => loadWords().length)

  const current = (names = teamNames, text = durationText): Settings => ({
    teamNames: names,
    durationSec: clamp(Number(text)),
  })

  const updateNames = (names: string[]) => {
    setTeamNames(names)
    saveSettings(current(names))
  }
  const updateDuration = (text: string) => {
    setDurationText(text)
    saveSettings(current(teamNames, text))
  }

  const teams = teamNames.length
  const low = wordCount < teams * 15

  return (
    <main className="setup">
      <h1>Guesser</h1>

      {hasSavedGame && (
        <section className="setup-saved">
          <button type="button" onClick={onResume}>Resume game</button>
          <button type="button" onClick={onAbandon}>Abandon game</button>
        </section>
      )}

      <section className="setup-teams">
        <h2>Teams</h2>
        <ul>
          {teamNames.map((name, i) => (
            <li key={i}>
              <input
                aria-label={`Team name ${i + 1}`}
                value={name}
                onChange={(e) => updateNames(teamNames.map((n, j) => (j === i ? e.target.value : n)))}
              />
              <button
                type="button"
                aria-label={`Remove team ${i + 1}`}
                disabled={teams <= MIN_TEAMS}
                onClick={() => updateNames(teamNames.filter((_, j) => j !== i))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          disabled={teams >= MAX_TEAMS}
          onClick={() => updateNames([...teamNames, `Team ${teams + 1}`])}
        >
          Add team
        </button>
      </section>

      <section className="setup-timer">
        <label>
          Round length (seconds)
          <input
            type="number"
            min={15}
            max={300}
            value={durationText}
            onChange={(e) => updateDuration(e.target.value)}
          />
        </label>
      </section>

      <section className="setup-words">
        <p>{wordCount} words</p>
        {low && (
          <p role="alert" className="warning">
            Only {wordCount} words for {teams} teams — you may run out (aim for at least {teams * 15}).
          </p>
        )}
        <Link to="/words">Edit words</Link>
      </section>

      <button type="button" className="start" onClick={() => onStart(current())}>
        Start game
      </button>
    </main>
  )
}

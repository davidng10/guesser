import { useState } from 'react'
import { Link } from 'react-router'
import { loadSettings, loadWords, saveSettings } from '../game/storage'
import type { Settings } from '../game/types'
import { PencilSimple, Play, Plus, Trash, X } from '@phosphor-icons/react'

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

  const confirmDiscard = () => !hasSavedGame || window.confirm('Discard the game in progress?')
  const start = () => {
    if (!confirmDiscard()) return
    const names = teamNames.map((n, i) => (n.trim() ? n : `Team ${i + 1}`))
    onStart({ teamNames: names, durationSec: clamp(Number(durationText)) })
  }
  const abandon = () => {
    if (confirmDiscard()) onAbandon()
  }
  const addTeam = () => {
    let n = 1
    while (teamNames.includes(`Team ${n}`)) n++
    updateNames([...teamNames, `Team ${n}`])
  }

  const teams = teamNames.length
  const low = wordCount < teams * 15

  return (
    <main className="setup">
      <h1>Guesser</h1>

      {hasSavedGame && (
        <section className="setup-saved">
          <button type="button" className="start" onClick={onResume}><Play weight="fill" aria-hidden="true" /> Resume game</button>
          <button type="button" onClick={abandon}><X weight="bold" aria-hidden="true" /> Abandon game</button>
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
                title="Remove"
              >
                <Trash weight="bold" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          disabled={teams >= MAX_TEAMS}
          onClick={addTeam}
        >
          <Plus weight="bold" aria-hidden="true" /> Add team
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
            onBlur={() => setDurationText(String(clamp(Number(durationText))))}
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
        <Link to="/words"><PencilSimple weight="bold" aria-hidden="true" /> Edit words</Link>
      </section>

      <button type="button" className={hasSavedGame ? undefined : 'start'} onClick={start}>
        <Play weight="fill" aria-hidden="true" /> Start game
      </button>
    </main>
  )
}

import { rankTeams } from '../game/reducer'
import type { GameState } from '../game/types'

interface Props { game: GameState; onNewGame: () => void; onSetup: () => void }

export default function LeaderboardScreen({ game, onNewGame, onSetup }: Props) {
  const ranked = rankTeams(game.teams)
  const someUnplayed = ranked.some((t) => !t.played)
  return (
    <main className="screen leaderboard">
      <h1>Leaderboard</h1>
      {game.outOfWords && someUnplayed && <p className="notice">Out of words — some teams didn't play</p>}
      <ol className="ranking">
        {ranked.map((t, i) => (
          <li key={i}>
            <span className="rank">{t.rank ?? 'not played'}</span>{' '}
            <span className="name">{t.name}</span>{' '}
            <span className="score">{t.played ? t.score : ''}</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => window.confirm('Start a new game? These results will be cleared.') && onNewGame()}>New game</button>
      <button type="button" onClick={() => window.confirm('Leave? These results will be cleared.') && onSetup()}>Back to setup</button>
    </main>
  )
}

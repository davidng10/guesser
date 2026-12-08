import { useState } from 'react'
import { useGame } from '../game/useGame'
import { loadSettings, loadWords } from '../game/storage'
import SetupScreen from '../screens/SetupScreen'
import ReadyScreen from '../screens/ReadyScreen'
import PlayingScreen from '../screens/PlayingScreen'
import SummaryScreen from '../screens/SummaryScreen'
import LeaderboardScreen from '../screens/LeaderboardScreen'

export default function GamePage() {
  const { game, dispatch, startNewGame, abandon } = useGame()
  const [showSetup, setShowSetup] = useState(true)

  if (showSetup || !game) {
    return (
      <SetupScreen
        hasSavedGame={game !== null}
        onStart={(settings) => {
          startNewGame(settings, loadWords())
          setShowSetup(false)
        }}
        onResume={() => setShowSetup(false)}
        onAbandon={abandon}
      />
    )
  }

  switch (game.phase) {
    case 'ready':
      return <ReadyScreen game={game} dispatch={dispatch} />
    case 'playing':
      return <PlayingScreen game={game} dispatch={dispatch} />
    case 'summary':
      return <SummaryScreen game={game} dispatch={dispatch} />
    case 'leaderboard':
      return (
        <LeaderboardScreen
          game={game}
          onNewGame={() => startNewGame(loadSettings(), loadWords())}
          onSetup={() => {
            abandon()
            setShowSetup(true)
          }}
        />
      )
  }
}

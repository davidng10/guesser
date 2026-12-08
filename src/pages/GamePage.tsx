import { useState } from 'react'
import { useGame } from '../game/useGame'
import { loadWords } from '../game/storage'
import SetupScreen from '../screens/SetupScreen'

export default function GamePage() {
  const { game, startNewGame, abandon } = useGame()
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

  return <p>{game.phase}</p>
}

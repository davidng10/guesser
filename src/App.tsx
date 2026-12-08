import { BrowserRouter, Route, Routes } from 'react-router'
import GamePage from './pages/GamePage'
import WordsPage from './pages/WordsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<GamePage />} />
        <Route path="/words" element={<WordsPage />} />
      </Routes>
    </BrowserRouter>
  )
}

import { BrowserRouter, Route, Routes } from 'react-router'
import WordsPage from './pages/WordsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<h1>Guesser</h1>} />
        <Route path="/words" element={<WordsPage />} />
      </Routes>
    </BrowserRouter>
  )
}

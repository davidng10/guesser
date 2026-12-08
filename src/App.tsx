import { BrowserRouter, Route, Routes } from 'react-router'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<h1>Guesser</h1>} />
        <Route path="/words" element={<h1>Words</h1>} />
      </Routes>
    </BrowserRouter>
  )
}

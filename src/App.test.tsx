import { render, screen } from '@testing-library/react'
import App from './App'

describe('App routes', () => {
  it('renders the home placeholder at /', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(screen.getByRole('heading', { name: /guesser/i })).toBeInTheDocument()
  })

  it('renders the words placeholder at /words', () => {
    window.history.pushState({}, '', '/words')
    render(<App />)
    expect(screen.getByRole('heading', { name: /words/i })).toBeInTheDocument()
  })
})

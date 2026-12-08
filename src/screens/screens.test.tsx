import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGame, gameReducer } from '../game/reducer'
import { saveGame } from '../game/storage'
import GamePage from '../pages/GamePage'

const WORDS = ['w1', 'w2', 'w3', 'w4', 'w5']

async function open(game = createGame(['A', 'B'], 60, WORDS, () => 0)) {
  saveGame(game)
  const utils = render(
    <MemoryRouter>
      <GamePage />
    </MemoryRouter>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Resume game' }))
  return utils
}

const key = (k: string, extra: object = {}) => fireEvent.keyDown(window, { key: k, ...extra })
const word = () => document.querySelector('.word')!.textContent
const score = () => document.querySelector('.score')!.textContent

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('round screens', () => {
  it('shows ready then starts on Space', async () => {
    await open()
    expect(screen.getByText('A, get ready')).toBeInTheDocument()
    expect(screen.getByText('Team 1 of 2')).toBeInTheDocument()
    key(' ')
    expect(WORDS).toContain(word())
  })

  it('prevents default on handled keys only', async () => {
    await open()
    expect(fireEvent.keyDown(window, { key: 'x' })).toBe(true)
    expect(fireEvent.keyDown(window, { key: ' ' })).toBe(false)
  })

  it('scores, skips, undoes and ignores auto-repeat', async () => {
    await open()
    key(' ')
    const first = word()
    key('ArrowRight')
    expect(score()).toBe('1')
    expect(word()).not.toBe(first)
    key('ArrowRight', { repeat: true })
    expect(score()).toBe('1')
    const second = word()
    key('ArrowLeft')
    expect(score()).toBe('1')
    expect(word()).not.toBe(second)
    key('Backspace')
    expect(word()).toBe(second)
    key('Backspace')
    expect(score()).toBe('0')
    expect(word()).toBe(first)
  })

  it('requires Esc twice within 3s to end the round', async () => {
    await open()
    key(' ')
    key('Escape')
    expect(screen.getByText('End round? Press Esc again')).toBeInTheDocument()
    expect(document.querySelector('.word')).not.toBeNull()
    key('Escape')
    expect(screen.getByText(/points$/)).toBeInTheDocument()
  })

  it('disarms the Esc confirmation when another key is pressed', async () => {
    await open()
    key(' ')
    key('Escape')
    key('ArrowRight')
    expect(screen.queryByText('End round? Press Esc again')).toBeNull()
    key('Escape')
    expect(document.querySelector('.word')).not.toBeNull()
    key('ArrowLeft')
    key('Escape')
    key('Backspace')
    key('Escape')
    expect(document.querySelector('.word')).not.toBeNull()
  })

  it('marks skipped words on the summary', async () => {
    await open()
    key(' ')
    key('ArrowLeft')
    key('Escape')
    key('Escape')
    expect(document.querySelector('.result.skipped')).not.toBeNull()
  })

  it('forgets the Esc confirmation after 3s', async () => {
    await open()
    key(' ')
    vi.useFakeTimers()
    key('Escape')
    act(() => {
      vi.advanceTimersByTime(3100)
    })
    expect(screen.queryByText('End round? Press Esc again')).toBeNull()
    key('Escape')
    expect(document.querySelector('.word')).not.toBeNull()
  })

  it('toggles results on the summary and advances to the next team', async () => {
    await open()
    key(' ')
    key('ArrowRight')
    key('Escape')
    key('Escape')
    expect(screen.getByText('A: 1 point')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^Correct:/ }))
    expect(screen.getByText('A: 0 points')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Skipped:/ })).toBeInTheDocument()
    expect(screen.getByText('Press Space for next team')).toBeInTheDocument()
    key(' ')
    expect(screen.getByText('B, get ready')).toBeInTheDocument()
  })

  it('reaches the leaderboard with ranks and can go back to setup', async () => {
    await open()
    key(' ')
    key('ArrowRight')
    key('Escape')
    key('Escape')
    key(' ')
    key(' ')
    key('ArrowLeft')
    key('Escape')
    key('Escape')
    expect(screen.getByText('Press Space for results')).toBeInTheDocument()
    key(' ')
    const rows = screen.getAllByRole('listitem').map((li) => li.textContent)
    expect(rows).toEqual(['1 A 1', '2 B 0'])
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await userEvent.click(screen.getByRole('button', { name: 'Back to setup' }))
    expect(confirm).toHaveBeenCalledWith('Leave? These results will be cleared.')
    expect(screen.getByText('Leaderboard')).toBeInTheDocument()
    confirm.mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Back to setup' }))
    expect(screen.queryByRole('button', { name: 'Resume game' })).toBeNull()
    expect(screen.getByRole('button', { name: /start/i })).toBeInTheDocument()
  })

  it('starts a new game from the leaderboard', async () => {
    await open()
    for (let i = 0; i < 2; i++) {
      key(' ')
      key('Escape')
      key('Escape')
      key(' ')
    }
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await userEvent.click(screen.getByRole('button', { name: 'New game' }))
    expect(confirm).toHaveBeenCalledWith('Start a new game? These results will be cleared.')
    expect(screen.getByText('Leaderboard')).toBeInTheDocument()
    confirm.mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'New game' }))
    expect(screen.getByText(/get ready/)).toBeInTheDocument()
    expect(screen.getByText(/Team 1 of/)).toBeInTheDocument()
  })

  it('shows not played teams when out of words', async () => {
    await open(createGame(['A', 'B'], 60, ['only'], () => 0))
    key(' ')
    key('ArrowRight')
    expect(screen.getByText('Out of words')).toBeInTheDocument()
    key(' ')
    expect(screen.getByText("Out of words — some teams didn't play")).toBeInTheDocument()
    expect(screen.getByText('not played')).toBeInTheDocument()
  })

  it('is inert while paused until Space resumes', async () => {
    let g = createGame(['A', 'B'], 60, WORDS, () => 0)
    g = gameReducer(g, { type: 'start' })
    await open(g)
    expect(screen.getByText('Paused — press Space to continue')).toBeInTheDocument()
    key('ArrowRight')
    expect(score()).toBe('0')
    key(' ')
    expect(screen.queryByText('Paused — press Space to continue')).toBeNull()
    key('ArrowRight')
    expect(score()).toBe('1')
  })

  it('warns when 10s or less remain', async () => {
    let g = createGame(['A', 'B'], 10, WORDS, () => 0)
    g = gameReducer(g, { type: 'start' })
    await open(g)
    expect(document.querySelector('.timer')).toHaveClass('warning')
    expect(document.querySelector('.timer')).toHaveTextContent('0:10')
  })
})

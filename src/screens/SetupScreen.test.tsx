import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import SetupScreen from './SetupScreen'
import { saveWords } from '../game/storage'

function setup(hasSavedGame = false) {
  const props = { hasSavedGame, onStart: vi.fn(), onResume: vi.fn(), onAbandon: vi.fn() }
  render(
    <MemoryRouter>
      <SetupScreen {...props} />
    </MemoryRouter>,
  )
  return props
}

describe('SetupScreen', () => {
  it('shows 6 team inputs by default', () => {
    setup()
    expect(screen.getAllByLabelText(/^Team name/)).toHaveLength(6)
  })

  it('disables Remove at 2 teams', async () => {
    setup()
    const user = userEvent.setup()
    for (let i = 0; i < 4; i++) await user.click(screen.getAllByRole('button', { name: /^Remove/ })[0])
    expect(screen.getAllByLabelText(/^Team name/)).toHaveLength(2)
    for (const b of screen.getAllByRole('button', { name: /^Remove/ })) expect(b).toBeDisabled()
  })

  it('clamps the timer to 15s on start', async () => {
    const props = setup()
    fireEvent.change(screen.getByLabelText(/seconds/i), { target: { value: '5' } })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Start game' }))
    expect(props.onStart).toHaveBeenCalledWith(expect.objectContaining({ durationSec: 15 }))
  })

  it('warns when there are few words', () => {
    saveWords(['a'])
    setup()
    expect(screen.getByText(/Only 1 words for 6 teams/)).toBeInTheDocument()
  })

  it('asks before discarding a saved game on start and abandon', async () => {
    const props = setup(true)
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await user.click(screen.getByRole('button', { name: 'Start game' }))
    await user.click(screen.getByRole('button', { name: 'Abandon game' }))
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(confirm).toHaveBeenCalledWith('Discard the game in progress?')
    expect(props.onStart).not.toHaveBeenCalled()
    expect(props.onAbandon).not.toHaveBeenCalled()
    confirm.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Start game' }))
    await user.click(screen.getByRole('button', { name: 'Abandon game' }))
    expect(props.onStart).toHaveBeenCalledTimes(1)
    expect(props.onAbandon).toHaveBeenCalledTimes(1)
    confirm.mockRestore()
  })

  it('does not prompt without a saved game, and makes Resume primary with one', async () => {
    const confirm = vi.spyOn(window, 'confirm')
    const props = setup(false)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Start game' }))
    expect(confirm).not.toHaveBeenCalled()
    expect(props.onStart).toHaveBeenCalled()
    confirm.mockRestore()
  })

  it('marks Resume as the primary action when a game is saved', () => {
    setup(true)
    expect(screen.getByRole('button', { name: 'Resume game' })).toHaveClass('start')
    expect(screen.getByRole('button', { name: 'Start game' })).not.toHaveClass('start')
  })

  it('shows the clamped timer value on blur', () => {
    setup()
    const input = screen.getByLabelText(/seconds/i)
    fireEvent.change(input, { target: { value: '500' } })
    fireEvent.blur(input)
    expect(input).toHaveValue(300)
  })

  it('adds the lowest unused team name and fills blank names on start', async () => {
    const props = setup()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Remove team 3' }))
    await user.click(screen.getByRole('button', { name: 'Add team' }))
    const names = screen.getAllByLabelText(/^Team name/).map((i) => (i as HTMLInputElement).value)
    expect(names).toEqual(['Team 1', 'Team 2', 'Team 4', 'Team 5', 'Team 6', 'Team 3'])
    await user.clear(screen.getByLabelText('Team name 1'))
    await user.click(screen.getByRole('button', { name: 'Start game' }))
    expect(props.onStart.mock.calls[0][0].teamNames[0]).toBe('Team 1')
  })

  it('shows resume/abandon when a saved game exists', () => {
    setup(true)
    expect(screen.getByRole('button', { name: 'Resume game' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abandon game' })).toBeInTheDocument()
  })
})

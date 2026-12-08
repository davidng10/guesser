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

  it('shows resume/abandon when a saved game exists', () => {
    setup(true)
    expect(screen.getByRole('button', { name: 'Resume game' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abandon game' })).toBeInTheDocument()
  })
})

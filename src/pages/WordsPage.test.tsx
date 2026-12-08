import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STARTER_WORDS } from '../game/starterWords'
import { loadWords } from '../game/storage'
import WordsPage from './WordsPage'

function setup() {
  render(
    <MemoryRouter>
      <WordsPage />
    </MemoryRouter>,
  )
  return screen.getByLabelText('Words, one per line') as HTMLTextAreaElement
}

afterEach(() => vi.restoreAllMocks())

describe('WordsPage', () => {
  it('normalises and saves words', async () => {
    const box = setup()
    await userEvent.clear(box)
    fireEvent.change(box, { target: { value: 'a\nA\n b \n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(loadWords()).toEqual(['a', 'b'])
    expect(box.value).toBe('a\nb')
    expect(screen.getByText('Saved 2 words')).toBeInTheDocument()
  })

  it('imports a file into the textarea without saving', async () => {
    const box = setup()
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['x\r\ny'], 'w.txt')] } })
    await waitFor(() => expect(box.value).toMatch(/^x\r?\ny$/))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(loadWords()).toEqual(['x', 'y'])
  })

  it('resets to the starter list after confirm', async () => {
    const box = setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Reset to starter list' }))
    expect(box.value).toContain(STARTER_WORDS[0])
  })

  it('exports without crashing', async () => {
    setup()
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await userEvent.click(screen.getByRole('button', { name: 'Export' }))
    expect(URL.createObjectURL).toHaveBeenCalled()
  })
})

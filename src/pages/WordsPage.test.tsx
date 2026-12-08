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

afterEach(() => {
  vi.restoreAllMocks()
})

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
    const create = vi.fn(() => 'blob:x')
    const orig = { c: URL.createObjectURL, r: URL.revokeObjectURL }
    URL.createObjectURL = create
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await userEvent.click(screen.getByRole('button', { name: 'Export' }))
    expect(create).toHaveBeenCalled()
    URL.createObjectURL = orig.c
    URL.revokeObjectURL = orig.r
  })

  it('shows an error when the file cannot be read', async () => {
    setup()
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['x'], 'w.txt')
    file.text = () => Promise.reject(new Error('nope'))
    fireEvent.change(input, { target: { files: [file] } })
    expect(await screen.findByText("Couldn't read that file")).toBeInTheDocument()
  })

  it('clears the saved status on edit and uses singular', async () => {
    const box = setup()
    fireEvent.change(box, { target: { value: 'a' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Saved 1 word')).toBeInTheDocument()
    await userEvent.type(box, 'b')
    expect(screen.queryByText('Saved 1 word')).not.toBeInTheDocument()
  })
})

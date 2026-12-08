import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link } from 'react-router'
import { normalizeWords } from '../game/normalizeWords'
import { STARTER_WORDS } from '../game/starterWords'
import { loadWords, saveWords } from '../game/storage'
import { ArrowCounterClockwise, ArrowLeft, DownloadSimple, FloppyDisk, UploadSimple } from '@phosphor-icons/react'

export default function WordsPage() {
  const [text, setText] = useState(() => loadWords().join('\n'))
  const [status, setStatus] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  function save() {
    const words = normalizeWords(text)
    saveWords(words)
    setText(words.join('\n'))
    setStatus(`Saved ${words.length} ${words.length === 1 ? 'word' : 'words'}`)
  }

  function exportWords() {
    const blob = new Blob([normalizeWords(text).join('\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'words.txt'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  async function importFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const input = e.target
    try {
      setText(await file.text())
      setStatus('')
    } catch {
      setStatus("Couldn't read that file")
    }
    input.value = ''
  }

  function reset() {
    if (window.confirm('Replace the list with the starter words?')) {
      setText(STARTER_WORDS.join('\n'))
      setStatus('')
    }
  }

  return (
    <main className="words-page">
      <h1>Words</h1>
      <p>
        <Link to="/"><ArrowLeft weight="bold" aria-hidden="true" /> Back</Link>
      </p>
      <label htmlFor="words-text">Words, one per line</label>
      <textarea
        id="words-text"
        value={text}
        rows={20}
        onChange={(e) => {
          setText(e.target.value)
          setStatus('')
        }}
      />
      <div className="words-actions">
        <button type="button" onClick={save}><FloppyDisk weight="bold" aria-hidden="true" /> Save</button>
        <button type="button" onClick={exportWords}><DownloadSimple weight="bold" aria-hidden="true" /> Export</button>
        <button type="button" onClick={() => fileRef.current?.click()}><UploadSimple weight="bold" aria-hidden="true" /> Import</button>
        <button type="button" onClick={reset}><ArrowCounterClockwise weight="bold" aria-hidden="true" /> Reset to starter list</button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,text/plain"
          hidden
          onChange={importFile}
        />
      </div>
      <p role="status">{status}</p>
    </main>
  )
}

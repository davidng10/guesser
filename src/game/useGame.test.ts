import { act, renderHook } from '@testing-library/react'
import { useGame } from './useGame'
import { loadGame } from './storage'

const words = Array.from({ length: 50 }, (_, i) => `w${i}`)
const settings = { teamNames: ['A', 'B'], durationSec: 60 }

describe('useGame', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('counts down using elapsed wall-clock time', () => {
    const { result } = renderHook(() => useGame())
    act(() => result.current.startNewGame(settings, words))
    act(() => result.current.dispatch({ type: 'start' }))
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(Math.abs(result.current.game!.remainingMs - 59000)).toBeLessThanOrEqual(200)
  })

  it('is not throttled-blind: a clock jump is counted in full', () => {
    const { result } = renderHook(() => useGame())
    act(() => result.current.startNewGame(settings, words))
    act(() => result.current.dispatch({ type: 'start' }))
    act(() => {
      vi.setSystemTime(Date.now() + 5000)
      vi.advanceTimersByTime(200)
    })
    const dropped = 60000 - result.current.game!.remainingMs
    expect(Math.abs(dropped - 5200)).toBeLessThanOrEqual(200)
  })

  it('never ticks backwards when the clock moves back', () => {
    const { result } = renderHook(() => useGame())
    act(() => result.current.startNewGame(settings, words))
    act(() => result.current.dispatch({ type: 'start' }))
    act(() => {
      vi.setSystemTime(Date.now() - 5000)
      vi.advanceTimersByTime(200)
    })
    expect(result.current.game!.remainingMs).toBeLessThanOrEqual(60000)
  })

  it('persists the game and clears it on abandon', () => {
    const { result } = renderHook(() => useGame())
    act(() => result.current.startNewGame(settings, words))
    act(() => result.current.dispatch({ type: 'start' }))
    expect(loadGame()).not.toBeNull()
    expect(loadGame()!.phase).toBe('playing')
    act(() => result.current.abandon())
    expect(result.current.game).toBeNull()
    expect(loadGame()).toBeNull()
  })
})

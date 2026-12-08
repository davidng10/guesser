# Guesser — Design

Date: 2026-12-08

## Intent

A Heads Up–style party word game run from a single laptop/TV, where a host scores each word with the keyboard instead of tilting a phone. Built for a live event of about 6 teams playing one after another. It must be simple to run on the day and must never show the same word twice within a game.

## How a turn plays

- One screen faces the team. The guesser stands with their back to it.
- Teammates read the word on screen and describe it. The guesser guesses.
- A host presses keys to score each word. The timer runs and the score shows live.
- When the timer hits 0 (or the host ends the round early), a round summary shows. Then the next team goes.
- After the last team, a final leaderboard shows.

## Goals

- Multiple teams (expected 6; support 2–12), each with a name, playing in order.
- Scoring: Correct = +1, Skip = 0. There is no "wrong" outcome.
- Countdown timer with a configurable duration.
- **No repeat words within a game.** Every word shown (correct or skipped) is used up for the rest of that game.
- `/words` route for customising the word list.
- Everything persists in `localStorage`: word list, team names, timer setting, and the in-progress game, so a page refresh doesn't lose scores.
- React + Vite, deployed to Vercel as a static site.

## Non-goals

- No backend, accounts, or sync between devices. The word list lives in the browser it was edited in.
- No emoji feature (considered and dropped: the guesser can't see the screen, so emoji clues don't fit). Emoji can still be typed into words as plain text.
- No phone tilt/motion controls, no sound requirement, no categories or decks, no multi-round tournament (each team plays one round per game).
- No automatic answer judging. The host decides.

## Anti-goals

- A host mis-press or stray key wrecking a team's round (hence undo and the double-press to end).
- A word appearing twice in one game.
- Setup friction on the day: no logins, and no configuration beyond team names and timer length.

## Constraints

- React + Vite (TypeScript), static deploy on Vercel.
- `localStorage` only. Clearing browser data wipes custom words, so Export/Import exists as a backup.

## Approaches considered

1. **Chosen — React + Vite SPA, no backend, React Router, state in `localStorage`.** Matches the stack the user asked for, fits "very simple," and has no running cost.
2. Next.js. Rejected: the user asked for Vite, and server features would go unused.
3. Add a database (e.g. Vercel KV) for shared word lists. Rejected: the user chose browser storage. The trade-off is that words edited on one device aren't available on another.
4. Hash routing (`/#/words`) to avoid a Vercel rewrite. Rejected: uglier URLs to save one config file.

## Decisions

### Keys (during a round)

| Key | Action |
|-----|--------|
| `→` (Right Arrow) | Correct, +1, next word |
| `←` (Left Arrow) | Skip, 0, next word |
| `Backspace` | Undo the last Correct/Skip: restore the previous word as current and revert the score |
| `Esc` | First press shows "End round? Press Esc again"; a second press within ~3s ends the round |

Outside a round: `Space` / `Enter` starts the team's round from the "get ready" screen and advances from the round summary. Each screen shows the key hints on screen.

*Builder's call:* the primary input is a keyboard. As a cheap extra, `PageDown` is an alias for Correct and `PageUp` for Skip, because most presentation clickers send those keys. A clicker can't undo or end a round, which is acceptable since the host is at the laptop.

Undo goes back one step at a time and can be repeated, back to the start of the round. The word that was undone returns as the current word. It is not returned to the pool.

### Word pool and no-repeat rule

- At game start, the current word list is shuffled into a deck for the whole game.
- Each word drawn is removed for the rest of the game, whether it was Correct or Skipped.
- If the deck runs out mid-round, that round ends immediately with a "Out of words" notice. *Builder's call:* the game then goes straight to the leaderboard. Teams that didn't get to play are listed as "not played" rather than given 0. The low-words warning below is what's meant to prevent this.
- The setup screen shows the word count and warns (but doesn't block) when words < teams × 15.

### Timer

- Duration is set on the setup screen (default 60s; allowed 15–300s) and persisted.
- The timer starts on the first press of Space from the "get ready" screen. It counts down visibly, with a visual warning in the last 10s.
- Key presses after the timer hits 0 are ignored. The round summary appears.
- Undo is not available after the round ends. Instead, the round summary allows corrections (below).

### Screens / flow

1. **Setup (`/`)**: team names (add/remove/rename, default "Team 1…N", default 6 teams), timer duration, word count with a low-words warning, Start Game button, and a link to `/words`. If a game is in progress, show "Resume game" and "Abandon game".
2. **Get ready**: "Team 3 — Owls, get ready". Press Space to start.
3. **Playing**: very large word centred, team name, timer, live score, key hints.
4. **Round summary**: team score, and the list of words marked ✔ correct / ⏭ skipped. *Builder's call:* clicking a word toggles it between correct and skipped, and the score updates, so a last-second mis-press can be fixed. Press Space for the next team.
5. **Leaderboard** (after the last team): teams ranked by score, ties shown as equal rank. Buttons: New game (same teams/settings) and Back to setup.

### Word editor (`/words`)

- One large textarea, one word/phrase per line.
- Save trims whitespace, drops blank lines, and removes case-insensitive duplicates. It then shows the resulting count.
- Export downloads `words.txt`. Import loads a `.txt` file into the textarea, replacing the contents (the user then saves).
- "Reset to starter list" restores the built-in list (with confirmation).
- Editing words during an in-progress game doesn't change that game's deck. Changes apply from the next new game.

### Starter list

About 150 general words/phrases at mixed difficulty (everyday objects, animals, foods, famous people, places, actions, jobs), suitable for a mixed adult crowd. Shipped as a constant in the source. Used when no custom list is saved.

### Persistence

`localStorage` keys (versioned, e.g. `guesser:v1:*`): words, settings (team names and timer), and current game (deck, current team index, per-team results, round state). The game state is saved after every action, including the in-round results, the current word, and the time remaining (saved at least once per second). *Builder's call:* after a refresh mid-round, the round resumes **paused**: same score, same current word, remaining time. The screen shows "Paused — press Space to continue". Nothing is lost or replayed.

### Deploy

`vercel.json` with a SPA rewrite of all paths to `/index.html` so `/words` loads directly.

## Left to the builder

- Visual styling (should be readable from across a room: very large word, high contrast).
- Component structure, state approach (a `useReducer` state machine is suggested), and test setup.
- The exact starter word list content.
- Whether to add optional sound effects later (not required).

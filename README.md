# Rock Paper Scissors

A modern, zero-dependency Rock Paper Scissors web game built with HTML, CSS, and vanilla JavaScript.

## Features

- **Match Modes**: Play **Endless**, **Best of 3**, or **Best of 5** matches with progress indicators and victory celebrations.
- **Opponent Modes**: Switch between **Fair CPU** (pure random) and **Smart AI** (adapts to your recent move patterns).
- **Live Arena & Animations**: Animated reveal stage with custom SVG icons, confetti bursts, and `prefers-reduced-motion` support.
- **Scoreboard & Stats**: Tracks scores, ties, win streaks, best streak, win rate, and recent round history (saved in `localStorage`).
- **Synthesized Sound Effects**: Built-in Web Audio API sound effects with a mute toggle (no external audio files).
- **Dark & Light Themes**: Toggleable theme persisted across sessions.
- **Keyboard Shortcuts**:
  - `R` / `P` / `S` — Play Rock, Paper, or Scissors
  - `Space` / `Enter` — Start a new match when a Best-of match finishes
  - `M` — Toggle sound
  - `T` — Toggle theme

## Usage

Open `index.html` directly in any modern browser, or serve the directory with any static web server.

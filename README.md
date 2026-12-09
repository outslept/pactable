# pactable

> An arcade-faithful 1980 Pac-Man engine rendered inside a React data table.

<img src="./.github/banner.png" alt="pactable: Pac-Man running inside an HTML data table">

## Vision

The goal of pactable is to run a real-time arcade game loop inside a standard 31x28 HTML data table (868 cells) without frame drops or full-table re-renders.

Instead of a `<canvas>` element or external media assets, every tile is a table cell managed by TanStack Table, every sprite is an inline SVG, and every sound is synthesized in real time.

## Features

### Engine & rendering

- **25-bit state packing** - Encodes tile type, wall flash, energizer blink, Pac-Man state, ghost state and fruit/score overlays into a single primitive integer per cell, so `useSyncExternalStore` compares snapshots by value.
- **Per-cell subscriptions** - Each of the 868 cells subscribes to its own packed integer and re-renders only when that value changes. Packed values are cached per game state, so every cell is computed once per tick.
- **Static table shell** - The outer data table mounts once with frozen row definitions and never re-renders during gameplay.
- **Phased collision detection** - Evaluates contact before the ghosts move, after the regular ghost step and after Blinky's Elroy bonus step, which prevents Pac-Man and a ghost from swapping tiles head-on.
- **Input buffering** - Queues directional inputs before intersections and executes turns on the exact tick a corridor opens.
- **Wrap-around tunnel** - Horizontal traversal across the row 14 side tunnels.
- **Pure engine** - `stepGameTick` takes a state and returns the next state plus the sounds to play, with no side effects.

### Ghost AI

- **Blinky (Shadow)** - Targets Pac-Man's exact coordinates and enters "Cruise Elroy" mode in two stages as the remaining pellets drop below the level thresholds. Scatter corner: upper right.
- **Pinky (Speedy)** - Targets 4 tiles ahead of Pac-Man, reproducing the original ROM hex-addition overflow that offsets the target 4 tiles up and 4 tiles left when Pac-Man faces up. Scatter corner: upper left.
- **Inky (Bashful)** - Computes an intermediate pivot 2 tiles ahead of Pac-Man (including the upward overflow) and doubles the vector from Blinky's position through that pivot. Scatter corner: lower right.
- **Clyde (Pokey)** - Chases Pac-Man when 8 or more tiles away and retreats to the lower-left corner when closer.
- **Canonical intersection rules** - Enforces deterministic direction priority (`UP > LEFT > DOWN > RIGHT`) and blocks upward turns at the 4 canonical maze intersections.
- **Wave clock** - Scatter and chase waves advance on their own clock, which stands still while the ghosts are frightened.

### Audio & visuals

- **Custom Fourier waveforms** - Uses `PeriodicWave` harmonic arrays to replicate the hollow and lead timbres of the arcade sound chip.
- **Two-voice intro score** - Synthesizes synchronized lead and bass channels for the start melody and level-clear fanfare.
- **Dynamic wall auto-tiling** - Computes outer borders, convex corners, and concave inner corners from cardinal and diagonal neighbor states.
- **Score popups & overlays** - In-cell rendering for bonus fruits, compounding ghost combo scores (200 to 1600), and arcade status banners.

### Touch & layout

- **Swipe gestures** - Drag a finger across the maze to steer. A single drag can chain several turns.
- **On-screen D-pad** - Shown on touch devices, beside the maze in landscape and below it in portrait.

### Accessibility

- **Labelled maze** - The grid is exposed as a single image with a label and a text summary of the current game state.
- **Status announcer** - A live region announces game events such as lives lost, level clears and game over.
- **Reduced motion** - Energizer blinking is disabled under `prefers-reduced-motion`.
- **Zoom stays on** - Pinch zoom is not disabled.

## Level specifications

| Level | Bonus Fruit | Fruit Points | Frightened Duration | Elroy Threshold | Tick Interval |
| :---: | :---------: | :----------: | :-----------------: | :-------------: | :-----------: |
|   1   |   Cherry    |     100      |        ~5.9s        |   <= 20 dots    |     165ms     |
|   2   | Strawberry  |     300      |        ~4.4s        |   <= 30 dots    |     148ms     |
|   3   |    Peach    |     500      |        ~3.6s        |   <= 40 dots    |     148ms     |
|   4   |    Peach    |     500      |        ~2.7s        |   <= 40 dots    |     148ms     |
|   5   |    Apple    |     700      |        ~1.6s        |   <= 40 dots    |     132ms     |

Frightened duration is the number of frightened ticks (36, 30, 24, 18, 12) times the tick interval.

## Controls

| Input                  | Action                                 |
| ---------------------- | -------------------------------------- |
| `Arrow Keys` / `WASD`  | Buffer next movement direction         |
| `Space` / `P`          | Pause or resume game                   |
| `Enter`                | Restart after game over or a win       |
| Swipe on the maze      | Buffer next movement direction (touch) |
| On-screen D-pad        | Buffer next movement direction (touch) |
| `L1`-`L5` DIP switches | Jump to level while preserving score   |
| Cabinet buttons        | Toggle pause, reset 1UP, or mute audio |

The game pauses automatically when the tab is hidden.

## Development

```sh
pnpm install
pnpm dev
```

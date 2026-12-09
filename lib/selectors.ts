import type { GameState } from "./types"

/**
 * Module-level selectors keep a stable identity across renders and return
 * primitives (or the state object itself), so `useGameSelector` only
 * re-renders a component when the selected value actually changes.
 */
export const selectGameState = (state: GameState): GameState => state
export const selectScore = (state: GameState) => state.score
export const selectHighScore = (state: GameState) => state.highScore
export const selectCurrentLevel = (state: GameState) => state.level
export const selectLives = (state: GameState) => state.lives
export const selectStatus = (state: GameState) => state.status

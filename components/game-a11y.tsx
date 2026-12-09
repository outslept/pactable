import { useGameSelector } from "@/hooks/use-pacman-game"
import { MAX_LEVEL } from "@/lib/constants"
import type { PacmanStore } from "@/lib/pacman-store"
import type { GameState, GameStatus } from "@/lib/types"

export const GAME_SUMMARY_ID = "game-summary"

type StatusContext = Pick<GameState, "level" | "score">

/** Spoken once per status change. Empty strings keep the live region quiet during normal play. */
const STATUS_MESSAGES: Record<GameStatus, (context: StatusContext) => string> =
  {
    READY: ({ level }) => `Level ${level}. Ready!`,
    PLAYING: () => "",
    GHOST_EATEN: () => "",
    DYING: () => "Pac-Man was caught.",
    LEVEL_CLEAR: ({ level }) => `Level ${level} clear.`,
    WON: ({ score }) => `All ${MAX_LEVEL} levels clear. Final score ${score}.`,
    GAME_OVER: ({ score }) => `Game over. Final score ${score}.`,
    PAUSED: () => "Paused.",
  }

const selectAnnouncement = (state: GameState): string =>
  STATUS_MESSAGES[state.status](state)

const selectSummary = ({ level, score, lives }: GameState): string =>
  `Level ${level}. Score ${score}. Lives ${lives}.`

/** Visually hidden live region announcing phase changes, never per-tick updates. */
export function GameAnnouncer({ store }: { readonly store: PacmanStore }) {
  const message = useGameSelector(store, selectAnnouncement)
  return (
    <div role="status" aria-atomic="true" className="sr-only">
      {message}
    </div>
  )
}

/** Hidden description of the board, referenced by the maze wrapper via aria-describedby. */
export function GameSummary({ store }: { readonly store: PacmanStore }) {
  const summary = useGameSelector(store, selectSummary)
  return (
    <p id={GAME_SUMMARY_ID} className="sr-only">
      {summary}
    </p>
  )
}

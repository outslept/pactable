import { MAX_LEVEL } from "@/lib/constants"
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
    WON: ({ score }) =>
      `All ${MAX_LEVEL} levels clear. Final score ${score}.`,
    GAME_OVER: ({ score }) => `Game over. Final score ${score}.`,
    PAUSED: () => "Paused.",
  }

interface GameA11yProps {
  readonly status: GameStatus
  readonly level: GameState["level"]
  readonly score: number
}

/** Visually hidden live region announcing phase changes, never per-tick updates. */
export function GameAnnouncer({ status, level, score }: GameA11yProps) {
  return (
    <div role="status" aria-atomic="true" className="sr-only">
      {STATUS_MESSAGES[status]({ level, score })}
    </div>
  )
}

/** Hidden description of the board, referenced by the maze wrapper via aria-describedby. */
export function GameSummary({
  level,
  score,
  lives,
}: Omit<GameA11yProps, "status"> & { readonly lives: number }) {
  return (
    <p id={GAME_SUMMARY_ID} className="sr-only">
      Level {level}. Score {score}. Lives {lives}.
    </p>
  )
}

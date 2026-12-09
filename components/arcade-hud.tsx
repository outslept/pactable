import { arcadeFont } from "@/app/fonts"
import { useGameSelector } from "@/hooks/use-pacman-game"
import { LEVEL_SPECS, LEVELS, MAX_LEVEL } from "@/lib/constants"
import type { PacmanStore } from "@/lib/pacman-store"
import {
  selectCurrentLevel,
  selectHighScore,
  selectLives,
  selectScore,
  selectStatus,
} from "@/lib/selectors"

import { FruitSprite, PacmanSprite } from "./sprites"

interface HudProps {
  readonly store: PacmanStore
}

export function ArcadeTopHud({ store }: HudProps) {
  const score = useGameSelector(store, selectScore)
  const highScore = useGameSelector(store, selectHighScore)
  const level = useGameSelector(store, selectCurrentLevel)

  return (
    <div
      className={`${arcadeFont.className} w-full max-w-140 grid grid-cols-3 text-white text-sm tracking-wider mb-1.5 leading-tight`}
    >
      <div className="flex flex-col items-center">
        <span className="text-[10px] text-[#ffb8ae]">1UP (L{level})</span>
        <span className="text-[#ffff00]">{score || "00"}</span>
      </div>
      <div className="flex flex-col items-center whitespace-nowrap">
        <span className="text-[10px] text-[#ff0000]">HIGH SCORE</span>
        <span>{highScore || "00"}</span>
      </div>
    </div>
  )
}

export function ArcadeBottomHud({ store }: HudProps) {
  const lives = useGameSelector(store, selectLives)
  const level = useGameSelector(store, selectCurrentLevel)
  const levelProgression = LEVELS.filter((lvl) => lvl <= level)

  return (
    <div className="w-full max-w-140 flex items-center justify-between px-3 mt-1.5 h-6">
      <div className="flex items-center gap-2">
        {Array.from({ length: Math.max(0, lives - 1) }).map((_, i) => (
          <PacmanSprite key={i} dir="LEFT" frame={1} size="hud" />
        ))}
      </div>
      <div className="flex items-center gap-1.5 flex-row-reverse">
        {levelProgression.map((lvl) => (
          <FruitSprite key={lvl} fruit={LEVEL_SPECS[lvl].fruit} size="hud" />
        ))}
      </div>
    </div>
  )
}

export function ArcadeStatusOverlay({ store }: HudProps) {
  const status = useGameSelector(store, selectStatus)
  const level = useGameSelector(store, selectCurrentLevel)

  if (
    status === "PLAYING" ||
    status === "LEVEL_CLEAR" ||
    status === "GHOST_EATEN" ||
    status === "DYING"
  ) {
    return null
  }

  if (status === "READY" || status === "GAME_OVER") {
    return (
      <div
        aria-hidden="true"
        className={`${arcadeFont.className} absolute left-1/2 top-[56.2%] -translate-x-1/2 -translate-y-1/2 pointer-events-none z-40`}
      >
        {status === "READY" ? (
          <span className="text-[#ffff00] text-xs tracking-[0.2em] bg-black px-1">
            READY!
          </span>
        ) : (
          <span className="text-[#ff0000] text-xs tracking-[0.15em] bg-black px-1">
            GAME OVER
          </span>
        )}
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`${arcadeFont.className} absolute inset-0 flex items-center justify-center pointer-events-none z-40`}
    >
      <div className="bg-black/95 border-2 border-[#2121ff] px-4 py-2.5 text-center shadow-[0_0_20px_rgba(33,33,255,0.5)]">
        {status === "WON" && (
          <span className="text-[#ffff00] text-xs">
            ALL {MAX_LEVEL} LEVELS CLEAR!
          </span>
        )}
        {status === "PAUSED" && (
          <span className="text-[#ffff00] text-xs">LEVEL {level} PAUSED</span>
        )}
      </div>
    </div>
  )
}

"use client"

import * as React from "react"

import { usePacmanGame } from "@/hooks/use-pacman-game"
import { COLS, ROWS } from "@/lib/constants"
import type { MazeRow } from "@/lib/types"

import { AiInspector } from "./ai-inspector"
import {
  ArcadeBottomHud,
  ArcadeStatusOverlay,
  ArcadeTopHud,
} from "./arcade-hud"
import { createPacmanColumns } from "./columns"
import { PacmanDataTable } from "./data-table"
import { GAME_SUMMARY_ID, GameAnnouncer, GameSummary } from "./game-a11y"

const STATIC_MAZE_DATA: MazeRow[] = Array.from(
  { length: ROWS },
  (_, rowIndex) => ({
    rowIndex,
    cells: Array.from({ length: COLS }, () => 0),
  })
)

export function PacmanGame() {
  const {
    store,
    soundEnabled,
    toggleSound,
    togglePause,
    restartGame,
    selectLevel,
  } = usePacmanGame()

  const columns = React.useMemo(() => createPacmanColumns(store), [store])

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-black text-white flex flex-col lg:flex-row items-center justify-center gap-6 px-3 py-2 select-none">
      <main className="bg-black flex flex-col items-center shrink-0">
        <h1 className="sr-only">pactable: Pac-Man in a data table</h1>
        <ArcadeTopHud store={store} />
        <div className="relative bg-black">
          <div
            role="img"
            aria-label="Pac-Man maze"
            aria-describedby={GAME_SUMMARY_ID}
          >
            <PacmanDataTable columns={columns} data={STATIC_MAZE_DATA} />
          </div>
          <ArcadeStatusOverlay store={store} />
        </div>
        <ArcadeBottomHud store={store} />
        <GameSummary store={store} />
        <GameAnnouncer store={store} />
      </main>

      <AiInspector
        store={store}
        soundEnabled={soundEnabled}
        onSelectLevel={selectLevel}
        onTogglePause={togglePause}
        onRestart={restartGame}
        onToggleSound={toggleSound}
      />
    </div>
  )
}

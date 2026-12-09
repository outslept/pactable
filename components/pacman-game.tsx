"use client"
import * as React from "react"
import { usePacmanGame } from "@/hooks/use-pacman-game"
import { useSwipeDirection } from "@/hooks/use-swipe-direction"
import { ROWS } from "@/lib/constants"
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
import { TouchControls } from "./touch-controls"

const MAZE_ROWS: MazeRow[] = Array.from({ length: ROWS }, (_, rowIndex) => ({
  rowIndex,
}))

export function PacmanGame() {
  const {
    store,
    soundEnabled,
    toggleSound,
    togglePause,
    queueDirection,
    restartGame,
    selectLevel,
  } = usePacmanGame()
  const swipeHandlers = useSwipeDirection(queueDirection)
  const columns = React.useMemo(() => createPacmanColumns(store), [store])

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-black text-white flex flex-col lg:flex-row items-center justify-center gap-6 px-3 py-2 select-none">
      <main className="bg-black flex flex-col items-center shrink-0">
        <h1 className="sr-only">pactable: Pac-Man in a data table</h1>
        <ArcadeTopHud store={store} />
        <div className="relative bg-black touch-none" {...swipeHandlers}>
          <div
            role="img"
            aria-label="Pac-Man maze"
            aria-describedby={GAME_SUMMARY_ID}
          >
            <PacmanDataTable columns={columns} data={MAZE_ROWS} />
          </div>
          <ArcadeStatusOverlay store={store} />
        </div>
        <ArcadeBottomHud store={store} />
        <TouchControls onDirection={queueDirection} />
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

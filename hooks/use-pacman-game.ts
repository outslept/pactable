"use client"

import * as React from "react"
import { packCellState } from "../lib/cell-packing"
import { LEVEL_SPECS } from "../lib/constants"
import { PacmanStore } from "../lib/pacman-store"
import { arcadeSound } from "../lib/sound"
import { type Direction, type LevelNumber } from "../lib/types"

const KEY_TO_DIRECTION: Readonly<Record<string, Direction>> = {
  ArrowUp: "UP",
  KeyW: "UP",
  ArrowLeft: "LEFT",
  KeyA: "LEFT",
  ArrowDown: "DOWN",
  KeyS: "DOWN",
  ArrowRight: "RIGHT",
  KeyD: "RIGHT",
}

const INTERACTIVE_SELECTOR =
  "button, a[href], input, select, textarea, [role='button']"

function isInteractiveTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null
  )
}

export function useCellPackedState(
  store: PacmanStore,
  r: number,
  c: number
): number {
  const getSnapshot = React.useCallback(
    () => packCellState(store.getState(), r, c, store.wallVersion),
    [store, r, c]
  )
  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot)
}

export function usePacmanGame() {
  const [store] = React.useState(() => new PacmanStore())
  const [soundEnabled, setSoundEnabled] = React.useState(true)

  const game = React.useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getState
  )

  const togglePause = React.useCallback(() => store.togglePause(), [store])

  const restartGame = React.useCallback(() => {
    store.restart()
    arcadeSound.playEvents([{ type: "START_MELODY" }])
  }, [store])

  const selectLevel = React.useCallback(
    (level: LevelNumber) => {
      store.selectLevel(level)
      arcadeSound.playEvents([{ type: "START_MELODY" }])
    },
    [store]
  )

  const toggleSound = React.useCallback(() => {
    setSoundEnabled((prev) => !prev)
  }, [])

  React.useEffect(() => {
    arcadeSound.setEnabled(soundEnabled)
  }, [soundEnabled])

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (e.code === "Space" || e.code === "KeyP") {
        if (e.code === "Space" && isInteractiveTarget(e.target)) return
        e.preventDefault()
        if (!e.repeat) store.togglePause()
        return
      }

      if (e.code === "Enter") {
        const { status } = store.getState()
        const isFinished = status === "GAME_OVER" || status === "WON"
        if (!isFinished || isInteractiveTarget(e.target)) return
        e.preventDefault()
        restartGame()
        return
      }

      const nextDir = KEY_TO_DIRECTION[e.code]
      if (nextDir) {
        e.preventDefault()
        store.queueDirection(nextDir)
      }
    }

    const handleVisibilityChange = () => {
      if (document.hidden) store.pause()
    }

    window.addEventListener("keydown", handleKeyDown)
    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [store, restartGame])

  const currentTickMs = LEVEL_SPECS[game.level].tickMs
  React.useEffect(() => {
    const timer = setInterval(() => {
      const sounds = store.advanceTick()
      if (sounds.length > 0) arcadeSound.playEvents(sounds)
    }, currentTickMs)
    return () => clearInterval(timer)
  }, [store, currentTickMs])

  return {
    store,
    game,
    soundEnabled,
    toggleSound,
    togglePause,
    restartGame,
    selectLevel,
  }
}

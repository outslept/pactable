"use client"

import { useCallback, useEffect, useState, useSyncExternalStore } from "react"

import { packCellState } from "@/lib/cell-packing"
import { LEVEL_SPECS } from "@/lib/constants"
import { PacmanStore } from "@/lib/pacman-store"
import { selectCurrentLevel } from "@/lib/selectors"
import { arcadeSound } from "@/lib/sound"
import type { Direction, GameState, LevelNumber } from "@/lib/types"

/** A `Map` rather than an object: unknown `KeyboardEvent.code` values must miss, not hit the prototype. */
const KEY_TO_DIRECTION = new Map<string, Direction>([
  ["ArrowUp", "UP"],
  ["KeyW", "UP"],
  ["ArrowLeft", "LEFT"],
  ["KeyA", "LEFT"],
  ["ArrowDown", "DOWN"],
  ["KeyS", "DOWN"],
  ["ArrowRight", "RIGHT"],
  ["KeyD", "RIGHT"],
])

const INTERACTIVE_SELECTOR = "button, a[href], input, select, textarea, [role='button']"

function isInteractiveTarget(target: EventTarget | null): boolean {
  // The key listener sits on this document's `window`, so its targets always
  // come from the same realm and `instanceof` cannot give a false negative.
  // oxlint-disable-next-line @nkzw/no-instanceof
  return target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null
}

/**
 * Subscribes to a slice of the game state. The selector must return a
 * primitive or an object that already lives in the state: building a fresh
 * object on every call makes the snapshot change on each read and loops forever.
 */
export function useGameSelector<T>(store: PacmanStore, selector: (state: GameState) => T): T {
  const getSnapshot = useCallback(() => selector(store.getState()), [store, selector])

  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot)
}

export function useCellPackedState(store: PacmanStore, r: number, c: number): number {
  const getSnapshot = useCallback(() => packCellState(store.getState(), r, c), [store, r, c])

  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot)
}

export function usePacmanGame() {
  const [store] = useState(() => new PacmanStore())
  const [soundEnabled, setSoundEnabled] = useState(true)
  const level = useGameSelector(store, selectCurrentLevel)

  const togglePause = useCallback(() => store.togglePause(), [store])

  const queueDirection = useCallback(
    (direction: Direction) => store.queueDirection(direction),
    [store]
  )

  const restartGame = useCallback(() => {
    store.restart()
    arcadeSound.playEvents([{ type: "START_MELODY" }])
  }, [store])

  const selectLevel = useCallback(
    (nextLevel: LevelNumber) => {
      store.selectLevel(nextLevel)
      arcadeSound.playEvents([{ type: "START_MELODY" }])
    },
    [store]
  )

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev)
  }, [])

  useEffect(() => {
    arcadeSound.setEnabled(soundEnabled)
  }, [soundEnabled])

  useEffect(() => arcadeSound.listenForUnlock(), [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return
      }

      if (e.code === "Space" || e.code === "KeyP") {
        if (e.code === "Space" && isInteractiveTarget(e.target)) {
          return
        }

        e.preventDefault()

        if (!e.repeat) {
          store.togglePause()
        }

        return
      }

      if (e.code === "Enter") {
        const { status } = store.getState()
        const isFinished = status === "GAME_OVER" || status === "WON"

        if (!isFinished || isInteractiveTarget(e.target)) {
          return
        }

        e.preventDefault()
        restartGame()

        return
      }

      const nextDir = KEY_TO_DIRECTION.get(e.code)

      if (nextDir) {
        e.preventDefault()
        store.queueDirection(nextDir)
      }
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        store.pause()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [store, restartGame])

  const currentTickMs = LEVEL_SPECS[level].tickMs

  useEffect(() => {
    const timer = setInterval(() => {
      const sounds = store.advanceTick()

      if (sounds.length > 0) {
        arcadeSound.playEvents(sounds)
      }
    }, currentTickMs)

    return () => clearInterval(timer)
  }, [store, currentTickMs])

  return {
    store,
    soundEnabled,
    toggleSound,
    togglePause,
    queueDirection,
    restartGame,
    selectLevel,
  }
}

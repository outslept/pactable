import { createLevelState, stepGameTick } from "./engine"
import type {
  Direction,
  GameState,
  GameStatus,
  LevelNumber,
  SoundEvent,
} from "./types"

const INITIAL_LIVES = 3

export class PacmanStore {
  private state: GameState
  private listeners = new Set<() => void>()
  private pausedFrom: GameStatus | null = null
  private wallVer = 0

  constructor() {
    this.state = createLevelState(1, 0, 0, INITIAL_LIVES)
  }

  get wallVersion(): number {
    return this.wallVer
  }

  getState = (): GameState => this.state

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  advanceTick(): readonly SoundEvent[] {
    const result = stepGameTick(this.state)
    if (result.didResetBoard) this.wallVer++
    this.commit(result.state)
    return result.sounds
  }

  queueDirection(dir: Direction) {
    const { pacman } = this.state
    if (pacman.nextDir === dir) return
    this.commit({ ...this.state, pacman: { ...pacman, nextDir: dir } })
  }

  pause() {
    const { status } = this.state
    if (status !== "PLAYING" && status !== "READY") return
    this.pausedFrom = status
    this.commit({ ...this.state, status: "PAUSED" })
  }

  togglePause() {
    if (this.state.status === "PAUSED") {
      const resumeTo = this.pausedFrom ?? "PLAYING"
      this.pausedFrom = null
      this.commit({ ...this.state, status: resumeTo })
      return
    }
    this.pause()
  }

  restart() {
    this.pausedFrom = null
    this.wallVer++
    this.commit(
      createLevelState(1, 0, this.state.highScore, INITIAL_LIVES)
    )
  }

  selectLevel(level: LevelNumber) {
    this.pausedFrom = null
    this.wallVer++
    this.commit(
      createLevelState(
        level,
        this.state.score,
        this.state.highScore,
        INITIAL_LIVES
      )
    )
  }

  private commit(next: GameState) {
    if (next === this.state) return
    this.state = next
    this.listeners.forEach((listener) => listener())
  }
}

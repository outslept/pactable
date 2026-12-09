export type Direction = "UP" | "LEFT" | "DOWN" | "RIGHT"
export type GhostId = "blinky" | "pinky" | "inky" | "clyde"
export type GhostMode = "SCATTER" | "CHASE"
export type GhostState = "NORMAL" | "FRIGHTENED" | "EATEN"
export type GameStatus =
  | "READY"
  | "PLAYING"
  | "GHOST_EATEN"
  | "DYING"
  | "PAUSED"
  | "LEVEL_CLEAR"
  | "WON"
  | "GAME_OVER"
export type LevelNumber = 1 | 2 | 3 | 4 | 5
export type FruitType = "cherry" | "strawberry" | "peach" | "apple"
export type GhostScoreValue = 200 | 400 | 800 | 1600
export type FruitScoreValue = 100 | 300 | 500 | 700
export type ScorePopupValue = GhostScoreValue | FruitScoreValue
export type SoundEvent =
  | { readonly type: "START_MELODY" }
  | { readonly type: "WAKA"; readonly phase: 0 | 1 }
  | { readonly type: "EAT_ENERGIZER" }
  | { readonly type: "EAT_GHOST" }
  | { readonly type: "EAT_FRUIT" }
  | { readonly type: "PACMAN_DEATH" }
  | { readonly type: "LEVEL_CLEAR" }
  | { readonly type: "SIREN"; readonly frightened: boolean; readonly tick: number }
export interface ScatterWave {
  readonly start: number
  readonly end: number
}
export interface LevelSpec {
  readonly level: LevelNumber
  readonly fruit: FruitType
  readonly fruitPoints: FruitScoreValue
  readonly frightenedTicks: number
  readonly elroy1Dots: number
  readonly elroy2Dots: number
  readonly tickMs: number
  readonly releaseTicks: Readonly<Record<GhostId, number>>
  readonly scatterWaves: ReadonlyArray<ScatterWave>
}
export interface BonusFruitState {
  readonly active: boolean
  readonly timer: number
  readonly scorePopup: FruitScoreValue | null
  readonly popupTimer: number
}
/** Popup shown over the cell where a ghost was eaten; it lives as long as the freeze. */
export interface GhostPopupState {
  readonly r: number
  readonly c: number
  readonly points: GhostScoreValue
}
/**
 * Simulation state of one ghost. Static presentation data (display name,
 * color) lives in `GHOST_META`, keyed by `id`, so it is not copied per tick.
 */
export interface Ghost {
  readonly id: GhostId
  readonly r: number
  readonly c: number
  readonly dir: Direction
  readonly targetR: number
  readonly targetC: number
  readonly state: GhostState
  readonly releaseTick: number
}
export interface PacmanEntity {
  readonly r: number
  readonly c: number
  readonly dir: Direction
  readonly nextDir: Direction
  /** 0..2 is the chew cycle; 3..7 is the death animation. */
  readonly frame: number
}
export interface GameState {
  readonly level: LevelNumber
  readonly board: ReadonlyArray<ReadonlyArray<number>>
  readonly pacman: PacmanEntity
  readonly ghosts: ReadonlyArray<Ghost>
  readonly bonusFruit: BonusFruitState
  readonly ghostPopup: GhostPopupState | null
  readonly score: number
  readonly highScore: number
  readonly lives: number
  readonly dotsLeft: number
  readonly dotsEaten: number
  readonly tick: number
  /**
   * Wave clock. Unlike `tick` it stands still while ghosts are frightened,
   * so energizers do not eat into the scatter/chase schedule.
   */
  readonly waveTick: number
  readonly frightenedTimer: number
  readonly ghostCombo: number
  readonly globalMode: GhostMode
  readonly statusTimer: number
  readonly status: GameStatus
}
export interface EngineStepResult {
  readonly state: GameState
  readonly sounds: ReadonlyArray<SoundEvent>
}
export interface MazeRow {
  readonly rowIndex: number
}
export interface TilePosition {
  readonly r: number
  readonly c: number
}
/** Everything a ghost sprite needs to draw itself. */
export interface GhostAppearance {
  readonly state: GhostState
  readonly color: string
  readonly dir: Direction
}
/** Which animation a Pac-Man sprite plays and how far along it is. */
export type PacmanFrame =
  | { readonly kind: "chew"; readonly step: number }
  | { readonly kind: "death"; readonly step: number }
export interface PacmanAppearance {
  readonly dir: Direction
  readonly frame: PacmanFrame
}

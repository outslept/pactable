import { COLOR } from "./palette"
import type {
  BonusFruitState,
  Direction,
  GhostId,
  GhostScoreValue,
  LevelNumber,
  LevelSpec,
  PacmanEntity,
  TilePosition,
} from "./types"

export const ROWS = 31
export const COLS = 28

export const FRUIT_SPAWN_ROW = 17
export const FRUIT_SPAWN_COL = 13

export const READY_TICKS = 14
export const GHOST_FREEZE_TICKS = 5
export const DEATH_ANIM_TICKS = 10
export const LEVEL_CLEAR_TICKS = 12

export const LEVEL_SPECS: Readonly<Record<LevelNumber, LevelSpec>> = {
  1: {
    level: 1,
    fruit: "cherry",
    fruitPoints: 100,
    frightenedTicks: 36,
    elroy1Dots: 20,
    elroy2Dots: 10,
    tickMs: 165,
    releaseTicks: { blinky: 0, pinky: 4, inky: 18, clyde: 36 },
    scatterWaves: [
      { start: 0, end: 42 },
      { start: 162, end: 204 },
      { start: 324, end: 354 },
      { start: 474, end: 504 },
    ],
  },
  2: {
    level: 2,
    fruit: "strawberry",
    fruitPoints: 300,
    frightenedTicks: 30,
    elroy1Dots: 30,
    elroy2Dots: 15,
    tickMs: 148,
    releaseTicks: { blinky: 0, pinky: 2, inky: 8, clyde: 20 },
    scatterWaves: [
      { start: 0, end: 42 },
      { start: 162, end: 204 },
      { start: 324, end: 354 },
    ],
  },
  3: {
    level: 3,
    fruit: "peach",
    fruitPoints: 500,
    frightenedTicks: 24,
    elroy1Dots: 40,
    elroy2Dots: 20,
    tickMs: 148,
    releaseTicks: { blinky: 0, pinky: 2, inky: 4, clyde: 8 },
    scatterWaves: [
      { start: 0, end: 42 },
      { start: 162, end: 204 },
      { start: 324, end: 354 },
    ],
  },
  4: {
    level: 4,
    fruit: "peach",
    fruitPoints: 500,
    frightenedTicks: 18,
    elroy1Dots: 40,
    elroy2Dots: 20,
    tickMs: 148,
    releaseTicks: { blinky: 0, pinky: 2, inky: 4, clyde: 6 },
    scatterWaves: [
      { start: 0, end: 42 },
      { start: 162, end: 204 },
      { start: 324, end: 354 },
    ],
  },
  5: {
    level: 5,
    fruit: "apple",
    fruitPoints: 700,
    frightenedTicks: 12,
    elroy1Dots: 40,
    elroy2Dots: 20,
    tickMs: 132,
    releaseTicks: { blinky: 0, pinky: 1, inky: 3, clyde: 5 },
    scatterWaves: [
      { start: 0, end: 30 },
      { start: 150, end: 180 },
      { start: 300, end: 330 },
    ],
  },
}

export const OG_MAZE_TEMPLATE: ReadonlyArray<string> = [
  "1111111111111111111111111111",
  "1222222222222112222222222221",
  "1211112111112112111112111121",
  "1311112111112112111112111131",
  "1211112111112112111112111121",
  "1222222222222222222222222221",
  "1211112112111111112112111121",
  "1211112112111111112112111121",
  "1222222112222112222112222221",
  "1111112111110110111112111111",
  "9999912111110110111112199999",
  "9999912110000000000112199999",
  "9999912110111441110112199999",
  "1111112110155555510112111111",
  "0000002000155555510002000000",
  "1111112110155555510112111111",
  "9999912110111111110112199999",
  "9999912110000000000112199999",
  "9999912110111111110112199999",
  "1111112110111111110112111111",
  "1222222222222112222222222221",
  "1211112111112112111112111121",
  "1211112111112112111112111121",
  "1322112222222002222222112231",
  "1112112112111111112112112111",
  "1112112112111111112112112111",
  "1222222112222112222112222221",
  "1211111111112112111111111121",
  "1211111111112112111111111121",
  "1222222222222222222222222221",
  "1111111111111111111111111111",
]

export const DIR_PRIORITY: ReadonlyArray<Direction> = ["UP", "LEFT", "DOWN", "RIGHT"]

export const DIRS: Readonly<
  Record<Direction, { readonly dr: number; readonly dc: number; readonly opposite: Direction }>
> = {
  UP: { dr: -1, dc: 0, opposite: "DOWN" },
  LEFT: { dr: 0, dc: -1, opposite: "RIGHT" },
  DOWN: { dr: 1, dc: 0, opposite: "UP" },
  RIGHT: { dr: 0, dc: 1, opposite: "LEFT" },
}

/** Maze tile codes used by `OG_MAZE_TEMPLATE` and `GameState.board`. */
export const TILE = {
  EMPTY: 0,
  WALL: 1,
  DOT: 2,
  ENERGIZER: 3,
  DOOR: 4,
  HOUSE: 5,
  VOID: 9,
} as const

export const INITIAL_LIVES = 3
export const LEVELS: ReadonlyArray<LevelNumber> = [1, 2, 3, 4, 5]
export const MAX_LEVEL = 5 satisfies LevelNumber

/** Row of the wrap-around tunnel; the only row where entities may leave the grid horizontally. */
export const TUNNEL_ROW = 14

export const INITIAL_PACMAN: PacmanEntity = {
  r: 23,
  c: 13,
  dir: "LEFT",
  nextDir: "LEFT",
  frame: 2,
}

export const INITIAL_BONUS_FRUIT: BonusFruitState = {
  active: false,
  timer: 0,
  scorePopup: null,
  popupTimer: 0,
}

/** Pac-Man sprite frames: 0..2 is the chew cycle, 3..7 is the death animation. */
export const PACMAN_CHEW_FRAMES = 3
export const PACMAN_DEATH_FIRST_FRAME = 3
export const PACMAN_DEATH_FRAME_COUNT = 5

/** Cumulative dots eaten at which the bonus fruit appears. */
export const FRUIT_SPAWN_DOTS: ReadonlyArray<number> = [70, 170]
export const FRUIT_LIFETIME_TICKS = 58
export const FRUIT_POPUP_TICKS = 14

/** Points for the 1st..4th ghost eaten under a single energizer. */
export const GHOST_COMBO_SCORES = [
  200, 400, 800, 1600,
] as const satisfies ReadonlyArray<GhostScoreValue>

/** Frightened ghosts flash white on even ticks once the timer drops to this value. */
export const FRIGHT_FLASH_THRESHOLD = 10

/** Frightened ghosts skip every Nth tick, which yields 2/3 of normal speed. */
export const FRIGHT_SKIP_PERIOD = 3

/** Clyde retreats to his scatter corner when closer to Pac-Man than 8 tiles (squared). */
export const CLYDE_SHYNESS_RADIUS_SQ = 8 * 8

export const GHOST_HOUSE_BOUNDS = { top: 12, bottom: 15, left: 11, right: 16 } as const

/** Tile eaten ghosts return to; reaching it revives the ghost. */
export const GHOST_HOUSE_CENTER: TilePosition = { r: 14, c: 13 }

/** Tile above the pen door that ghosts leaving the house head for. */
export const GHOST_HOUSE_EXIT: TilePosition = { r: 11, c: 13 }

/** NORMAL ghosts may not turn UP on these rows at these columns (arcade intersection rule). */
export const NO_UPWARD_TURN_ROWS: ReadonlyArray<number> = [11, 23]
export const NO_UPWARD_TURN_COLS: ReadonlyArray<number> = [12, 15]

interface GhostMeta {
  readonly name: string
  /** CSS color value, a `var(--color-*)` reference so sprites follow the theme. */
  readonly color: string
  /** Fixed SCATTER target; it lies outside the playable grid, as in the arcade. */
  readonly scatterTarget: TilePosition
  readonly spawn: TilePosition & { readonly dir: Direction }
}

/** Single source of truth for per-ghost constants. The order of `GHOST_IDS` defines packed ghost codes. */
export const GHOST_IDS: ReadonlyArray<GhostId> = ["blinky", "pinky", "inky", "clyde"]

export const GHOST_META: Readonly<Record<GhostId, GhostMeta>> = {
  blinky: {
    name: "Blinky",
    color: COLOR.blinky,
    scatterTarget: { r: -3, c: 25 },
    spawn: { r: 11, c: 13, dir: "LEFT" },
  },
  pinky: {
    name: "Pinky",
    color: COLOR.pinky,
    scatterTarget: { r: -3, c: 2 },
    spawn: { r: 14, c: 13, dir: "DOWN" },
  },
  inky: {
    name: "Inky",
    color: COLOR.inky,
    scatterTarget: { r: 31, c: 27 },
    spawn: { r: 14, c: 11, dir: "UP" },
  },
  clyde: {
    name: "Clyde",
    color: COLOR.clyde,
    scatterTarget: { r: 31, c: 0 },
    spawn: { r: 14, c: 15, dir: "UP" },
  },
}

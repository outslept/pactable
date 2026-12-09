import {
  COLS,
  FRUIT_SPAWN_COL,
  FRUIT_SPAWN_ROW,
  GHOST_IDS,
  GHOST_META,
  LEVEL_SPECS,
  PACMAN_DEATH_FIRST_FRAME,
  PACMAN_DEATH_FRAME_COUNT,
  ROWS,
  TILE,
} from "./constants"
import { isFrightFlashing } from "./ghost-ai"
import type {
  Direction,
  FruitType,
  GameState,
  GameStatus,
  GhostAppearance,
  GhostId,
  GhostState,
  PacmanAppearance,
  PacmanFrame,
  ScorePopupValue,
  TilePosition,
} from "./types"

const DIR_TO_INT: Readonly<Record<Direction, number>> = {
  UP: 0,
  LEFT: 1,
  DOWN: 2,
  RIGHT: 3,
}

const INT_TO_DIR: ReadonlyArray<Direction> = ["UP", "LEFT", "DOWN", "RIGHT"]

const GHOST_STATE_TO_INT: Readonly<Record<GhostState, number>> = {
  NORMAL: 0,
  FRIGHTENED: 1,
  EATEN: 2,
}

const INT_TO_GHOST_STATE: ReadonlyArray<GhostState> = ["NORMAL", "FRIGHTENED", "EATEN"]

// Overlay codes 1..12 share a single 4-bit slot (bits 21..24):
// 1..4 = active fruit, 5..8 = fruit score, 9..12 = ghost score.
const FRUIT_TO_INT: Readonly<Record<FruitType, number>> = {
  cherry: 1,
  strawberry: 2,
  peach: 3,
  apple: 4,
}

const INT_TO_FRUIT = new Map<number, FruitType>([
  [1, "cherry"],
  [2, "strawberry"],
  [3, "peach"],
  [4, "apple"],
])

const POPUP_TO_INT: Readonly<Record<ScorePopupValue, number>> = {
  100: 5,
  300: 6,
  500: 7,
  700: 8,
  200: 9,
  400: 10,
  800: 11,
  1600: 12,
}

const INT_TO_POPUP = new Map<number, ScorePopupValue>([
  [5, 100],
  [6, 300],
  [7, 500],
  [8, 700],
  [9, 200],
  [10, 400],
  [11, 800],
  [12, 1600],
])

const GHOST_SCORE_CODE_MIN = 9

const SHIFT = {
  wallFlash: 4,
  energizerBlink: 5,
  hasPac: 6,
  pacDir: 7,
  pacFrame: 9,
  ghostIdx: 12,
  ghostDir: 15,
  ghostState: 17,
  ghostAnim: 19,
  ghostFlash: 20,
  overlay: 21,
} as const

const TILE_MASK = 0xf
const FLAG_MASK = 0x1
const DIR_MASK = 0x3
const PAC_FRAME_MASK = 0x7
const GHOST_INDEX_MASK = 0x7
const GHOST_STATE_MASK = 0x3
const OVERLAY_MASK = 0xf

/** Packed ghost code: 0 = none, 1..4 = 1-based position in `GHOST_IDS`. */
function ghostCode(id: GhostId): number {
  return GHOST_IDS.indexOf(id) + 1
}

function isAt(position: TilePosition, r: number, c: number): boolean {
  return position.r === r && position.c === c
}

function readBits(packed: number, shift: number, mask: number): number {
  return (packed >> shift) & mask
}

function readFlag(packed: number, shift: number): boolean {
  return readBits(packed, shift, FLAG_MASK) === 1
}

/** Ghosts are hidden during the death and level-clear animations. */
function areGhostsHidden(status: GameStatus): boolean {
  return status === "LEVEL_CLEAR" || status === "DYING"
}

function packTileFlags(game: GameState, tile: number): number {
  const wallFlash =
    tile === TILE.WALL && game.status === "LEVEL_CLEAR" && game.statusTimer % 2 === 1
  const energizerBlink = tile === TILE.ENERGIZER && (game.tick & 1) === 1

  return (Number(wallFlash) << SHIFT.wallFlash) | (Number(energizerBlink) << SHIFT.energizerBlink)
}

function packPacman(game: GameState, r: number, c: number, isFreezeCell: boolean): number {
  if (isFreezeCell || !isAt(game.pacman, r, c)) {
    return 0
  }

  return (
    (1 << SHIFT.hasPac) |
    (DIR_TO_INT[game.pacman.dir] << SHIFT.pacDir) |
    ((game.pacman.frame & PAC_FRAME_MASK) << SHIFT.pacFrame)
  )
}

function packGhost(game: GameState, r: number, c: number, isFreezeCell: boolean): number {
  if (isFreezeCell || areGhostsHidden(game.status)) {
    return 0
  }

  for (const ghost of game.ghosts) {
    if (!isAt(ghost, r, c)) {
      continue
    }

    const isFlashing = ghost.state === "FRIGHTENED" && isFrightFlashing(game.frightenedTimer)

    return (
      (ghostCode(ghost.id) << SHIFT.ghostIdx) |
      (DIR_TO_INT[ghost.dir] << SHIFT.ghostDir) |
      (GHOST_STATE_TO_INT[ghost.state] << SHIFT.ghostState) |
      ((game.tick & 1) << SHIFT.ghostAnim) |
      (Number(isFlashing) << SHIFT.ghostFlash)
    )
  }

  return 0
}

/** Fruit sprite or score popup drawn on top of the cell, 0 when there is none. */
function getOverlayCode(game: GameState, r: number, c: number): number {
  if (game.ghostPopup !== null && isAt(game.ghostPopup, r, c)) {
    return POPUP_TO_INT[game.ghostPopup.points]
  }

  if (r !== FRUIT_SPAWN_ROW || c !== FRUIT_SPAWN_COL) {
    return 0
  }

  if (game.bonusFruit.active) {
    return FRUIT_TO_INT[LEVEL_SPECS[game.level].fruit]
  }

  if (game.bonusFruit.scorePopup !== null) {
    return POPUP_TO_INT[game.bonusFruit.scorePopup]
  }

  return 0
}

function computePackedCell(game: GameState, r: number, c: number): number {
  const tile = game.board[r][c] & TILE_MASK

  // While a ghost-eaten freeze is active, the score popup replaces both
  // Pac-Man and any ghost sprite on its cell, as in the arcade original.
  const isFreezeCell =
    game.status === "GHOST_EATEN" && game.ghostPopup !== null && isAt(game.ghostPopup, r, c)

  const flags = packTileFlags(game, tile)
  const pacman = packPacman(game, r, c, isFreezeCell)
  const ghost = packGhost(game, r, c, isFreezeCell)
  const overlay = getOverlayCode(game, r, c) << SHIFT.overlay

  return tile | flags | pacman | ghost | overlay
}

const NOT_PACKED = -1

/**
 * Memoizes packed cells per game state. Each of the 868 cells reads its
 * snapshot on every store notification and every render, while the value only
 * depends on the immutable state, so each cell is computed once per state.
 */
const packedCellsByState = new WeakMap<GameState, Int32Array>()

/**
 * Packs everything a single maze cell renders into one 25-bit integer, so
 * `useSyncExternalStore` can compare snapshots by value. Results are cached
 * per game state object.
 *
 * Bit layout:
 * - [0..3]   tile           (4 bits: 0..9 maze tile type)
 * - [4]      wallFlash      (1 bit: white/blue toggle during LEVEL_CLEAR)
 * - [5]      energizerBlink (1 bit: toggles every tick for energizer pellets)
 * - [6]      hasPac         (1 bit: Pac-Man is on this cell)
 * - [7..8]   pacDir         (2 bits: UP, LEFT, DOWN, RIGHT)
 * - [9..11]  pacFrame       (3 bits: 0..2 chew cycle, 3..7 death animation)
 * - [12..14] ghostIdx       (3 bits: 0 = none, 1..4 = Blinky..Clyde)
 * - [15..16] ghostDir       (2 bits: eye look direction)
 * - [17..18] ghostState     (2 bits: 0 = NORMAL, 1 = FRIGHTENED, 2 = EATEN)
 * - [19]     ghostAnim      (1 bit: 2-frame skirt animation)
 * - [20]     ghostFlash     (1 bit: white half of the end-of-fright flash)
 * - [21..24] overlayCode    (4 bits: fruit sprite or score popup)
 */
export function packCellState(game: GameState, r: number, c: number): number {
  let cells = packedCellsByState.get(game)

  if (cells === undefined) {
    cells = new Int32Array(ROWS * COLS).fill(NOT_PACKED)
    packedCellsByState.set(game, cells)
  }

  const index = r * COLS + c
  const cached = cells[index]

  if (cached !== NOT_PACKED) {
    return cached
  }

  const packed = computePackedCell(game, r, c)

  cells[index] = packed

  return packed
}

export interface UnpackedCellState {
  readonly tile: number
  readonly wallFlash: boolean
  readonly energizerBlink: boolean
  readonly pacman: PacmanAppearance | null
  readonly ghost: GhostAppearance | null
  readonly ghostAnim: number
  readonly ghostFlash: boolean
  readonly activeFruit: FruitType | null
  readonly scorePopup: ScorePopupValue | null
  readonly isGhostPopup: boolean
}

/** Chew frames come first in the 3-bit code; death frames start at `PACMAN_DEATH_FIRST_FRAME`. */
function decodePacmanFrame(code: number): PacmanFrame {
  if (code < PACMAN_DEATH_FIRST_FRAME) {
    return { kind: "chew", step: code }
  }

  return {
    kind: "death",
    step: Math.min(code - PACMAN_DEATH_FIRST_FRAME, PACMAN_DEATH_FRAME_COUNT - 1),
  }
}

function unpackPacman(packed: number): PacmanAppearance | null {
  if (!readFlag(packed, SHIFT.hasPac)) {
    return null
  }

  return {
    dir: INT_TO_DIR[readBits(packed, SHIFT.pacDir, DIR_MASK)],
    frame: decodePacmanFrame(readBits(packed, SHIFT.pacFrame, PAC_FRAME_MASK)),
  }
}

function unpackGhost(packed: number): GhostAppearance | null {
  const ghostIdx = readBits(packed, SHIFT.ghostIdx, GHOST_INDEX_MASK)

  if (ghostIdx === 0) {
    return null
  }

  const stateCode = readBits(packed, SHIFT.ghostState, GHOST_STATE_MASK)

  return {
    state: INT_TO_GHOST_STATE[stateCode],
    color: GHOST_META[GHOST_IDS[ghostIdx - 1]].color,
    dir: INT_TO_DIR[readBits(packed, SHIFT.ghostDir, DIR_MASK)],
  }
}

function unpackOverlay(
  packed: number
): Pick<UnpackedCellState, "activeFruit" | "scorePopup" | "isGhostPopup"> {
  const code = readBits(packed, SHIFT.overlay, OVERLAY_MASK)

  return {
    // Codes outside a table's range simply miss, so each lookup yields null.
    activeFruit: INT_TO_FRUIT.get(code) ?? null,
    scorePopup: INT_TO_POPUP.get(code) ?? null,
    // Ghost scores render in cyan, fruit scores in pink.
    isGhostPopup: code >= GHOST_SCORE_CODE_MIN,
  }
}

/**
 * Decodes the packed integer back into props for `<PacmanCell />`.
 * Called only inside cells whose packed value changed this tick.
 */
export function unpackCellState(packed: number): UnpackedCellState {
  return {
    tile: packed & TILE_MASK,
    wallFlash: readFlag(packed, SHIFT.wallFlash),
    energizerBlink: readFlag(packed, SHIFT.energizerBlink),
    pacman: unpackPacman(packed),
    ghost: unpackGhost(packed),
    ghostAnim: readBits(packed, SHIFT.ghostAnim, FLAG_MASK),
    ghostFlash: readFlag(packed, SHIFT.ghostFlash),
    ...unpackOverlay(packed),
  }
}

import {
  CLYDE_SHYNESS_RADIUS_SQ,
  COLS,
  DIR_PRIORITY,
  DIRS,
  FRIGHT_FLASH_THRESHOLD,
  FRIGHT_SKIP_PERIOD,
  GHOST_HOUSE_BOUNDS,
  GHOST_HOUSE_CENTER,
  GHOST_HOUSE_EXIT,
  GHOST_IDS,
  GHOST_META,
  LEVEL_SPECS,
  NO_UPWARD_TURN_COLS,
  NO_UPWARD_TURN_ROWS,
  ROWS,
  TILE,
  TUNNEL_ROW,
} from "./constants"
import type {
  Direction,
  Ghost,
  GhostAppearance,
  GhostMode,
  LevelNumber,
  PacmanEntity,
  TilePosition,
} from "./types"
/** Everything a ghost needs to know about the world to take one step. */
export interface GhostStepContext {
  board: ReadonlyArray<ReadonlyArray<number>>
  pacman: PacmanEntity
  blinky: Ghost
  globalMode: GhostMode
  dotsLeft: number
  tick: number
  level: LevelNumber
  /** Random source for frightened movement; injectable for deterministic runs. */
  random?: () => number
}
/** Blinky's "Cruise Elroy" stage: 0 = calm, 1 and 2 as the dots run low. */
export type ElroyStage = 0 | 1 | 2
/**
 * Blinky takes one extra step every N ticks per stage (0 = never). Ghosts
 * and Pac-Man move one tile per tick here, so the bonus makes Blinky
 * slightly faster than Pac-Man. Tune these values by feel.
 */
const ELROY_BONUS_STEP_PERIOD: Readonly<Record<ElroyStage, number>> = {
  0: 0,
  1: 8,
  2: 5,
}
/** Blinky's Elroy stage for the number of dots still on the board. */
export function getElroyStage(dotsLeft: number, level: LevelNumber): ElroyStage {
  const { elroy1Dots, elroy2Dots } = LEVEL_SPECS[level]
  if (dotsLeft <= elroy2Dots) {
    return 2
  }
  return dotsLeft <= elroy1Dots ? 1 : 0
}
/**
 * Spawns the 4 ghosts at their arcade starting tiles with staggered release timers.
 * Blinky starts outside above the pen door; Pinky, Inky, and Clyde start inside.
 * Initial `targetR`/`targetC` point to each ghost's fixed SCATTER corner.
 */
export function createInitialGhosts(level: LevelNumber): ReadonlyArray<Ghost> {
  const { releaseTicks } = LEVEL_SPECS[level]
  return GHOST_IDS.map((id): Ghost => {
    const { scatterTarget, spawn } = GHOST_META[id]
    return {
      id,
      ...spawn,
      targetR: scatterTarget.r,
      targetC: scatterTarget.c,
      state: "NORMAL",
      releaseTick: releaseTicks[id],
    }
  })
}
/** Resolves the sprite props for a ghost: its color comes from `GHOST_META`. */
export function getGhostAppearance(ghost: Pick<Ghost, "id" | "state" | "dir">): GhostAppearance {
  return {
    state: ghost.state,
    color: GHOST_META[ghost.id].color,
    dir: ghost.dir,
  }
}
/** Global SCATTER/CHASE mode for a wave-clock reading, per the level's schedule. */
export function getGlobalWaveMode(waveTick: number, level: LevelNumber): GhostMode {
  const waves = LEVEL_SPECS[level].scatterWaves
  const isScatter = waves.some((w) => waveTick >= w.start && waveTick < w.end)
  return isScatter ? "SCATTER" : "CHASE"
}
/** Whether the tile lies inside the ghost pen, door row included. */
export function isInsideGhostHouse(r: number, c: number): boolean {
  const { top, bottom, left, right } = GHOST_HOUSE_BOUNDS
  return r >= top && r <= bottom && c >= left && c <= right
}
/** Whether a frightened ghost is in the white half of its end-of-fright flash. */
export function isFrightFlashing(frightenedTimer: number): boolean {
  return frightenedTimer <= FRIGHT_FLASH_THRESHOLD && frightenedTimer % 2 === 0
}
function squaredDistance(a: TilePosition, b: TilePosition): number {
  return (a.r - b.r) ** 2 + (a.c - b.c) ** 2
}
/** The tile reached by moving one step from `from` in `dir`, wrapping horizontally. */
function translate(from: TilePosition, dir: Direction): TilePosition {
  return {
    r: from.r + DIRS[dir].dr,
    c: (from.c + DIRS[dir].dc + COLS) % COLS,
  }
}
/**
 * Tile `distance` steps ahead of Pac-Man. Facing UP also shifts the tile
 * `distance` columns left, reproducing the arcade ROM overflow bug.
 */
function tileAheadOfPacman(pacman: PacmanEntity, distance: number): TilePosition {
  if (pacman.dir === "UP") {
    return { r: pacman.r - distance, c: pacman.c - distance }
  }
  return {
    r: pacman.r + DIRS[pacman.dir].dr * distance,
    c: pacman.c + DIRS[pacman.dir].dc * distance,
  }
}
/** Picks the tile a ghost is currently heading for, per its personality and state. */
export function computeGhostTarget(
  ghost: Ghost,
  pacman: PacmanEntity,
  blinky: Ghost,
  globalMode: GhostMode,
  dotsLeft: number,
  level: LevelNumber
): TilePosition {
  if (ghost.state === "EATEN") {
    return GHOST_HOUSE_CENTER
  }
  if (isInsideGhostHouse(ghost.r, ghost.c)) {
    return GHOST_HOUSE_EXIT
  }
  // An "angry" Blinky ignores SCATTER and keeps chasing Pac-Man.
  const isBlinkyAngry = ghost.id === "blinky" && getElroyStage(dotsLeft, level) > 0
  if (globalMode === "SCATTER" && !isBlinkyAngry) {
    return GHOST_META[ghost.id].scatterTarget
  }
  switch (ghost.id) {
    // Blinky (Shadow): targets Pac-Man's exact tile.
    case "blinky":
      return { r: pacman.r, c: pacman.c }
    // Pinky (Speedy): ambushes 4 tiles ahead of Pac-Man.
    case "pinky":
      return tileAheadOfPacman(pacman, 4)
    // Inky (Bashful): doubles the vector from Blinky through a pivot 2 tiles ahead of Pac-Man.
    case "inky": {
      const pivot = tileAheadOfPacman(pacman, 2)
      return {
        r: pivot.r + (pivot.r - blinky.r),
        c: pivot.c + (pivot.c - blinky.c),
      }
    }
    // Clyde (Pokey): chases from far away, retreats to his scatter corner when close.
    case "clyde":
      return squaredDistance(ghost, pacman) >= CLYDE_SHYNESS_RADIUS_SQ
        ? { r: pacman.r, c: pacman.c }
        : GHOST_META.clyde.scatterTarget
  }
}
/** Normal ghosts may not turn upward at the arcade's restricted intersections. */
function isUpwardTurnRestricted(ghost: Ghost, dir: Direction): boolean {
  return (
    ghost.state === "NORMAL" &&
    dir === "UP" &&
    NO_UPWARD_TURN_ROWS.includes(ghost.r) &&
    NO_UPWARD_TURN_COLS.includes(ghost.c)
  )
}
/** Directions a ghost may take this step, in arcade tie-break priority order. */
function getValidDirections(
  ghost: Ghost,
  board: GhostStepContext["board"],
  inHouse: boolean
): ReadonlyArray<Direction> {
  const reverse = DIRS[ghost.dir].opposite
  return DIR_PRIORITY.filter((dir) => {
    if (dir === reverse) {
      return false
    }
    const r = ghost.r + DIRS[dir].dr
    const c = ghost.c + DIRS[dir].dc
    if (r === TUNNEL_ROW && (c < 0 || c >= COLS)) {
      return true
    }
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) {
      return false
    }
    const tile = board[r][c]
    if (tile === TILE.WALL || tile === TILE.VOID) {
      return false
    }
    // Only ghosts leaving the pen or returning as eyes may cross the door and interior.
    if ((tile === TILE.DOOR || tile === TILE.HOUSE) && !inHouse && ghost.state !== "EATEN") {
      return false
    }
    return !isUpwardTurnRestricted(ghost, dir)
  })
}
/**
 * Frightened ghosts outside the pen wander randomly; everyone else takes the
 * candidate that lands closest to the target (first wins on ties).
 */
function chooseDirection(
  ghost: Ghost,
  candidates: ReadonlyArray<Direction>,
  target: TilePosition,
  inHouse: boolean,
  random: () => number
): Direction {
  if (ghost.state === "FRIGHTENED" && !inHouse) {
    return candidates[Math.floor(random() * candidates.length)]
  }
  let best = candidates[0]
  let bestDistance = Infinity
  for (const dir of candidates) {
    const distance = squaredDistance(translate(ghost, dir), target)
    if (distance < bestDistance) {
      bestDistance = distance
      best = dir
    }
  }
  return best
}
/** Advances one ghost by at most one tile. Returns the same object when it does not move. */
export function stepGhost(ghost: Ghost, context: GhostStepContext): Ghost {
  const { board, pacman, blinky, globalMode, dotsLeft, tick, level, random = Math.random } = context
  if (tick < ghost.releaseTick) {
    return ghost
  }
  // Eyes reaching the center of the ghost house immediately revive and exit upward.
  if (
    ghost.state === "EATEN" &&
    ghost.r === GHOST_HOUSE_CENTER.r &&
    ghost.c === GHOST_HOUSE_CENTER.c
  ) {
    return { ...ghost, state: "NORMAL", dir: "UP" }
  }
  if (ghost.state === "FRIGHTENED" && tick % FRIGHT_SKIP_PERIOD === 0) {
    return ghost
  }
  const target = computeGhostTarget(ghost, pacman, blinky, globalMode, dotsLeft, level)
  const inHouse = isInsideGhostHouse(ghost.r, ghost.c)
  const validDirs = getValidDirections(ghost, board, inHouse)
  // A dead end forces a reversal.
  const candidates: ReadonlyArray<Direction> =
    validDirs.length > 0 ? validDirs : [DIRS[ghost.dir].opposite]
  const dir = chooseDirection(ghost, candidates, target, inHouse, random)
  return {
    ...ghost,
    ...translate(ghost, dir),
    dir,
    targetR: target.r,
    targetC: target.c,
  }
}
/**
 * Steps every ghost. All targets are computed from start-of-step positions:
 * Inky sees Blinky where he stood before this tick's move, as in the arcade.
 */
export function stepGhosts(
  ghosts: ReadonlyArray<Ghost>,
  context: Omit<GhostStepContext, "blinky">
): Array<Ghost> {
  const blinky = ghosts.find((g) => g.id === "blinky") ?? ghosts[0]
  return ghosts.map((ghost) => stepGhost(ghost, { ...context, blinky }))
}
/**
 * Gives an angry Blinky his extra step on the ticks the current Elroy stage
 * allows. Returns the same array when no bonus step is due, so callers can
 * compare by identity. The engine checks contacts between this step and the
 * regular one, so Blinky cannot jump over Pac-Man.
 */
export function stepElroyBonus(
  ghosts: ReadonlyArray<Ghost>,
  context: Omit<GhostStepContext, "blinky">
): ReadonlyArray<Ghost> {
  const index = ghosts.findIndex((g) => g.id === "blinky")
  if (index === -1) {
    return ghosts
  }
  const blinky = ghosts[index]
  const { tick, dotsLeft, level } = context
  const isActive =
    blinky.state === "NORMAL" &&
    tick >= blinky.releaseTick &&
    !isInsideGhostHouse(blinky.r, blinky.c)
  const period = ELROY_BONUS_STEP_PERIOD[getElroyStage(dotsLeft, level)]
  if (!isActive || period === 0 || tick % period !== 0) {
    return ghosts
  }
  const next = [...ghosts]
  next[index] = stepGhost(blinky, { ...context, blinky })
  return next
}

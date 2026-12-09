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
import {
  type Direction,
  type Ghost,
  type GhostMode,
  type LevelNumber,
  type PacmanEntity,
  type TilePosition,
} from "./types"

/**
 * Spawns the 4 ghosts at their arcade starting tiles with staggered release timers.
 * Blinky starts outside above the pen door; Pinky, Inky, and Clyde start inside.
 * Initial `targetR`/`targetC` point to each ghost's fixed SCATTER corner.
 */
export function createInitialGhosts(level: LevelNumber): readonly Ghost[] {
  const { releaseTicks } = LEVEL_SPECS[level]
  return GHOST_IDS.map((id): Ghost => {
    const { name, color, scatterTarget, spawn } = GHOST_META[id]
    return {
      id,
      name,
      color,
      ...spawn,
      targetR: scatterTarget.r,
      targetC: scatterTarget.c,
      state: "NORMAL",
      releaseTick: releaseTicks[id],
    }
  })
}

export function getGlobalWaveMode(
  tick: number,
  level: LevelNumber
): GhostMode {
  const waves = LEVEL_SPECS[level].scatterWaves
  const isScatter = waves.some((w) => tick >= w.start && tick < w.end)
  return isScatter ? "SCATTER" : "CHASE"
}

export function isInsideGhostHouse(r: number, c: number): boolean {
  const { top, bottom, left, right } = GHOST_HOUSE_BOUNDS
  return r >= top && r <= bottom && c >= left && c <= right
}

/** Whether a frightened ghost is in the white half of its end-of-fright flash. */
export function isFrightFlashing(frightenedTimer: number): boolean {
  return (
    frightenedTimer <= FRIGHT_FLASH_THRESHOLD && frightenedTimer % 2 === 0
  )
}

function squaredDistance(a: TilePosition, b: TilePosition): number {
  return (a.r - b.r) ** 2 + (a.c - b.c) ** 2
}

/**
 * Tile `distance` steps ahead of Pac-Man. Facing UP also shifts the tile
 * `distance` columns left, reproducing the arcade ROM overflow bug.
 */
function tileAheadOfPacman(
  pacman: PacmanEntity,
  distance: number
): TilePosition {
  if (pacman.dir === "UP") {
    return { r: pacman.r - distance, c: pacman.c - distance }
  }
  return {
    r: pacman.r + DIRS[pacman.dir].dr * distance,
    c: pacman.c + DIRS[pacman.dir].dc * distance,
  }
}

export function computeGhostTarget(
  ghost: Ghost,
  pacman: PacmanEntity,
  blinky: Ghost,
  globalMode: GhostMode,
  dotsLeft: number,
  level: LevelNumber
): TilePosition {
  if (ghost.state === "EATEN") return GHOST_HOUSE_CENTER
  if (isInsideGhostHouse(ghost.r, ghost.c)) return GHOST_HOUSE_EXIT

  // An "angry" Blinky ignores SCATTER and keeps chasing Pac-Man.
  const isBlinkyAngry =
    ghost.id === "blinky" && dotsLeft <= LEVEL_SPECS[level].elroy1Dots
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

export function stepGhost(
  ghost: Ghost,
  board: readonly (readonly number[])[],
  pacman: PacmanEntity,
  blinky: Ghost,
  globalMode: GhostMode,
  dotsLeft: number,
  tick: number,
  level: LevelNumber
): Ghost {
  if (tick < ghost.releaseTick) return ghost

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

  const target = computeGhostTarget(
    ghost,
    pacman,
    blinky,
    globalMode,
    dotsLeft,
    level
  )
  const inHouse = isInsideGhostHouse(ghost.r, ghost.c)

  const validDirs = DIR_PRIORITY.filter((d) => {
    if (d === DIRS[ghost.dir].opposite) return false
    const nr = ghost.r + DIRS[d].dr
    const nc = ghost.c + DIRS[d].dc
    if (nr === TUNNEL_ROW && (nc < 0 || nc >= COLS)) return true
    if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return false
    const tile = board[nr][nc]
    if (tile === TILE.WALL || tile === TILE.VOID) return false
    // Only ghosts leaving the pen or returning as eyes may cross the door and interior.
    if (
      (tile === TILE.DOOR || tile === TILE.HOUSE) &&
      !inHouse &&
      ghost.state !== "EATEN"
    ) {
      return false
    }
    if (
      ghost.state === "NORMAL" &&
      d === "UP" &&
      NO_UPWARD_TURN_ROWS.includes(ghost.r) &&
      NO_UPWARD_TURN_COLS.includes(ghost.c)
    ) {
      return false
    }
    return true
  })

  // A dead end forces a reversal.
  const candidates: readonly Direction[] =
    validDirs.length > 0 ? validDirs : [DIRS[ghost.dir].opposite]

  let chosenDir = candidates[0]
  if (ghost.state === "FRIGHTENED" && !inHouse) {
    chosenDir = candidates[Math.floor(Math.random() * candidates.length)]
  } else {
    let bestDist = Infinity
    for (const d of candidates) {
      const next = {
        r: ghost.r + DIRS[d].dr,
        c: (ghost.c + DIRS[d].dc + COLS) % COLS,
      }
      const dist = squaredDistance(next, target)
      if (dist < bestDist) {
        bestDist = dist
        chosenDir = d
      }
    }
  }

  return {
    ...ghost,
    r: ghost.r + DIRS[chosenDir].dr,
    c: (ghost.c + DIRS[chosenDir].dc + COLS) % COLS,
    dir: chosenDir,
    targetR: target.r,
    targetC: target.c,
  }
}

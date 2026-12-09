import { OG_MAZE_TEMPLATE, TILE } from "./constants"

export interface Maze {
  readonly board: ReadonlyArray<ReadonlyArray<number>>
  readonly totalDots: number
}

function isPellet(tile: number): boolean {
  return tile === TILE.DOT || tile === TILE.ENERGIZER
}

function parseMaze(template: ReadonlyArray<string>): Maze {
  const board = template.map((row) => row.split("").map(Number))
  const totalDots = board.flat().filter(isPellet).length
  return { board, totalDots }
}

/**
 * Parsed once at module load. The engine copies rows on write and never
 * mutates them in place, so every level can safely share this reference.
 */
export const INITIAL_MAZE: Maze = parseMaze(OG_MAZE_TEMPLATE)

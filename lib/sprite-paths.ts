import { DIR_PRIORITY } from "./constants"
import {
  GHOST_BODY_FRAMES,
  PACMAN_DEATH_FRAMES,
  PACMAN_SPRITE_FRAMES,
} from "./sprite-frames"
import type { Direction } from "./types"

interface EyeOffsets {
  readonly ex: number
  readonly ey: number
  readonly px: number
  readonly py: number
}

/** Eye and pupil origins per look direction, in the 16x14 ghost viewBox. */
const EYE_OFFSETS: Readonly<Record<Direction, EyeOffsets>> = {
  LEFT: { ex: 2, ey: 3, px: 2, py: 5 },
  RIGHT: { ex: 4, ey: 3, px: 6, py: 5 },
  UP: { ex: 3, ey: 2, px: 4, py: 2 },
  DOWN: { ex: 3, ey: 4, px: 4, py: 6 },
}

/** Frightened ghost face as `[x, y, width, height]` rects: two eyes and a zigzag mouth. */
const FRIGHTENED_FACE_RECTS: readonly (readonly [number, number, number, number])[] = [
  [4, 5, 2, 2],
  [10, 5, 2, 2],
  [2, 10, 2, 1],
  [4, 9, 2, 1],
  [6, 10, 4, 1],
  [10, 9, 2, 1],
  [12, 10, 2, 1],
]

function rectPath(x: number, y: number, w: number, h: number): string {
  return `M${x} ${y}h${w}v${h}h-${w}z`
}

/** Rotates a square bitmap that faces RIGHT so that it faces `dir`. */
function rotateMatrix(
  matrix: readonly string[],
  dir: Direction
): readonly string[] {
  const size = matrix.length
  if (dir === "RIGHT") return matrix
  if (dir === "LEFT") {
    return matrix.map((row) => row.split("").reverse().join(""))
  }
  const rotated: string[] = []
  for (let r = 0; r < size; r++) {
    let row = ""
    for (let c = 0; c < size; c++) {
      row += dir === "DOWN" ? matrix[size - 1 - c][r] : matrix[c][size - 1 - r]
    }
    rotated.push(row)
  }
  return rotated
}

/**
 * Converts a bitmap ("X" = filled pixel) into a single SVG path.
 * Horizontal runs of filled pixels are merged into one rectangle.
 */
export function bitmapToPath(bitmap: readonly string[]): string {
  const segments: string[] = []
  bitmap.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (row[x] !== "X") {
        x++
        continue
      }
      const start = x
      while (x < row.length && row[x] === "X") x++
      segments.push(rectPath(start, y, x - start, 1))
    }
  })
  return segments.join("")
}

const PACMAN_CHEW_BITMAPS: readonly (readonly string[])[] = [
  PACMAN_SPRITE_FRAMES.closed,
  PACMAN_SPRITE_FRAMES.halfRight,
  PACMAN_SPRITE_FRAMES.openRight,
]

/** Builds a record with one entry per direction; the compiler checks key completeness. */
function byDirection<T>(
  build: (dir: Direction) => T
): Readonly<Record<Direction, T>> {
  return {
    UP: build("UP"),
    LEFT: build("LEFT"),
    DOWN: build("DOWN"),
    RIGHT: build("RIGHT"),
  }
}

/** Chew-cycle paths indexed by direction, then by frame 0..2. */
export const PACMAN_CHEW_PATHS = byDirection((dir) =>
  PACMAN_CHEW_BITMAPS.map((bitmap) => bitmapToPath(rotateMatrix(bitmap, dir)))
)

export const PACMAN_DEATH_PATHS: readonly string[] =
  PACMAN_DEATH_FRAMES.map(bitmapToPath)

/** Two-frame skirt animation, indexed by `tick % 2`. */
export const GHOST_BODY_PATHS: readonly string[] =
  GHOST_BODY_FRAMES.map(bitmapToPath)

export const GHOST_FRIGHTENED_FACE_PATH: string = FRIGHTENED_FACE_RECTS.map(
  ([x, y, w, h]) => rectPath(x, y, w, h)
).join("")

export const GHOST_EYE_PATHS = Object.fromEntries(
  DIR_PRIORITY.map((dir) => {
    const { ex, ey, px, py } = EYE_OFFSETS[dir]
    return [
      dir,
      {
        white: [
          rectPath(ex + 1, ey, 2, 5),
          rectPath(ex, ey + 1, 4, 3),
          rectPath(ex + 7, ey, 2, 5),
          rectPath(ex + 6, ey + 1, 4, 3),
        ].join(""),
        pupil: [rectPath(px, py, 2, 2), rectPath(px + 6, py, 2, 2)].join(""),
      },
    ]
  })
) as Readonly<Record<Direction, { readonly white: string; readonly pupil: string }>>

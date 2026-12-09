import { COLOR } from "./palette"
import type { FruitType } from "./types"

/** `[x, y, width, height, fill]` in a 12x12 viewBox, painted in array order. */
export type FruitRect = readonly [number, number, number, number, string]

const WHITE = COLOR.white
const RED = COLOR.blinky
const GREEN = COLOR.go
const BROWN = COLOR.stem
const ORANGE = COLOR.clyde

export const FRUIT_PIXELS: Readonly<Record<FruitType, ReadonlyArray<FruitRect>>> = {
  cherry: [
    [7, 1, 3, 1, GREEN],
    [5, 2, 2, 1, BROWN],
    [8, 2, 1, 3, BROWN],
    [4, 3, 1, 2, BROWN],
    [3, 5, 1, 2, BROWN],
    [7, 5, 1, 2, BROWN],
    [1, 7, 4, 4, RED],
    [2, 9, 1, 1, WHITE],
    [6, 7, 4, 4, RED],
    [7, 9, 1, 1, WHITE],
  ],
  strawberry: [
    [5, 1, 2, 1, WHITE],
    [3, 2, 6, 1, GREEN],
    [2, 3, 8, 4, RED],
    [3, 7, 6, 2, RED],
    [4, 9, 4, 2, RED],
    [5, 11, 2, 1, RED],
    [3, 4, 1, 1, WHITE],
    [6, 4, 1, 1, WHITE],
    [8, 5, 1, 1, WHITE],
    [4, 6, 1, 1, WHITE],
    [7, 7, 1, 1, WHITE],
    [5, 9, 1, 1, WHITE],
  ],
  peach: [
    [5, 1, 2, 2, BROWN],
    [7, 2, 3, 1, GREEN],
    [3, 3, 6, 1, ORANGE],
    [2, 4, 8, 5, ORANGE],
    [3, 9, 6, 2, ORANGE],
    [4, 5, 1, 2, WHITE],
  ],
  apple: [
    [5, 1, 1, 2, BROWN],
    [6, 1, 2, 1, GREEN],
    [2, 3, 3, 1, RED],
    [6, 3, 4, 1, RED],
    [1, 4, 10, 5, RED],
    [2, 9, 8, 2, RED],
    [3, 11, 2, 1, RED],
    [7, 11, 2, 1, RED],
    [8, 5, 1, 2, ORANGE],
  ],
}

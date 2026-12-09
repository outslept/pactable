"use client"

import { memo } from "react"
import type { CSSProperties } from "react"

import { useCellPackedState } from "@/hooks/use-pacman-game"
import { unpackCellState } from "@/lib/cell-packing"
import { COLS, ROWS, TILE } from "@/lib/constants"
import { INITIAL_MAZE } from "@/lib/maze"
import type { PacmanStore } from "@/lib/pacman-store"

import { FruitSprite, GhostSprite, PacmanSprite } from "./sprites"

// Lengths are in em: one maze cell is 1em, so walls scale with the cell.
const WALL_INSET = "0.25em"
const WALL_BORDER = "0.1em"
const WALL_RADIUS = "0.25em"
const CORNER_SIZE = `calc(${WALL_INSET} + ${WALL_BORDER})`
const CORNER_RADIUS = "0.2em"

type VerticalSide = "top" | "bottom"
type HorizontalSide = "left" | "right"

interface ConcaveCorner {
  readonly id: string
  readonly vertical: VerticalSide
  readonly horizontal: HorizontalSide
  /** Offset of the diagonal neighbour that must be open for the corner to appear. */
  readonly dr: -1 | 1
  readonly dc: -1 | 1
  /** Anchors the corner to its cell edge and draws the two inner borders. */
  readonly style: (border: string) => CSSProperties
}

/**
 * A concave corner fills the notch where two wall edges meet at a cell whose
 * diagonal neighbour is open. Its borders face the open diagonal.
 */
const CONCAVE_CORNERS: ReadonlyArray<ConcaveCorner> = [
  {
    id: "top-left",
    vertical: "top",
    horizontal: "left",
    dr: -1,
    dc: -1,
    style: (border) => ({
      top: 0,
      left: 0,
      borderRight: border,
      borderBottom: border,
      borderBottomRightRadius: CORNER_RADIUS,
    }),
  },
  {
    id: "top-right",
    vertical: "top",
    horizontal: "right",
    dr: -1,
    dc: 1,
    style: (border) => ({
      top: 0,
      right: 0,
      borderLeft: border,
      borderBottom: border,
      borderBottomLeftRadius: CORNER_RADIUS,
    }),
  },
  {
    id: "bottom-left",
    vertical: "bottom",
    horizontal: "left",
    dr: 1,
    dc: -1,
    style: (border) => ({
      bottom: 0,
      left: 0,
      borderRight: border,
      borderTop: border,
      borderTopRightRadius: CORNER_RADIUS,
    }),
  },
  {
    id: "bottom-right",
    vertical: "bottom",
    horizontal: "right",
    dr: 1,
    dc: 1,
    style: (border) => ({
      bottom: 0,
      right: 0,
      borderLeft: border,
      borderTop: border,
      borderTopLeftRadius: CORNER_RADIUS,
    }),
  },
]

/** Wall color comes from the `--maze-wall` CSS variable, which `[data-wall-flash]` overrides. */
function WallTile({
  board,
  r,
  c,
}: {
  readonly board: ReadonlyArray<ReadonlyArray<number>>
  readonly r: number
  readonly c: number
}) {
  const isSolid = (nr: number, nc: number) => {
    if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) {
      return true
    }

    const tile = board[nr][nc]

    return tile === TILE.WALL || tile === TILE.DOOR || tile === TILE.VOID
  }

  const open = {
    top: r === 0 || !isSolid(r - 1, c),
    bottom: r === ROWS - 1 || !isSolid(r + 1, c),
    left: c === 0 || !isSolid(r, c - 1),
    right: c === COLS - 1 || !isSolid(r, c + 1),
  }

  const border = `${WALL_BORDER} solid var(--maze-wall)`

  const mainBoxStyle: CSSProperties = {
    position: "absolute",
    top: open.top ? WALL_INSET : 0,
    bottom: open.bottom ? WALL_INSET : 0,
    left: open.left ? WALL_INSET : 0,
    right: open.right ? WALL_INSET : 0,
    borderTop: open.top ? border : undefined,
    borderBottom: open.bottom ? border : undefined,
    borderLeft: open.left ? border : undefined,
    borderRight: open.right ? border : undefined,
    borderTopLeftRadius: open.top && open.left ? WALL_RADIUS : undefined,
    borderTopRightRadius: open.top && open.right ? WALL_RADIUS : undefined,
    borderBottomLeftRadius: open.bottom && open.left ? WALL_RADIUS : undefined,
    borderBottomRightRadius: open.bottom && open.right ? WALL_RADIUS : undefined,
  }

  return (
    <>
      <div style={mainBoxStyle} className="pointer-events-none" />

      {CONCAVE_CORNERS.map(({ id, vertical, horizontal, dr, dc, style }) => {
        const hasCorner = !open[vertical] && !open[horizontal] && !isSolid(r + dr, c + dc)

        if (!hasCorner) {
          return null
        }

        return (
          <div
            key={id}
            style={{
              position: "absolute",
              width: CORNER_SIZE,
              height: CORNER_SIZE,
              ...style(border),
            }}
            className="pointer-events-none"
          />
        )
      })}
    </>
  )
}

export const PacmanCell = memo(function PacmanCell({
  store,
  r,
  c,
}: {
  readonly store: PacmanStore
  readonly r: number
  readonly c: number
}) {
  const packed = useCellPackedState(store, r, c)

  const {
    tile,
    wallFlash,
    energizerBlink,
    pacman,
    ghost,
    ghostAnim,
    ghostFlash,
    activeFruit,
    scorePopup,
    isGhostPopup,
  } = unpackCellState(packed)

  return (
    <div
      data-wall-flash={wallFlash || undefined}
      className="relative size-[1em] bg-black flex items-center justify-center overflow-visible select-none"
    >
      {tile === TILE.WALL && <WallTile board={INITIAL_MAZE.board} r={r} c={c} />}

      {tile === TILE.DOOR && <div className="w-full h-[0.2em] bg-pinky self-center" />}

      {tile === TILE.DOT && <div className="size-[0.25em] bg-peach" />}

      {tile === TILE.ENERGIZER && (
        <div
          className={`size-[0.7em] rounded-full bg-peach ${
            energizerBlink ? "opacity-20 motion-reduce:opacity-100" : "opacity-100"
          }`}
        />
      )}

      {activeFruit && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
          <FruitSprite fruit={activeFruit} size="arcade" />
        </div>
      )}

      {scorePopup !== null && (
        <span
          // Scales with the cell but never drops below a legible 9px.
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40 text-[length:max(0.55em,9px)] font-extrabold font-mono whitespace-nowrap pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,1)] ${
            isGhostPopup ? "text-inky" : "text-pinky"
          }`}
        >
          {scorePopup}
        </span>
      )}

      {pacman && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
          <PacmanSprite dir={pacman.dir} frame={pacman.frame} size="arcade" />
        </div>
      )}

      {ghost && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
          <GhostSprite ghost={ghost} tick={ghostAnim} isFlashing={ghostFlash} />
        </div>
      )}
    </div>
  )
})

"use client"

import * as React from "react"
import { useCellPackedState } from "@/hooks/use-pacman-game"
import { unpackCellState } from "@/lib/cell-packing"
import { COLS, ROWS, TILE } from "@/lib/constants"
import { INITIAL_MAZE } from "@/lib/maze"
import type { PacmanStore } from "@/lib/pacman-store"
import { FruitSprite, GhostSprite, PacmanSprite } from "./sprites"

const WALL_COLOR = "#2121ff"
const WALL_FLASH_COLOR = "#ffffff"

const WALL_INSET = 5
const WALL_BORDER = 2
const WALL_RADIUS = "5px"
const CORNER_SIZE = WALL_INSET + WALL_BORDER
const CORNER_RADIUS = "4px"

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
  readonly style: (border: string) => React.CSSProperties
}

/**
 * A concave corner fills the notch where two wall edges meet at a cell whose
 * diagonal neighbour is open. Its borders face the open diagonal.
 */
const CONCAVE_CORNERS: readonly ConcaveCorner[] = [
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

function WallTile({
  board,
  r,
  c,
  wallColor,
}: {
  readonly board: readonly (readonly number[])[]
  readonly r: number
  readonly c: number
  readonly wallColor: string
}) {
  const isSolid = (nr: number, nc: number) => {
    if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return true
    const tile = board[nr][nc]
    return tile === TILE.WALL || tile === TILE.DOOR || tile === TILE.VOID
  }

  const open = {
    top: r === 0 || !isSolid(r - 1, c),
    bottom: r === ROWS - 1 || !isSolid(r + 1, c),
    left: c === 0 || !isSolid(r, c - 1),
    right: c === COLS - 1 || !isSolid(r, c + 1),
  }

  const border = `${WALL_BORDER}px solid ${wallColor}`

  const mainBoxStyle: React.CSSProperties = {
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
    borderBottomRightRadius:
      open.bottom && open.right ? WALL_RADIUS : undefined,
  }

  return (
    <>
      <div style={mainBoxStyle} className="pointer-events-none" />
      {CONCAVE_CORNERS.map(({ id, vertical, horizontal, dr, dc, style }) => {
        const hasCorner =
          !open[vertical] && !open[horizontal] && !isSolid(r + dr, c + dc)
        if (!hasCorner) return null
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

export const PacmanCell = React.memo(function PacmanCell({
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
    hasPac,
    pacDir,
    pacFrame,
    ghost,
    ghostAnim,
    ghostFlash,
    activeFruit,
    scorePopup,
    isGhostPopup,
  } = unpackCellState(packed)

  return (
    <div className="relative w-5 h-5 bg-black flex items-center justify-center overflow-visible select-none">
      {tile === TILE.WALL && (
        <WallTile
          board={INITIAL_MAZE.board}
          r={r}
          c={c}
          wallColor={wallFlash ? WALL_FLASH_COLOR : WALL_COLOR}
        />
      )}
      {tile === TILE.DOOR && (
        <div className="w-full h-1 bg-[#ffb8ff] self-center" />
      )}
      {tile === TILE.DOT && <div className="size-1.25 bg-[#ffb8ae]" />}
      {tile === TILE.ENERGIZER && (
        <div
          className={`w-3.5 h-3.5 rounded-full bg-[#ffb8ae] ${
            energizerBlink ? "opacity-20" : "opacity-100"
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
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40 text-[11px] font-extrabold font-mono whitespace-nowrap pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,1)] ${
            isGhostPopup ? "text-[#00ffff]" : "text-[#ffb8ff]"
          }`}
        >
          {scorePopup}
        </span>
      )}
      {hasPac && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
          <PacmanSprite dir={pacDir} frame={pacFrame} size="arcade" />
        </div>
      )}
      {ghost && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
          <GhostSprite
            ghost={ghost}
            tick={ghostAnim}
            frightenedTimer={ghostFlash ? 2 : 99}
          />
        </div>
      )}
    </div>
  )
})

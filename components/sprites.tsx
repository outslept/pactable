import { FRUIT_PIXELS } from "@/lib/fruit-sprites"
import { COLOR } from "@/lib/palette"
import {
  GHOST_BODY_PATHS,
  GHOST_EYE_PATHS,
  GHOST_FRIGHTENED_FACE_PATH,
  PACMAN_CHEW_PATHS,
  PACMAN_DEATH_PATHS,
} from "@/lib/sprite-paths"
import type {
  Direction,
  FruitType,
  GhostAppearance,
  PacmanFrame,
} from "@/lib/types"

type SpriteSize = "arcade" | "hud"

const PACMAN_COLOR = COLOR.pac
const PACMAN_FINAL_DEATH_COLOR = COLOR.clyde
const GHOST_FRIGHTENED_COLOR = COLOR.wall
const GHOST_FLASH_COLOR = COLOR.white
const GHOST_EYE_WHITE = COLOR.white
const GHOST_PUPIL_COLOR = COLOR.wall
const GHOST_FRIGHTENED_FACE_COLOR = COLOR.peach
const GHOST_FLASH_FACE_COLOR = COLOR.blinky

/**
 * Arcade sprites are sized in em, so they follow the maze font size set by the
 * `.maze` class (1em is one cell). HUD sprites render outside the maze and keep
 * fixed pixel sizes.
 */
const PACMAN_SIZE_CLASS: Readonly<Record<SpriteSize, string>> = {
  arcade: "w-[1.7em] h-[1.7em] min-w-[1.7em] min-h-[1.7em]",
  hud: "w-[22px] h-[22px]",
}

const GHOST_SIZE_CLASS: Readonly<Record<SpriteSize, string>> = {
  arcade: "w-[1.8em] h-[1.7em] min-w-[1.8em] min-h-[1.7em]",
  hud: "w-[22px] h-[20px] min-w-[22px] min-h-[20px]",
}

const FRUIT_SIZE_CLASS: Readonly<Record<SpriteSize, string>> = {
  arcade: "w-[1.6em] h-[1.6em] min-w-[1.6em] min-h-[1.6em]",
  hud: "w-[22px] h-[22px]",
}

/** Shared attributes for decorative pixel-art SVGs. */
const DECORATIVE_SVG = {
  shapeRendering: "crispEdges",
  "aria-hidden": true,
  focusable: false,
} as const

const ICON_SVG = {
  ...DECORATIVE_SVG,
  viewBox: "0 0 12 12",
  className: "w-4 h-4 shrink-0",
} as const

export function PacmanSprite({
  dir,
  frame,
  size = "arcade",
}: {
  readonly dir: Direction
  readonly frame: PacmanFrame
  readonly size?: SpriteSize
}) {
  const isDying = frame.kind === "death"
  const isFinalDeathFrame =
    isDying && frame.step === PACMAN_DEATH_PATHS.length - 1
  const path = isDying
    ? PACMAN_DEATH_PATHS[frame.step]
    : PACMAN_CHEW_PATHS[dir][frame.step]

  return (
    <svg
      {...DECORATIVE_SVG}
      viewBox="0 0 13 13"
      className={`${PACMAN_SIZE_CLASS[size]} pointer-events-none select-none`}
    >
      <path
        d={path}
        fill={isFinalDeathFrame ? PACMAN_FINAL_DEATH_COLOR : PACMAN_COLOR}
      />
    </svg>
  )
}

export function GhostSprite({
  ghost: { state, color, dir },
  tick,
  isFlashing,
  size = "arcade",
}: {
  readonly ghost: GhostAppearance
  /** Selects the skirt animation frame; only its parity matters. */
  readonly tick: number
  /** White half of the end-of-fright flash; ignored unless the ghost is frightened. */
  readonly isFlashing: boolean
  readonly size?: SpriteSize
}) {
  const isFrightened = state === "FRIGHTENED"
  const bodyColor = isFrightened
    ? isFlashing
      ? GHOST_FLASH_COLOR
      : GHOST_FRIGHTENED_COLOR
    : color
  const eyes = GHOST_EYE_PATHS[dir]

  return (
    <svg
      {...DECORATIVE_SVG}
      viewBox="0 0 16 14"
      className={`${GHOST_SIZE_CLASS[size]} pointer-events-none select-none`}
    >
      {state !== "EATEN" && (
        <path d={GHOST_BODY_PATHS[tick % 2]} fill={bodyColor} />
      )}
      {isFrightened ? (
        <path
          d={GHOST_FRIGHTENED_FACE_PATH}
          fill={
            isFlashing ? GHOST_FLASH_FACE_COLOR : GHOST_FRIGHTENED_FACE_COLOR
          }
        />
      ) : (
        <>
          <path d={eyes.white} fill={GHOST_EYE_WHITE} />
          <path d={eyes.pupil} fill={GHOST_PUPIL_COLOR} />
        </>
      )}
    </svg>
  )
}

export function FruitSprite({
  fruit,
  size = "arcade",
}: {
  readonly fruit: FruitType
  readonly size?: SpriteSize
}) {
  return (
    <svg
      {...DECORATIVE_SVG}
      viewBox="0 0 12 12"
      className={FRUIT_SIZE_CLASS[size]}
    >
      {FRUIT_PIXELS[fruit].map(([x, y, width, height, fill], i) => (
        <rect key={i} x={x} y={y} width={width} height={height} fill={fill} />
      ))}
    </svg>
  )
}

export function PausePlayIcon({ paused }: { readonly paused: boolean }) {
  return (
    <svg {...ICON_SVG}>
      {paused ? (
        <g fill={COLOR.go}>
          <rect x={3} y={2} width={2} height={8} />
          <rect x={5} y={3} width={2} height={6} />
          <rect x={7} y={4} width={2} height={4} />
          <rect x={9} y={5} width={1} height={2} />
        </g>
      ) : (
        <g fill={COLOR.pac}>
          <rect x={3} y={2} width={2} height={8} />
          <rect x={7} y={2} width={2} height={8} />
        </g>
      )}
    </svg>
  )
}

export function ResetIcon() {
  return (
    <svg {...ICON_SVG}>
      <g fill={COLOR.blinky}>
        <rect x={4} y={2} width={5} height={1} />
        <rect x={9} y={3} width={1} height={5} />
        <rect x={4} y={9} width={5} height={1} />
        <rect x={2} y={5} width={1} height={4} />
        <rect x={2} y={2} width={3} height={1} />
        <rect x={3} y={1} width={1} height={3} />
      </g>
    </svg>
  )
}

export function SoundIcon({ enabled }: { readonly enabled: boolean }) {
  return (
    <svg {...ICON_SVG}>
      <g fill={enabled ? COLOR.pinky : COLOR.mute}>
        <rect x={1} y={4} width={2} height={4} />
        <rect x={3} y={3} width={1} height={6} />
        <rect x={4} y={2} width={2} height={8} />
      </g>
      {enabled ? (
        <g fill={COLOR.inky}>
          <rect x={7} y={4} width={1} height={1} />
          <rect x={8} y={5} width={1} height={2} />
          <rect x={7} y={7} width={1} height={1} />
          <rect x={9} y={2} width={1} height={2} />
          <rect x={10} y={4} width={1} height={4} />
          <rect x={9} y={8} width={1} height={2} />
        </g>
      ) : (
        <g fill={COLOR.blinky}>
          <rect x={7} y={4} width={1} height={1} />
          <rect x={10} y={4} width={1} height={1} />
          <rect x={8} y={5} width={2} height={2} />
          <rect x={7} y={7} width={1} height={1} />
          <rect x={10} y={7} width={1} height={1} />
        </g>
      )}
    </svg>
  )
}

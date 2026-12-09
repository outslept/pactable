import { PACMAN_DEATH_FIRST_FRAME } from "@/lib/constants"
import { FRUIT_PIXELS } from "@/lib/fruit-sprites"
import {
  GHOST_BODY_PATHS,
  GHOST_EYE_PATHS,
  GHOST_FRIGHTENED_FACE_PATH,
  PACMAN_CHEW_PATHS,
  PACMAN_DEATH_PATHS,
} from "@/lib/sprite-paths"
import type { Direction, FruitType, GhostAppearance } from "@/lib/types"

type SpriteSize = "arcade" | "hud"

const PACMAN_COLOR = "#ffff00"
const PACMAN_FINAL_DEATH_COLOR = "#ffb852"

const GHOST_FRIGHTENED_COLOR = "#2121ff"
const GHOST_FLASH_COLOR = "#ffffff"
const GHOST_EYE_WHITE = "#ffffff"
const GHOST_PUPIL_COLOR = "#2121ff"
const GHOST_FRIGHTENED_FACE_COLOR = "#ffb8ae"
const GHOST_FLASH_FACE_COLOR = "#ff0000"

const PACMAN_SIZE_CLASS: Readonly<Record<SpriteSize, string>> = {
  arcade: "w-[34px] h-[34px] min-w-[34px] min-h-[34px]",
  hud: "w-[22px] h-[22px]",
}
const GHOST_SIZE_CLASS: Readonly<Record<SpriteSize, string>> = {
  arcade: "w-[36px] h-[34px] min-w-[36px] min-h-[34px]",
  hud: "w-[22px] h-[20px] min-w-[22px] min-h-[20px]",
}
const FRUIT_SIZE_CLASS: Readonly<Record<SpriteSize, string>> = {
  arcade: "w-[32px] h-[32px] min-w-[32px] min-h-[32px]",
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
  /** 0..2 is the chew cycle, 3..7 is the death animation. */
  readonly frame: number
  readonly size?: SpriteSize
}) {
  const isDying = frame >= PACMAN_DEATH_FIRST_FRAME
  const deathIndex = Math.min(
    PACMAN_DEATH_PATHS.length - 1,
    frame - PACMAN_DEATH_FIRST_FRAME
  )
  const isFinalDeathFrame =
    isDying && deathIndex === PACMAN_DEATH_PATHS.length - 1

  return (
    <svg
      {...DECORATIVE_SVG}
      viewBox="0 0 13 13"
      className={`${PACMAN_SIZE_CLASS[size]} pointer-events-none select-none`}
    >
      <path
        d={
          isDying
            ? PACMAN_DEATH_PATHS[deathIndex]
            : PACMAN_CHEW_PATHS[dir][frame]
        }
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
        <g fill="#00ff00">
          <rect x={3} y={2} width={2} height={8} />
          <rect x={5} y={3} width={2} height={6} />
          <rect x={7} y={4} width={2} height={4} />
          <rect x={9} y={5} width={1} height={2} />
        </g>
      ) : (
        <g fill="#ffff00">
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
      <g fill="#ff0000">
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
      <g fill={enabled ? "#ffb8ff" : "#71717a"}>
        <rect x={1} y={4} width={2} height={4} />
        <rect x={3} y={3} width={1} height={6} />
        <rect x={4} y={2} width={2} height={8} />
      </g>
      {enabled ? (
        <g fill="#00ffff">
          <rect x={7} y={4} width={1} height={1} />
          <rect x={8} y={5} width={1} height={2} />
          <rect x={7} y={7} width={1} height={1} />
          <rect x={9} y={2} width={1} height={2} />
          <rect x={10} y={4} width={1} height={4} />
          <rect x={9} y={8} width={1} height={2} />
        </g>
      ) : (
        <g fill="#ff0000">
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

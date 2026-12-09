import type { Direction } from "@/lib/types"

import { CONTROL_BORDER, FOCUS_RING } from "./control-styles"

interface DPadButton {
  readonly direction: Direction
  readonly label: string
  readonly placement: string
  readonly rotation: string
}

const DPAD_BUTTONS: ReadonlyArray<DPadButton> = [
  {
    direction: "UP",
    label: "Move up",
    placement: "col-start-2 row-start-1",
    rotation: "rotate-0",
  },
  {
    direction: "LEFT",
    label: "Move left",
    placement: "col-start-1 row-start-2",
    rotation: "-rotate-90",
  },
  {
    direction: "DOWN",
    label: "Move down",
    placement: "col-start-2 row-start-2",
    rotation: "rotate-180",
  },
  {
    direction: "RIGHT",
    label: "Move right",
    placement: "col-start-3 row-start-2",
    rotation: "rotate-90",
  },
]

const DPAD_BUTTON_CLASS = `size-14 flex items-center justify-center border-2 bg-black touch-none cursor-pointer transition-colors active:border-pac active:bg-pac/20 ${CONTROL_BORDER} ${FOCUS_RING}`

function ArrowIcon({ rotation }: { readonly rotation: string }) {
  return (
    <svg
      viewBox="0 0 8 8"
      className={`size-6 fill-pac ${rotation}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 1L7 5H5V7H3V5H1Z" />
    </svg>
  )
}

interface TouchControlsProps {
  readonly onDirection: (direction: Direction) => void
}

/** On-screen D-pad, rendered only when the primary pointer is coarse. */
export function TouchControls({ onDirection }: TouchControlsProps) {
  return (
    <div
      role="group"
      aria-label="Direction controls"
      className="hidden pointer-coarse:grid grid-cols-3 gap-1 pt-3 touch-landscape:pt-0"
    >
      {DPAD_BUTTONS.map(({ direction, label, placement, rotation }) => (
        <button
          key={direction}
          type="button"
          aria-label={label}
          // Pointer down gives arcade-grade latency; click covers keyboard and
          // assistive activation, which reports detail === 0.
          onPointerDown={() => onDirection(direction)}
          onClick={(e) => {
            if (e.detail === 0) {
              onDirection(direction)
            }
          }}
          className={`${DPAD_BUTTON_CLASS} ${placement}`}
        >
          <ArrowIcon rotation={rotation} />
        </button>
      ))}
    </div>
  )
}

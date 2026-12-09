"use client"

import { useCallback, useRef } from "react"
import type { PointerEvent as ReactPointerEvent } from "react"

import type { Direction } from "@/lib/types"

/** Finger travel, in CSS pixels, before a drag is read as a swipe. */
const SWIPE_THRESHOLD_PX = 24

interface SwipeAnchor {
  readonly pointerId: number
  readonly x: number
  readonly y: number
}

export interface SwipeHandlers {
  readonly onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void
}

function getSwipeDirection(dx: number, dy: number): Direction | null {
  const absX = Math.abs(dx)
  const absY = Math.abs(dy)

  if (Math.max(absX, absY) < SWIPE_THRESHOLD_PX) {
    return null
  }

  if (absX > absY) {
    return dx > 0 ? "RIGHT" : "LEFT"
  }

  return dy > 0 ? "DOWN" : "UP"
}

/**
 * Turns touch and pen drags into direction commands. A direction is emitted
 * as soon as the finger travels past the threshold, without waiting for the
 * lift, and the anchor then moves to the current point so a single drag can
 * chain several turns. The element that receives these handlers must set
 * `touch-action: none`, otherwise the browser takes over the gesture and
 * cancels the pointer.
 */
export function useSwipeDirection(onSwipe: (direction: Direction) => void): SwipeHandlers {
  const anchorRef = useRef<SwipeAnchor | null>(null)

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    // Desktop players have the keyboard, and a mouse drag would only
    // compete with text selection.
    if (e.pointerType === "mouse") {
      return
    }

    anchorRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY }
  }, [])

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const anchor = anchorRef.current

      if (anchor === null || anchor.pointerId !== e.pointerId) {
        return
      }

      const direction = getSwipeDirection(e.clientX - anchor.x, e.clientY - anchor.y)

      if (direction === null) {
        return
      }

      onSwipe(direction)
      anchorRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY }
    },
    [onSwipe]
  )

  const onPointerEnd = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (anchorRef.current?.pointerId === e.pointerId) {
      anchorRef.current = null
    }
  }, [])

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  }
}

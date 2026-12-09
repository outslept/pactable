import type { SoundEvent } from "../types"
import { INTRO_BASS_NOTES, INTRO_LEAD_NOTES, LEVEL_CLEAR_FANFARE, Z80_FRAME_SEC } from "./notes"
import type { NoteStep } from "./notes"

export type WaveName = "hollow" | "lead"

/** One oscillator whose pitch jumps to the next value once per frame, like the arcade sound chip. */
export interface SteppedTone {
  readonly frequencies: ReadonlyArray<number>
  readonly wave: WaveName
  readonly peakGain: number
  readonly frameSec: number
  readonly delaySec: number
}

export interface ScheduledNote {
  readonly freq: number
  readonly startSec: number
  readonly durationSec: number
  readonly wave: WaveName
  readonly peakGain: number
}

const NO_TONES: ReadonlyArray<SteppedTone> = []
const NO_NOTES: ReadonlyArray<ScheduledNote> = []

/** Events that cut off everything still playing before they start. */
const INTERRUPTING_EVENTS: ReadonlySet<SoundEvent["type"]> = new Set([
  "PACMAN_DEATH",
  "LEVEL_CLEAR",
  "START_MELODY",
])

/** The siren sweeps up on every 4th tick and down otherwise. */
const SIREN_SWEEP_PERIOD = 4

const WAKA_DOWN_FRAMES = [520, 445, 370, 300, 245]
const WAKA_UP_FRAMES = [245, 300, 370, 445, 520]

const SIREN_FRIGHTENED_FRAMES = [148, 196, 252, 318, 390, 165, 225, 310]
const SIREN_UP_FRAMES = [152, 164, 178, 194, 212, 232, 248, 232]
const SIREN_DOWN_FRAMES = [232, 212, 194, 178, 164, 152, 142, 152]

const ENERGIZER_FRAMES = [160, 210, 275, 350, 430, 200, 280, 380, 490]

const EAT_FRUIT_FRAMES = [
  580, 510, 440, 370, 310, 265, 240, 265, 310, 365, 430, 500, 575, 655, 740, 825, 890, 930, 890,
  825,
]

/** A rising zigzag: each frame climbs 31 Hz, with even frames pushed up and odd frames pulled down. */
const EAT_GHOST_FRAMES = Array.from(
  { length: 30 },
  (_, i) => 135 + i * 31 + (i % 2 === 0 ? 22 : -14)
)

const DEATH_SWIRL_COUNT = 5
const DEATH_SWIRL_START_HZ = 790
const DEATH_SWIRL_DROP_HZ = 108
const DEATH_SWIRL_FLOOR_HZ = 110
const DEATH_SWIRL_CURVE = [1.0, 0.92, 0.83, 0.75, 0.68, 0.74, 0.82, 0.89, 0.78, 0.65]
const DEATH_POP_DELAY_SEC = 1.1
const DEATH_POP_FRAMES = [185, 250, 340, 450, 580, 720, 175, 240, 330, 440, 570, 740]

/** Five descending swirls, each following the same wobble curve from a lower starting pitch. */
const DEATH_SWIRL_FRAMES = Array.from({ length: DEATH_SWIRL_COUNT }, (_, swirl) => {
  const top = DEATH_SWIRL_START_HZ - swirl * DEATH_SWIRL_DROP_HZ
  return DEATH_SWIRL_CURVE.map((mult) => Math.max(DEATH_SWIRL_FLOOR_HZ, Math.round(top * mult)))
}).flat()

const WAKA_DOWN_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: WAKA_DOWN_FRAMES,
    wave: "hollow",
    peakGain: 0.085,
    frameSec: 0.015,
    delaySec: 0,
  },
]
const WAKA_UP_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: WAKA_UP_FRAMES,
    wave: "hollow",
    peakGain: 0.085,
    frameSec: 0.015,
    delaySec: 0,
  },
]

const SIREN_FRIGHTENED_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: SIREN_FRIGHTENED_FRAMES,
    wave: "hollow",
    peakGain: 0.04,
    frameSec: 0.016,
    delaySec: 0,
  },
]
const SIREN_UP_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: SIREN_UP_FRAMES,
    wave: "hollow",
    peakGain: 0.032,
    frameSec: 0.019,
    delaySec: 0,
  },
]
const SIREN_DOWN_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: SIREN_DOWN_FRAMES,
    wave: "hollow",
    peakGain: 0.032,
    frameSec: 0.019,
    delaySec: 0,
  },
]

const ENERGIZER_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: ENERGIZER_FRAMES,
    wave: "hollow",
    peakGain: 0.075,
    frameSec: 0.016,
    delaySec: 0,
  },
]
const EAT_GHOST_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: EAT_GHOST_FRAMES,
    wave: "lead",
    peakGain: 0.085,
    frameSec: Z80_FRAME_SEC,
    delaySec: 0,
  },
]
const EAT_FRUIT_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: EAT_FRUIT_FRAMES,
    wave: "lead",
    peakGain: 0.08,
    frameSec: 0.015,
    delaySec: 0,
  },
]
const DEATH_TONES: ReadonlyArray<SteppedTone> = [
  {
    frequencies: DEATH_SWIRL_FRAMES,
    wave: "hollow",
    peakGain: 0.085,
    frameSec: 0.021,
    delaySec: 0.02,
  },
  {
    frequencies: DEATH_POP_FRAMES,
    wave: "lead",
    peakGain: 0.08,
    frameSec: 0.018,
    delaySec: DEATH_POP_DELAY_SEC,
  },
]

interface NoteStyle {
  readonly wave: WaveName
  readonly peakGain: number
  /** Seconds per sixteenth when placing a note's start. */
  readonly stepSec: number
  /** Seconds per sixteenth when sizing a note's length; shorter than `stepSec` leaves a gap between notes. */
  readonly noteSec: number
}

function scheduleNotes(
  steps: ReadonlyArray<NoteStep>,
  { wave, peakGain, stepSec, noteSec }: NoteStyle
): Array<ScheduledNote> {
  return steps.map((step) => ({
    freq: step.freq,
    startSec: step.startSixteenth * stepSec,
    durationSec: step.durationSixteenths * noteSec,
    wave,
    peakGain,
  }))
}

const FANFARE_STEP_SEC = 0.11
const FANFARE_NOTE_SEC = 0.1
const INTRO_STEP_SEC = 0.13

const FANFARE_NOTES = scheduleNotes(LEVEL_CLEAR_FANFARE, {
  wave: "lead",
  peakGain: 0.075,
  stepSec: FANFARE_STEP_SEC,
  noteSec: FANFARE_NOTE_SEC,
})

const INTRO_NOTES = [
  ...scheduleNotes(INTRO_LEAD_NOTES, {
    wave: "lead",
    peakGain: 0.065,
    stepSec: INTRO_STEP_SEC,
    noteSec: INTRO_STEP_SEC * 0.86,
  }),
  ...scheduleNotes(INTRO_BASS_NOTES, {
    wave: "hollow",
    peakGain: 0.055,
    stepSec: INTRO_STEP_SEC,
    noteSec: INTRO_STEP_SEC * 0.82,
  }),
]

export function interruptsPlayback(event: SoundEvent): boolean {
  return INTERRUPTING_EVENTS.has(event.type)
}

/** Stepped-pitch effects for an event; empty for events that are pure music. */
export function getSteppedTones(event: SoundEvent): ReadonlyArray<SteppedTone> {
  switch (event.type) {
    case "WAKA":
      return event.phase === 0 ? WAKA_DOWN_TONES : WAKA_UP_TONES
    case "SIREN":
      if (event.frightened) {
        return SIREN_FRIGHTENED_TONES
      }
      return event.tick % SIREN_SWEEP_PERIOD === 0 ? SIREN_UP_TONES : SIREN_DOWN_TONES
    case "EAT_ENERGIZER":
      return ENERGIZER_TONES
    case "EAT_GHOST":
      return EAT_GHOST_TONES
    case "EAT_FRUIT":
      return EAT_FRUIT_TONES
    case "PACMAN_DEATH":
      return DEATH_TONES
    case "LEVEL_CLEAR":
    case "START_MELODY":
      return NO_TONES
  }
}

/** Melodic notes for an event; empty for sound effects. */
export function getScheduledNotes(event: SoundEvent): ReadonlyArray<ScheduledNote> {
  switch (event.type) {
    case "LEVEL_CLEAR":
      return FANFARE_NOTES
    case "START_MELODY":
      return INTRO_NOTES
    default:
      return NO_NOTES
  }
}

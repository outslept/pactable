import type { SoundEvent } from "../types"
import { getScheduledNotes, getSteppedTones, interruptsPlayback } from "./events"
import type { ScheduledNote, SteppedTone, WaveName } from "./events"

declare global {
  interface Window {
    /** Prefixed constructor that Safari before 14.1 exposes instead of `AudioContext`. */
    webkitAudioContext?: typeof AudioContext
  }
}

/** Sine-term amplitudes per harmonic (slot 0 is DC) that approximate the arcade's wavetable voices. */
const HOLLOW_HARMONICS = [0, 1.0, 0.0, 0.35, 0.0, 0.12]
const LEAD_HARMONICS = [0, 1.0, 0.45, 0.33, 0.15, 0.2, 0.08, 0.14]

/** Exponential ramps cannot reach zero, so silence is a very small positive gain. */
const SILENCE = 0.0001

/** Extra time before the oscillator is stopped, so the release tail is not cut off. */
const STOP_PADDING_SEC = 0.005

const STEPPED_ATTACK_SEC = 0.004
const STEPPED_RELEASE_SEC = 0.008
const STEPPED_MIN_HOLD_START_SEC = 0.005

const NOTE_ATTACK_SEC = 0.006

/** Fraction of a note's length after which the gain drops from its peak to the sustain level. */
const NOTE_SUSTAIN_POINT = 0.75
const NOTE_SUSTAIN_LEVEL = 0.85

interface AudioEngine {
  readonly ctx: AudioContext
  readonly waves: Readonly<Record<WaveName, PeriodicWave>>
}

interface Voice {
  readonly osc: OscillatorNode
  readonly gain: GainNode
}

function createWave(ctx: AudioContext, harmonics: ReadonlyArray<number>): PeriodicWave {
  return ctx.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics))
}

class ArcadeSoundSynthesizer {
  private engine: AudioEngine | null = null
  private enabled = true
  private readonly activeNodes = new Set<AudioScheduledSourceNode>()

  /**
   * Browsers keep audio locked until a user gesture. The first key press or
   * pointer down creates and resumes the context. Returns a cleanup function.
   */
  public listenForUnlock(): () => void {
    const unlock = () => {
      this.getEngine()
    }

    window.addEventListener("keydown", unlock, { once: true, passive: true })
    window.addEventListener("pointerdown", unlock, {
      once: true,
      passive: true,
    })

    return () => {
      window.removeEventListener("keydown", unlock)
      window.removeEventListener("pointerdown", unlock)
    }
  }

  public setEnabled(next: boolean): void {
    this.enabled = next

    if (!next) {
      this.stopAll()
    }
  }

  public stopAll(): void {
    for (const node of this.activeNodes) {
      try {
        node.stop()
      } catch {
        // Some engines throw InvalidStateError for a node that has already ended.
        // The node is silent either way, so the error carries no information.
      }
    }

    this.activeNodes.clear()
  }

  public playEvents(events: ReadonlyArray<SoundEvent>): void {
    if (!this.enabled || events.length === 0) {
      return
    }

    const engine = this.getEngine()

    if (!engine) {
      return
    }

    for (const event of events) {
      this.play(engine, event)
    }
  }

  private getEngine(): AudioEngine | null {
    if (!this.enabled || typeof window === "undefined") {
      return null
    }

    if (!this.engine) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext

      if (!AudioCtx) {
        return null
      }

      const ctx = new AudioCtx()

      this.engine = {
        ctx,
        waves: {
          hollow: createWave(ctx, HOLLOW_HARMONICS),
          lead: createWave(ctx, LEAD_HARMONICS),
        },
      }
    }

    if (this.engine.ctx.state === "suspended") {
      this.engine.ctx.resume().catch(() => {
        // Rejected until the page has received a user gesture; the next gesture retries.
      })
    }

    return this.engine
  }

  private play(engine: AudioEngine, event: SoundEvent): void {
    if (interruptsPlayback(event)) {
      this.stopAll()
    }

    for (const tone of getSteppedTones(event)) {
      this.playSteppedTone(engine, tone)
    }

    for (const note of getScheduledNotes(event)) {
      this.playNote(engine, note)
    }
  }

  /** Creates, wires and schedules an oscillator; the caller shapes its pitch and gain. */
  private createVoice(
    { ctx, waves }: AudioEngine,
    wave: WaveName,
    startTime: number,
    endTime: number
  ): Voice {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.setPeriodicWave(waves[wave])
    osc.connect(gain)
    gain.connect(ctx.destination)

    this.activeNodes.add(osc)
    osc.onended = () => this.activeNodes.delete(osc)

    osc.start(startTime)
    osc.stop(endTime + STOP_PADDING_SEC)

    return { osc, gain }
  }

  private playSteppedTone(
    engine: AudioEngine,
    { frequencies, wave, peakGain, frameSec, delaySec }: SteppedTone
  ): void {
    if (frequencies.length === 0) {
      return
    }

    const start = engine.ctx.currentTime + delaySec
    const duration = frequencies.length * frameSec
    const { osc, gain } = this.createVoice(engine, wave, start, start + duration)

    frequencies.forEach((freq, i) => {
      osc.frequency.setValueAtTime(freq, start + i * frameSec)
    })

    gain.gain.setValueAtTime(SILENCE, start)
    gain.gain.linearRampToValueAtTime(peakGain, start + STEPPED_ATTACK_SEC)
    gain.gain.setValueAtTime(
      peakGain,
      Math.max(start + STEPPED_MIN_HOLD_START_SEC, start + duration - STEPPED_RELEASE_SEC)
    )
    gain.gain.exponentialRampToValueAtTime(SILENCE, start + duration)
  }

  private playNote(
    engine: AudioEngine,
    { freq, startSec, durationSec, wave, peakGain }: ScheduledNote
  ): void {
    const start = engine.ctx.currentTime + startSec
    const { osc, gain } = this.createVoice(engine, wave, start, start + durationSec)

    osc.frequency.setValueAtTime(freq, start)

    gain.gain.setValueAtTime(SILENCE, start)
    gain.gain.linearRampToValueAtTime(peakGain, start + NOTE_ATTACK_SEC)
    gain.gain.setValueAtTime(
      peakGain * NOTE_SUSTAIN_LEVEL,
      start + durationSec * NOTE_SUSTAIN_POINT
    )
    gain.gain.exponentialRampToValueAtTime(SILENCE, start + durationSec)
  }
}

export const arcadeSound = new ArcadeSoundSynthesizer()

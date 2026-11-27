/** Pulse timing read from the trace, for parts whose behaviour depends on it: servos and passive buzzers. */
import type { TraceEvent } from '../project/types'

export interface PinTiming {
  value: number
  riseUs: number | null
  /** Width of the last complete high pulse. */
  highUs: number | null
  /** Time between the last two rising edges. */
  periodUs: number | null
  edgeUs: number
}
export type Timing = Record<string, PinTiming>

/** Fold new events into per-pin timing. Returns the same object when no digital edge arrived. */
export function trackTiming(timing: Timing, events: TraceEvent[]): Timing {
  let next = timing
  for (const event of events) {
    if (!event.pin || event.value == null) continue
    const previous = next[event.pin]
    if (previous && previous.value === event.value) continue
    if (next === timing) next = { ...timing }
    const rising = event.value === 1 && previous !== undefined
    next[event.pin] = {
      value: event.value,
      // A level that was merely present when recording began is not an observed rising edge.
      riseUs: rising ? event.timeUs : previous?.riseUs ?? null,
      highUs: event.value === 0 && previous?.riseUs != null ? event.timeUs - previous.riseUs : previous?.highUs ?? null,
      periodUs: rising && previous.riseUs != null ? event.timeUs - previous.riseUs : previous?.periodUs ?? null,
      edgeUs: event.timeUs,
    }
  }
  return next
}

/** Pulse widths the Arduino Servo library uses for 0 and 180 degrees. */
export const SERVO_MIN_US = 544, SERVO_MAX_US = 2400
export type ServoReading =
  | { state: 'angle'; angle: number; pulseUs: number }
  /** No recent pulses: a real servo stays where it last was, so the last commanded angle is kept. */
  | { state: 'idle'; angle: number | null }
  | { state: 'invalid'; reason: string }

/** The angle a hobby servo would be commanded to by the latest pulses. A servo needs a roughly 50 Hz frame. */
export function servoReading(timing: PinTiming | undefined, nowUs: number): ServoReading {
  if (!timing || timing.highUs == null) return { state: 'idle', angle: null }
  const angle = Math.min(180, Math.max(0, ((timing.highUs - SERVO_MIN_US) / (SERVO_MAX_US - SERVO_MIN_US)) * 180))
  const inRange = timing.highUs >= 400 && timing.highUs <= 2600
  if (nowUs - timing.edgeUs > 100_000) return { state: 'idle', angle: inRange ? angle : null }
  if (timing.periodUs != null && (timing.periodUs < 10_000 || timing.periodUs > 30_000)) return { state: 'invalid', reason: 'pulses do not repeat at about 50 Hz' }
  if (!inRange) return { state: 'invalid', reason: 'pulse width is outside the servo range' }
  return { state: 'angle', angle, pulseUs: timing.highUs }
}

/** Audible frequency of the square wave on a pin, or null when it is steady or outside the audible range. */
export function toneFrequency(timing: PinTiming | undefined, nowUs: number): number | null {
  if (!timing || timing.periodUs == null || timing.riseUs == null || timing.periodUs <= 0) return null
  if (nowUs - timing.edgeUs > Math.max(2 * timing.periodUs, 12_000)) return null // The wave stopped.
  const frequency = 1e6 / timing.periodUs
  return frequency >= 31 && frequency <= 20_000 ? frequency : null
}

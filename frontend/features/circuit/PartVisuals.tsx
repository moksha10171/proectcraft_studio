/** Live behaviour of parts driven by pulse timing. Each status is derived from the trace, never invented. */
import type { Part } from '../project/types'
import type { SignalDrive } from './graph'
import { servoReading, toneFrequency, type Timing } from '../execution/pulses'

export interface PartStatus {
  /** Short line shown on the part. */
  text: string
  /** Sentence for assistive technology. */
  description: string
  angle?: number | null
  frequency?: number | null
}

export function signalStatus(part: Part, drive: SignalDrive | undefined, timing: Timing, nowUs: number, running: boolean): PartStatus | null {
  if (!running || !drive) return null
  if (part.kind === 'servo') {
    if (!drive.powered) return { text: `${drive.pin} · unpowered`, description: `Servo signal on ${drive.pin} but no power, so it cannot move`, angle: null }
    const reading = servoReading(timing[drive.pin], nowUs)
    if (reading.state === 'invalid') return { text: `${drive.pin} · bad signal`, description: `Not a servo signal on ${drive.pin}: ${reading.reason}`, angle: null }
    if (reading.angle === null) return { text: `${drive.pin} · no signal`, description: `No servo pulses on ${drive.pin} yet`, angle: null }
    const degrees = Math.round(reading.angle)
    return { text: `${drive.pin} · ${degrees}°${reading.state === 'idle' ? ' held' : ''}`, description: `Servo at ${degrees} degrees, driven by ${drive.pin}`, angle: reading.angle }
  }
  if (part.kind === 'buzzer') {
    const frequency = toneFrequency(timing[drive.pin], nowUs)
    return frequency === null
      ? { text: `${drive.pin} · silent`, description: `Buzzer silent, driven by ${drive.pin}`, frequency }
      : { text: `${drive.pin} · ${Math.round(frequency)} Hz`, description: `Buzzer sounding ${Math.round(frequency)} hertz, driven by ${drive.pin}`, frequency }
  }
  return null
}

/** Horn pointing left at 0 degrees and right at 180 degrees. */
export function ServoBadge({ x, y, angle }: { x: number; y: number; angle: number | null | undefined }) {
  const radians = Math.PI - ((angle ?? 90) * Math.PI) / 180
  return <g aria-hidden="true">
    <circle cx={x} cy={y} r="15" className="servo-body" />
    <line x1={x} y1={y} x2={x + 13 * Math.cos(radians)} y2={y - 13 * Math.sin(radians)} className={angle == null ? 'servo-horn idle' : 'servo-horn'} />
    <circle cx={x} cy={y} r="3" className="servo-hub" />
  </g>
}

export function BuzzerBadge({ x, y, active }: { x: number; y: number; active: boolean }) {
  return <g aria-hidden="true">
    <circle cx={x} cy={y} r="10" className="buzzer-body" /><circle cx={x} cy={y} r="3" className="buzzer-hole" />
    {active && <path d={`M${x + 13} ${y - 7} q6 7 0 14 M${x + 18} ${y - 11} q9 11 0 22`} className="buzzer-waves" />}
  </g>
}

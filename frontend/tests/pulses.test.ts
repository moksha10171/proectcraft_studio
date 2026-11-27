import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { UnoEngine } from '../features/execution/avr-engine'
import { PythonEngine, type PyodideLoader } from '../features/execution/python-engine'
import { runBatch } from '../features/execution/batch'
import { servoReading, toneFrequency, trackTiming, type Timing } from '../features/execution/pulses'
import { signalDrives } from '../features/circuit/graph'
import type { Circuit, TraceEvent } from '../features/project/types'

const require = createRequire(import.meta.url)
let shared: Promise<unknown> | undefined
const load: PyodideLoader = async () => (await (shared ||= import('pyodide').then(m => m.loadPyodide({ indexURL: path.dirname(require.resolve('pyodide/package.json')) })))) as never
const pulse = (pin: string, start: number, high: number, period: number, count: number): TraceEvent[] =>
  [{ timeUs: 0, pin, value: 0 }, ...Array.from({ length: count }, (_, i) => [{ timeUs: start + i * period, pin, value: 1 }, { timeUs: start + i * period + high, pin, value: 0 }]).flat()]

test('servo readings follow pulse width, hold when pulses stop and reject non-servo signals', () => {
  const timing = trackTiming({}, pulse('D9', 1000, 1472, 20_000, 3))
  const now = timing.D9.edgeUs
  const reading = servoReading(timing.D9, now)
  assert.equal(reading.state, 'angle')
  assert.ok(reading.state === 'angle' && Math.abs(reading.angle - 90) < 0.01)
  const held = servoReading(timing.D9, now + 500_000)
  assert.ok(held.state === 'idle' && Math.abs(held.angle! - 90) < 0.01)
  assert.deepEqual(servoReading(undefined, 0), { state: 'idle', angle: null })
  const pwm = trackTiming({}, pulse('D9', 100, 1000, 2040, 5))
  assert.equal(servoReading(pwm.D9, pwm.D9.edgeUs).state, 'invalid', '490 Hz analogWrite is not a servo signal')
  const wide = trackTiming({}, pulse('D9', 100, 5000, 20_000, 3))
  assert.equal(servoReading(wide.D9, wide.D9.edgeUs).state, 'invalid')
  const ends = (high: number) => { const t = trackTiming({}, pulse('D9', 100, high, 20_000, 2)); const r = servoReading(t.D9, t.D9.edgeUs); return r.state === 'angle' ? Math.round(r.angle) : r.state }
  assert.deepEqual([ends(544), ends(2400), ends(500), ends(2500)], [0, 180, 0, 180])
})

test('tone frequency needs a running audible square wave, and timing is stable without new edges', () => {
  const timing = trackTiming({}, pulse('D8', 100, 500, 1000, 4))
  assert.equal(toneFrequency(timing.D8, timing.D8.edgeUs), 1000)
  assert.equal(toneFrequency(timing.D8, timing.D8.edgeUs + 100_000), null, 'the wave stopped')
  const blink = trackTiming({}, pulse('D13', 100, 500_000, 1_000_000, 3))
  assert.equal(toneFrequency(blink.D13, blink.D13.edgeUs), null, '1 Hz is not a tone')
  const same: Timing = trackTiming(timing, [{ timeUs: 9, serial: 'x' }, { timeUs: 10, pin: 'A0', volts: 1 }])
  assert.equal(same, timing)
})

test('signal drives need power for servos and a ground leg for buzzers', () => {
  const parts: Circuit['parts'] = ['servo1', 'servo2', 'buzzer1', 'buzzer2'].map(id => ({ id, kind: id.startsWith('servo') ? 'servo' : 'buzzer', label: id, x: 0, y: 0, value: '' }))
  const circuit: Circuit = { parts, nets: [
    { id: 'p', label: '', terminals: ['board:5V', 'servo1:VCC'] }, { id: 'g', label: '', terminals: ['board:GND', 'servo1:GND', 'buzzer1:+'] },
    { id: 's1', label: '', terminals: ['board:D9', 'servo1:SIG'] }, { id: 's2', label: '', terminals: ['board:D10', 'servo2:SIG'] },
    { id: 'b1', label: '', terminals: ['board:D8', 'buzzer1:-'] }, { id: 'b2', label: '', terminals: ['board:D7', 'buzzer2:+'] }] }
  assert.deepEqual(signalDrives(circuit), { servo1: { pin: 'D9', powered: true }, servo2: { pin: 'D10', powered: false }, buzzer1: { pin: 'D8', powered: true } })
})

const servoHex = process.env.PROJECTCRAFT_SERVO_HEX_FIXTURE
test('real servo firmware: the pot position sets a 20 ms pulse train whose width matches the angle', { skip: !servoHex }, () => {
  const run = (volts: number) => {
    const engine = new UnoEngine(fs.readFileSync(servoHex!, 'utf8'))
    engine.analog(0, volts)
    const result = runBatch(engine, 1)
    const timing = trackTiming({}, result.events)
    return { timing, result, reading: servoReading(timing.D9, result.durationUs) }
  }
  for (const [volts, angle] of [[0, 0], [2.5, 90], [5, 180]]) {
    const { reading, timing, result } = run(volts)
    assert.equal(reading.state, 'angle', `${volts} V → ${JSON.stringify(reading)}`)
    assert.ok(reading.state === 'angle' && Math.abs(reading.angle - angle) < 2, `${volts} V → ${JSON.stringify(reading)}`)
    assert.ok(Math.abs(timing.D9.periodUs! - 20_000) < 100, `period ${timing.D9.periodUs}`)
    assert.match(result.events.map(e => e.serial || '').join(''), new RegExp(`angle=${volts === 2.5 ? '90' : angle}\\b`))
  }
})

const buzzerHex = process.env.PROJECTCRAFT_BUZZER_HEX_FIXTURE
test('real tone() firmware plays the four notes at their frequencies', { skip: !buzzerHex }, () => {
  const engine = new UnoEngine(fs.readFileSync(buzzerHex!, 'utf8'))
  let timing: Timing = {}
  const heard: number[] = []
  let silent = false
  for (let ms = 0; ms < 2200; ms += 10) {
    engine.run(10_000)
    timing = trackTiming(timing, engine.drain())
    const f = toneFrequency(timing.D8, engine.timeUs)
    if (f === null) { silent = true; continue }
    const note = [262, 330, 392, 523].find(n => Math.abs(n - f) / n < 0.01)
    if (note && heard.at(-1) !== note) heard.push(note)
  }
  assert.deepEqual(heard, [262, 330, 392, 523])
  assert.ok(silent, 'the gaps between notes are silent')
})

test('gpiozero AngularServo and TonalBuzzer produce measurable pulses', { timeout: 120_000 }, async () => {
  const source = `from time import sleep
from gpiozero import AngularServo, TonalBuzzer
servo = AngularServo(18, min_angle=0, max_angle=180, min_pulse_width=0.000544, max_pulse_width=0.0024)
for a in (0, 90, 180, 45):
    servo.angle = a
    sleep(0.5)
servo.detach()
buzzer = TonalBuzzer(12)
buzzer.play("A4"); sleep(0.5)
buzzer.play(523.25); sleep(0.5)
buzzer.stop(); sleep(0.5)
try:
    buzzer.play(2000)
except ValueError as e:
    print("range", "outside" in str(e))
try:
    servo.angle = 400
except ValueError:
    print("angle rejected")
`
  const engine = await PythonEngine.create([{ name: 'main.py', content: source }], load)
  let timing: Timing = {}
  const events: TraceEvent[] = []
  const at: Record<number, string> = {}
  for (let ms = 10; ms <= 3600; ms += 10) {
    engine.run(10_000)
    const frame = engine.drain(); events.push(...frame); timing = trackTiming(timing, frame)
    if (ms % 500 === 400) { const s = servoReading(timing.GPIO18, engine.timeUs); at[ms] = `${s.state === 'angle' ? Math.round(s.angle) : s.state}/${Math.round(toneFrequency(timing.GPIO12, engine.timeUs) ?? 0)}` }
  }
  assert.deepEqual([at[400], at[900], at[1400], at[1900]].map(v => v.split('/')[0]), ['0', '90', '180', '45'])
  assert.equal(at[2400].split('/')[1], '440'); assert.equal(at[2900].split('/')[1], '523'); assert.equal(at[3400].split('/')[1], '0')
  // Every servo pulse has one of the commanded widths: changes land on cycle boundaries, never stretching a pulse.
  const edges = events.filter(e => e.pin === 'GPIO18')
  const widths = new Set(edges.flatMap((e, i) => e.value === 0 && edges[i - 1]?.value === 1 ? [Math.round((e.timeUs - edges[i - 1].timeUs) / 10) * 10] : []))
  assert.deepEqual([...widths].sort((a, b) => a - b), [540, 1010, 1470, 2400])
  assert.equal(events.map(e => e.serial || '').join(''), 'range True\nangle rejected\n')
})

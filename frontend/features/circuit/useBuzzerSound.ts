import { useEffect, useRef } from 'react'

/** Play a quiet square wave at the buzzer's measured frequency; null is silence. Enable only after a user gesture. */
export function useBuzzerSound(frequency: number | null) {
  const audio = useRef<{ context: AudioContext; oscillator: OscillatorNode; gain: GainNode } | null>(null)
  useEffect(() => {
    if (frequency === null) { if (audio.current) audio.current.gain.gain.value = 0; return }
    if (!audio.current) {
      const context = new AudioContext(), oscillator = context.createOscillator(), gain = context.createGain()
      oscillator.type = 'square'; gain.gain.value = 0
      oscillator.connect(gain).connect(context.destination); oscillator.start()
      audio.current = { context, oscillator, gain }
    }
    void audio.current.context.resume()
    audio.current.oscillator.frequency.value = frequency
    audio.current.gain.gain.value = 0.03
  }, [frequency])
  useEffect(() => () => { void audio.current?.context.close(); audio.current = null }, [])
}

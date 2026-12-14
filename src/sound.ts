let context: AudioContext | undefined

export function play(notes: number[]) {
  if (!window.AudioContext) return
  context ??= new AudioContext()
  const ctx = context
  if (ctx.state === 'suspended') void ctx.resume()
  notes.forEach((hz, index) => {
    const start = ctx.currentTime + index * 0.105
    const tone = ctx.createOscillator()
    const gain = ctx.createGain()
    tone.frequency.value = hz
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.09, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32)
    tone.connect(gain).connect(ctx.destination)
    tone.start(start)
    tone.stop(start + 0.35)
  })
}

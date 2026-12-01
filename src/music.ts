const Level = 0.2
const Silence = 0.0001
const FadeIn = 1.2
const Attack = 0.018
const Tail = 0.04
const Tempo = 80
const Eighth = 60 / Tempo / 2
const LoopSteps = 64
const Bar = 8
const Ahead = 0.9
const Pump = 200
const Melody = 0.14
const Partial = 0.22
const PartialDur = 0.55
const Pad = 0.045
const MelodyHold = 0.92
const PadHold = 1.04

const C3 = 130.81
const E3 = 164.81
const F3 = 174.61
const G3 = 196
const A3 = 220
const B3 = 246.94
const C4 = 261.63
const D4 = 293.66
const E4 = 329.63
const G4 = 392
const A4 = 440
const B4 = 493.88
const C5 = 523.25
const D5 = 587.33

type Part = 'box' | 'pad'

type Note = {
    step: number
    freq: number
    steps: number
    gain: number
    part: Part
}

let music: AudioContext | null = null
let output: GainNode | null = null
let failed = false
let playing = false
let origin = 0
let nextStep = 0

const Score = tune()

export function startMusic(): void {
    if (playing || failed) return
    const ctx = open()
    if (!ctx || !output) return
    playing = true
    const now = ctx.currentTime
    origin = now + 0.06
    output.gain.setValueAtTime(Silence, now)
    output.gain.exponentialRampToValueAtTime(Level, now + FadeIn)
    pump()
    window.setInterval(pump, Pump)
}

function open(): AudioContext | null {
    if (failed) return null
    try {
        if (!music) {
            music = new AudioContext()
            output = music.createGain()
            output.gain.value = Silence
            output.connect(music.destination)
        }
        if (music.state === 'suspended') void music.resume()
        return music
    } catch {
        failed = true
        return null
    }
}

function pump(): void {
    const ctx = music
    if (!ctx || !output) return
    const horizon = ctx.currentTime + Ahead
    while (origin + nextStep * Eighth < horizon) {
        const when = origin + nextStep * Eighth
        const step = nextStep % LoopSteps
        nextStep++
        if (when < ctx.currentTime) continue
        for (const note of Score) {
            if (note.step !== step) continue
            const dur = note.steps * Eighth * (note.part === 'pad' ? PadHold : MelodyHold)
            if (note.part === 'box') chime(ctx, note.freq, when, dur, note.gain)
            else tone(ctx, note.freq, when, dur, note.gain, 'triangle')
        }
    }
}

function chime(ctx: AudioContext, freq: number, when: number, dur: number, gain: number): void {
    tone(ctx, freq, when, dur, gain, 'sine')
    tone(ctx, freq * 2, when, dur * PartialDur, gain * Partial, 'sine')
}

function tone(ctx: AudioContext, freq: number, when: number, dur: number, gain: number, shape: OscillatorType): void {
    if (!output || gain <= 0 || dur <= Attack) return
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = shape
    osc.frequency.setValueAtTime(freq, when)
    amp.gain.setValueAtTime(Silence, when)
    amp.gain.exponentialRampToValueAtTime(Math.max(Silence, gain), when + Attack)
    amp.gain.exponentialRampToValueAtTime(Silence, when + dur)
    osc.connect(amp)
    amp.connect(output)
    osc.start(when)
    osc.stop(when + dur + Tail)
}

function tune(): Note[] {
    const notes: Note[] = []
    const sing = (step: number, freq: number, steps: number) => {
        notes.push({ step, freq, steps, gain: Melody, part: 'box' })
    }
    const bed = (step: number, freqs: readonly number[]) => {
        for (const freq of freqs) notes.push({ step, freq, steps: Bar, gain: Pad, part: 'pad' })
    }
    sing(0, E4, 2)
    sing(2, G4, 2)
    sing(4, C5, 4)
    sing(8, B4, 2)
    sing(10, A4, 2)
    sing(12, G4, 4)
    sing(16, A4, 2)
    sing(18, B4, 2)
    sing(20, C5, 2)
    sing(22, G4, 2)
    sing(24, E4, 2)
    sing(26, D4, 2)
    sing(28, C4, 4)
    sing(32, E4, 2)
    sing(34, G4, 2)
    sing(36, D5, 4)
    sing(40, C5, 2)
    sing(42, B4, 2)
    sing(44, A4, 4)
    sing(48, G4, 2)
    sing(50, A4, 2)
    sing(52, G4, 2)
    sing(54, E4, 2)
    sing(56, D4, 2)
    sing(58, C4, 6)
    bed(0, [C3, E3, G3])
    bed(8, [A3, C4, E4])
    bed(16, [F3, A3, C4])
    bed(24, [C3, E3, G3])
    bed(32, [C3, E3, G3])
    bed(40, [F3, A3, C4])
    bed(48, [G3, B3, D4])
    bed(56, [C3, E3, G3])
    return notes
}

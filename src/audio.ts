const Master = 0.32
const Silence = 0.0001
const Attack = 0.012
const Tail = 0.03
const Harmonic = 0.28
const HarmonicDur = 0.62
const Overtone = 0.08
const OvertoneDur = 0.35

const SelectLow = 698
const SelectHigh = 1175
const SelectGap = 0.02
const SelectGain = 0.07
const SelectSecond = 0.7
const SelectDur = 0.12

const ThudBody = 146
const ThudLow = 86
const ThudGain = 0.11
const ThudLowGain = 0.07
const ThudDur = 0.12
const ThudNoiseGain = 0.06
const ThudNoiseDur = 0.07
const ThudCutoff = 240

const SealNotes = [523.25, 659.25, 783.99, 1046.5]
const SealStep = 0.075
const SealDur = 0.62
const SealGain = 0.05

const ScoreNotes = [587.33, 739.99, 880, 1174.66]
const ScoreStep = 0.048
const ScoreDur = 0.85
const ScoreGain = 0.06
const ScoreSpark = 1567.98
const ScoreSparkAt = 0.22
const ScoreSparkDur = 0.5
const ScoreSparkGain = 0.035

const ChimeNotes = [1567.98, 1760, 1975.53, 2093, 2349.32]
const ChimeFifth = 1.5
const ChimeDur = 0.42
const ChimeGain = 0.05
const ChimeFifthAt = 0.012
const ChimeFifthGain = 0.35
const ChimeFifthDur = 0.7

const HoldNotes = [1567.98, 1975.53, 2349.32, 2793.83]
const HoldLevel = 0.02
const HoldAttack = 0.22
const HoldRelease = 0.14
const HoldTremolo = 5.2
const HoldTremoloDepth = 0.007
const HoldVoice = 0.16
const HoldVoiceLift = 0.04
const PlinkNotes = [2093, 2349.32, 2637, 3135.96, 3520]
const PlinkHigh = 2637
const PlinkGain = 0.028
const PlinkDur = 0.18
const PlinkSoon = 90
const PlinkGap = 150
const PlinkJitter = 200
const PlinkPair = 0.4
const PlinkFifth = 1.5
const PlinkPairAt = 0.03
const PlinkPairGain = 0.45
const PlinkPairDur = 0.75
const StopDelay = 180

let audio: AudioContext | null = null
let master: GainNode | null = null
let failed = false
let holding = false
let holdGain: GainNode | null = null
let holdVoices: OscillatorNode[] = []
let plinkTimer: number | null = null
let thudNoise: AudioBuffer | null = null
let chimeAt = 0

function ensure(): AudioContext | null {
    if (failed) return null
    try {
        if (!audio) {
            audio = new AudioContext()
            master = audio.createGain()
            master.gain.value = Master
            master.connect(audio.destination)
        }
        if (audio.state === 'suspended') void audio.resume()
        return audio
    } catch {
        failed = true
        return null
    }
}

export function primeAudio(): void {
    ensure()
}

function tone(freq: number, when: number, dur: number, gain: number, shape: OscillatorType): void {
    const ctx = ensure()
    if (!ctx || !master || gain <= 0 || dur <= Attack) return
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = shape
    osc.frequency.setValueAtTime(freq, when)
    amp.gain.setValueAtTime(Silence, when)
    amp.gain.exponentialRampToValueAtTime(Math.max(Silence, gain), when + Attack)
    amp.gain.exponentialRampToValueAtTime(Silence, when + dur)
    osc.connect(amp)
    amp.connect(master)
    osc.start(when)
    osc.stop(when + dur + Tail)
}

function bell(freq: number, when: number, dur: number, gain: number): void {
    tone(freq, when, dur, gain, 'sine')
    tone(freq * 2, when, dur * HarmonicDur, gain * Harmonic, 'sine')
    tone(freq * 3, when, dur * OvertoneDur, gain * Overtone, 'triangle')
}

export function playSelect(): void {
    const ctx = ensure()
    if (!ctx) return
    const now = ctx.currentTime
    bell(SelectLow, now, SelectDur, SelectGain)
    bell(SelectHigh, now + SelectGap, SelectDur, SelectGain * SelectSecond)
}

export function playPlace(): void {
    const ctx = ensure()
    if (!ctx || !master) return
    const now = ctx.currentTime
    tone(ThudBody, now, ThudDur, ThudGain, 'sine')
    tone(ThudLow, now, ThudDur, ThudLowGain, 'triangle')
    const buffer = noiseBurst(ctx)
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(ThudCutoff, now)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(ThudNoiseGain, now)
    amp.gain.exponentialRampToValueAtTime(Silence, now + ThudNoiseDur)
    noise.connect(filter)
    filter.connect(amp)
    amp.connect(master)
    noise.start(now)
    noise.stop(now + ThudNoiseDur + Tail)
}

function noiseBurst(ctx: AudioContext): AudioBuffer {
    if (thudNoise && thudNoise.sampleRate === ctx.sampleRate) return thudNoise
    const frames = Math.max(1, Math.floor(ctx.sampleRate * ThudNoiseDur))
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < frames; i++) {
        const env = 1 - i / frames
        data[i] = (Math.random() * 2 - 1) * env * env
    }
    thudNoise = buffer
    return buffer
}

export function playSeal(): void {
    const ctx = ensure()
    if (!ctx) return
    const now = ctx.currentTime
    for (let i = 0; i < SealNotes.length; i++) {
        const freq = SealNotes[i]
        if (freq) bell(freq, now + i * SealStep, SealDur, SealGain)
    }
}

export function playScore(): void {
    const ctx = ensure()
    if (!ctx) return
    const now = ctx.currentTime
    for (let i = 0; i < ScoreNotes.length; i++) {
        const freq = ScoreNotes[i]
        if (freq) bell(freq, now + i * ScoreStep, ScoreDur, ScoreGain)
    }
    bell(ScoreSpark, now + ScoreSparkAt, ScoreSparkDur, ScoreSparkGain)
}

export function playChime(): void {
    const ctx = ensure()
    if (!ctx) return
    const freq = ChimeNotes[chimeAt % ChimeNotes.length] ?? ChimeNotes[0]
    if (!freq) return
    chimeAt++
    const now = ctx.currentTime
    bell(freq, now, ChimeDur, ChimeGain)
    bell(freq * ChimeFifth, now + ChimeFifthAt, ChimeDur * ChimeFifthDur, ChimeGain * ChimeFifthGain)
}

export function startHold(): void {
    const ctx = ensure()
    if (!ctx || !master || holding) return
    holding = true
    const bed = ctx.createGain()
    bed.gain.setValueAtTime(Silence, ctx.currentTime)
    bed.gain.exponentialRampToValueAtTime(HoldLevel, ctx.currentTime + HoldAttack)
    bed.connect(master)
    holdGain = bed
    holdVoices = HoldNotes.map((freq, i) => {
        const osc = ctx.createOscillator()
        const amp = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq
        amp.gain.value = HoldVoice + (i % 2) * HoldVoiceLift
        osc.connect(amp)
        amp.connect(bed)
        osc.start()
        return osc
    })
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.frequency.value = HoldTremolo
    depth.gain.value = HoldTremoloDepth
    lfo.connect(depth)
    depth.connect(bed.gain)
    lfo.start()
    holdVoices.push(lfo)
    plinkTimer = window.setTimeout(queuePlink, PlinkSoon)
}

function queuePlink(): void {
    plinkTimer = null
    if (!holding) return
    const ctx = ensure()
    if (ctx) {
        const freq = PlinkNotes[Math.floor(Math.random() * PlinkNotes.length)] ?? PlinkHigh
        const now = ctx.currentTime
        bell(freq, now, PlinkDur, PlinkGain)
        if (Math.random() < PlinkPair) bell(freq * PlinkFifth, now + PlinkPairAt, PlinkDur * PlinkPairDur, PlinkGain * PlinkPairGain)
    }
    plinkTimer = window.setTimeout(queuePlink, PlinkGap + Math.random() * PlinkJitter)
}

export function stopHold(): void {
    if (!holding) return
    holding = false
    if (plinkTimer !== null) {
        window.clearTimeout(plinkTimer)
        plinkTimer = null
    }
    const ctx = audio
    const bed = holdGain
    const voices = holdVoices
    holdGain = null
    holdVoices = []
    if (ctx && bed) {
        const now = ctx.currentTime
        bed.gain.cancelScheduledValues(now)
        bed.gain.setValueAtTime(Math.max(Silence, bed.gain.value), now)
        bed.gain.exponentialRampToValueAtTime(Silence, now + HoldRelease)
    }
    window.setTimeout(() => {
        for (const voice of voices) {
            try {
                voice.stop()
            } catch {
                // The voice already ended with the hold.
            }
        }
        bed?.disconnect()
    }, StopDelay)
}

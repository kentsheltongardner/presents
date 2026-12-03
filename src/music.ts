const MusicLevel = 0.45
const WindLevel = 0.2

const music = new Audio(new URL('../res/music.mp3', import.meta.url).href)
const wind = new Audio(new URL('../res/wind.mp3', import.meta.url).href)

for (const track of [music, wind]) {
    track.loop = true
    track.preload = 'auto'
}
music.volume = MusicLevel
wind.volume = WindLevel

let started = false

export function startMusic(): void {
    if (started) return
    started = true
    void Promise.all([music.play(), wind.play()]).catch(() => {
        music.pause()
        wind.pause()
        started = false
    })
}

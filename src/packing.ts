import { playSeal } from './audio.js'
import { boxOrigin, type Box } from './model.js'
import { Gold, Ivory } from './palette.js'
import type { Game } from './state.js'
import { Theme } from './theme.js'

export function sealIfFull(game: Game, box: Box): void {
    if (box.present) return
    let count = 0
    for (const toy of game.toys) {
        if (toy.place === 'box' && toy.boxId === box.id) count += toy.cells.length
    }
    if (count >= box.w * box.h) {
        box.present = true
        burstSparkles(game, box)
        playSeal()
    }
}

function burstSparkles(game: Game, box: Box): void {
    const origin = boxOrigin(box, game.phase)
    const cx = origin.x + box.w / 2
    const cy = origin.y + box.h / 2
    const sparkle = Theme.sparkle
    const palette = [Ivory, Gold, sparkle.white, box.color]
    const count = Math.min(sparkle.max, sparkle.base + box.w * box.h)
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = sparkle.speed + Math.random() * sparkle.speedRange
        const color = palette[i % palette.length] ?? Ivory
        game.sparkles.push({
            x: cx + (Math.random() - 0.5) * box.w * sparkle.spread,
            y: cy + (Math.random() - 0.5) * box.h * sparkle.spread,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - sparkle.lift,
            age: 0,
            life: sparkle.life + Math.random() * sparkle.lifeRange,
            size: sparkle.size + Math.random() * sparkle.sizeRange,
            spin: Math.random() * Math.PI,
            color,
            impact: false,
        })
    }
}

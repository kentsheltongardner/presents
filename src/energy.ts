import { playChime, playScore } from './audio.js'
import { PresentConveyorHeight, PresentConveyorY, ScoreWidth, ScoreX, ScoreY } from './config.js'
import { boxOrigin, type Box, type Energy } from './model.js'
import { presentAward } from './score.js'
import type { Game } from './state.js'
import { Theme } from './theme.js'

export function startPayout(game: Game, box: Box): void {
    if (box.paidOut) return
    box.paidOut = true
    const award = presentAward(game, box)
    if (award <= 0) return
    const origin = boxOrigin(box, game.phase)
    const payout = {
        id: game.nextId++,
        x: origin.x + box.w / 2,
        y: PresentConveyorY + PresentConveyorHeight / 2,
        width: box.w,
        remaining: award,
    }
    game.payouts.push(payout)
    spawnScoreEnergy(game, award, payout.x, payout.y, payout.id)
    playScore()
}

export function energyProgress(mote: Energy): number {
    const t = Math.min(1, Math.max(0, mote.age / mote.life))
    return Math.pow(t, Theme.energy.pull)
}

export function energyPoint(mote: Energy): { x: number; y: number } {
    const u = energyProgress(mote)
    const dx = mote.x1 - mote.x0
    const dy = mote.y1 - mote.y0
    const len = Math.hypot(dx, dy) || 1
    const px = -dy / len
    const py = dx / len
    const cx = (mote.x0 + mote.x1) / 2 + px * mote.bend
    const cy = (mote.y0 + mote.y1) / 2 + py * mote.bend
    const wobble = Math.sin(Math.PI * u) * Math.sin(u * mote.turns * Math.PI * 2 + mote.phase) * mote.wander
    const ou = 1 - u
    return {
        x: ou * ou * mote.x0 + 2 * ou * u * cx + u * u * mote.x1 + px * wobble,
        y: ou * ou * mote.y0 + 2 * ou * u * cy + u * u * mote.y1 + py * wobble,
    }
}

export function stepEnergy(game: Game, dt: number): void {
    const glow = Theme.scoreGlow
    game.scoreGlow = Math.max(0, game.scoreGlow - dt / glow.hold)
    let inbound = false
    for (const mote of game.energy) {
        mote.age += dt
        if (!mote.departed && mote.age >= 0) depart(game, mote)
        if (!mote.paid && mote.age >= mote.life) land(game, mote, true)
        if (!mote.paid) inbound = true
    }
    if (inbound) game.scoreGlow = Math.max(game.scoreGlow, glow.sustain)
    const linger = Theme.energy.linger
    game.energy = game.energy.filter(mote => mote.age < mote.life + linger)
}

export function bankEnergy(game: Game): void {
    for (const mote of game.energy) land(game, mote, false)
}

function spawnScoreEnergy(game: Game, award: number, x: number, y: number, payoutId: number): void {
    const look = Theme.energy
    const wanted = Math.max(look.min, Math.round(award / look.per))
    const count = Math.min(look.max, award, wanted)
    const share = Math.floor(award / count)
    let spare = award - share * count
    const tx = ScoreX + ScoreWidth / 2
    const ty = ScoreY + Theme.chrome.scoreY
    for (let i = 0; i < count; i++) {
        const extra = spare > 0 ? 1 : 0
        spare -= extra
        const color = look.colors[i % look.colors.length] ?? look.colors[0]
        const along = count <= 1 ? 0 : i / (count - 1)
        game.energy.push({
            x0: x + (Math.random() - 0.5) * look.spread,
            y0: y + (Math.random() - 0.5) * look.spread,
            x1: tx,
            y1: ty,
            bend: look.bend + Math.random() * look.bendRange,
            wander: look.wander + Math.random() * look.wanderRange,
            turns: look.turns + Math.random() * look.turnsRange,
            phase: Math.random() * Math.PI * 2,
            age: -(look.depart + along * look.release),
            life: look.life + Math.random() * look.lifeRange,
            size: look.size + Math.random() * look.sizeRange,
            spin: Math.random() * Math.PI,
            color,
            points: share + extra,
            paid: false,
            departed: false,
            payoutId,
        })
    }
    game.scoreGlow = Math.max(game.scoreGlow, Theme.scoreGlow.sustain)
}

function depart(game: Game, mote: Energy): void {
    if (mote.departed) return
    mote.departed = true
    const payout = game.payouts.find(item => item.id === mote.payoutId)
    if (!payout) return
    payout.remaining -= mote.points
    if (payout.remaining <= 0) game.payouts = game.payouts.filter(item => item.id !== payout.id)
}

function land(game: Game, mote: Energy, impact: boolean): void {
    if (mote.paid) return
    depart(game, mote)
    mote.paid = true
    game.score += mote.points
    game.scoreGlow = 1
    if (impact) {
        burstImpact(game, mote)
        playChime()
    }
}

function burstImpact(game: Game, mote: Energy): void {
    const sparkle = Theme.sparkle
    const look = Theme.energy
    const palette = [mote.color, sparkle.white, ...look.colors]
    for (let i = 0; i < look.impact; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = sparkle.speed + Math.random() * sparkle.speedRange
        const color = palette[i % palette.length] ?? sparkle.white
        game.sparkles.push({
            x: mote.x1 + (Math.random() - 0.5) * look.impactSpread,
            y: mote.y1 + (Math.random() - 0.5) * look.impactSpread,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - sparkle.lift,
            age: 0,
            life: sparkle.life + Math.random() * sparkle.lifeRange,
            size: sparkle.size + Math.random() * sparkle.sizeRange,
            spin: Math.random() * Math.PI,
            color,
            impact: true,
        })
    }
}

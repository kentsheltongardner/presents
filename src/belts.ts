import { shapeSize } from './geom.js'
import { BeltSpeed, GridHeight, pace, PresentConveyorY, ToyConveyorWidth, ToyConveyorX } from './config.js'
import { boxOrigin, parkBox, parkToy, type Box, type Toy } from './model.js'
import type { Game } from './state.js'

// Phase stays in [0, 1). Riding homes advance by the whole cells the belt travels,
// so a piece at integer home H is exactly at world H + phase, forever.
// A parked piece keeps that integer. The next time phase wraps, the grid line
// lies on its home again and it rides if the cell ahead is clear.

export function stepBelt(game: Game, dt: number): number {
    game.phase += BeltSpeed * pace(game.gameTime) * game.beltRate * dt
    let carry = 0
    if (game.phase >= 1) {
        carry = Math.floor(game.phase)
        game.phase -= carry
    }
    if (game.phase < 1e-12) game.phase = 0
    if (carry === 0) return 0
    for (const toy of game.toys) {
        if (toy.place === 'belt' && toy.riding) toy.gx += carry
    }
    for (const box of game.boxes) {
        if (box.riding) box.gy += carry
    }
    return carry
}

export function resolveBeltToys(game: Game): void {
    const riding = game.toys.filter(toy => toy.place === 'belt' && toy.riding)
    riding.sort((a, b) => b.gx - a.gx)
    for (const toy of riding) {
        const maxX = maxBeltAnchorX(game, toy)
        if (toy.gx + game.phase >= maxX) parkToy(toy, maxX)
    }
}

export function resolveBoxes(game: Game): void {
    const riding = game.boxes.filter(box => box.riding)
    riding.sort((a, b) => b.gy - a.gy)
    for (const box of riding) {
        const maxY = maxBoxAnchorY(game, box)
        if (box.gy + game.phase >= maxY) parkBox(box, maxY)
    }
}

export function catchWaiting(
    game: Game,
    carry: number,
    waitingToyIds: ReadonlySet<number>,
    waitingBoxIds: ReadonlySet<number>,
): void {
    if (carry <= 0) return
    for (const toy of game.toys) {
        if (!waitingToyIds.has(toy.id) || toy.place !== 'belt' || toy.riding) continue
        if (maxBeltAnchorX(game, toy) <= toy.gx) continue
        toy.riding = true
    }
    for (const box of game.boxes) {
        if (!waitingBoxIds.has(box.id) || box.riding) continue
        if (maxBoxAnchorY(game, box) <= box.gy) continue
        box.riding = true
    }
}

function beltX(toy: Toy, phase: number): number {
    return toy.gx + (toy.riding ? phase : 0)
}

function maxBeltAnchorX(game: Game, toy: Toy): number {
    return beltAnchorLimit(game, toy.cells, toy.gy, beltX(toy, game.phase), toy.id)
}

// Furthest anchor a belt toy may occupy before a parked toy or the stop.
// Obstacles completely behind `worldX` are ignored, matching a piece approaching from the left.
export function beltAnchorLimit(game: Game, cells: readonly { x: number; y: number }[], homeY: number, worldX: number, ignoreId: number): number {
    const size = shapeSize(cells)
    let maxX = ToyConveyorX + ToyConveyorWidth - size.w
    for (const other of game.toys) {
        if (other.id === ignoreId || other.place !== 'belt' || other.riding) continue
        for (const cell of cells) {
            for (const otherCell of other.cells) {
                if (homeY + cell.y !== other.gy + otherCell.y) continue
                const otherLeft = other.gx + otherCell.x
                if (otherLeft + 1 <= worldX + cell.x) continue
                const limit = otherLeft - cell.x - 1
                if (limit < maxX) maxX = limit
            }
        }
    }
    return maxX
}

function maxBoxAnchorY(game: Game, box: Box): number {
    let maxY = box.present ? GridHeight + box.h + 4 : PresentConveyorY - box.h
    const cur = boxOrigin(box, game.phase)
    for (const other of game.boxes) {
        if (other.id === box.id || other.riding) continue
        const origin = boxOrigin(other, game.phase)
        if (cur.x + box.w <= origin.x || origin.x + other.w <= cur.x) continue
        if (origin.y + other.h <= cur.y) continue
        const limit = origin.y - box.h
        if (limit < maxY) maxY = limit
    }
    return maxY
}

import { shapeSize } from './geom.js'
import { BeltSpeed, GridHeight, pace, PresentConveyorY, ToyConveyorWidth, ToyConveyorX } from './config.js'
import { boxOrigin, parkBox, parkToy, type Box, type Toy } from './model.js'
import type { Game } from './state.js'

// Phase stays in [0, 1). A riding piece at integer home H is drawn at H + phase,
// so advancing a whole slat adds 1 to the home and wraps the phase. A parked piece
// keeps its integer until a slat line arrives and the cell ahead is clear; joining
// earlier would skip it forward by the current phase. Stacks join front to back,
// and a frame that crosses several slat lines joins them on the first line so they
// ride the lines after that instead of being left a slat behind for each one.

export function advanceBelts(game: Game, dt: number): void {
    const speed = BeltSpeed * pace(game.gameTime) * game.beltRate
    if (!(speed > 0) || !(dt > 0)) return
    let phaseLeft = speed * dt
    while (phaseLeft > 1e-12) {
        const waitingToyIds = new Set(game.toys.filter(toy => toy.place === 'belt' && !toy.riding).map(toy => toy.id))
        const waitingBoxIds = new Set(game.boxes.filter(box => !box.riding).map(box => box.id))
        const room = 1 - game.phase
        const step = Math.min(phaseLeft, room)
        if (!(step > 0)) break
        game.phase += step
        phaseLeft -= step
        const crossed = game.phase >= 1 - 1e-9
        if (crossed) {
            game.phase = 0
            for (const toy of game.toys) {
                if (toy.place === 'belt' && toy.riding) toy.gx += 1
            }
            for (const box of game.boxes) {
                if (box.riding) box.gy += 1
            }
        }
        resolveBeltToys(game)
        resolveBoxes(game)
        if (crossed) catchWaiting(game, waitingToyIds, waitingBoxIds)
    }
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

function catchWaiting(game: Game, waitingToyIds: ReadonlySet<number>, waitingBoxIds: ReadonlySet<number>): void {
    // The piece in front has to start first. Once it is riding it is no longer an
    // obstacle, and the one parked against it can leave on this same slat.
    const toys = game.toys.filter(toy => waitingToyIds.has(toy.id) && toy.place === 'belt' && !toy.riding)
    toys.sort((a, b) => b.gx - a.gx)
    for (const toy of toys) {
        if (maxBeltAnchorX(game, toy) <= toy.gx) continue
        toy.riding = true
    }
    const boxes = game.boxes.filter(box => waitingBoxIds.has(box.id) && !box.riding)
    boxes.sort((a, b) => b.gy - a.gy)
    for (const box of boxes) {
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

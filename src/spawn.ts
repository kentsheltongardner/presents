import {
    BoxConveyorHeight,
    BoxConveyorWidth,
    BoxConveyorX,
    BoxConveyorY,
    BoxInterval,
    ToyConveyorHeight,
    ToyConveyorWidth,
    ToyConveyorX,
    ToyConveyorY,
    ToyInterval,
} from './config.js'
import { cellsOverlap, cloneCells, rangesOverlap, rotateCW, shapeSize, type Point } from './geom.js'
import { beltToy, boxOrigin, openBox, toyOrigin } from './model.js'
import { shuffle } from './random.js'
import { randomShape, randomSide, randomToyColor } from './shapes.js'
import type { Game } from './state.js'

export type SpawnResult = 'spawned' | 'waiting' | 'jam'

const ToyRetry = 0.25
const BoxRetry = 0.3
const StartToys = 3
const StartBoxes = 1
const PlaceTries = 24

export function stockConveyors(game: Game): void {
    for (let i = 0; i < StartBoxes; i++) placeStartBox(game)
    for (let i = 0; i < StartToys; i++) placeStartToy(game)
}

function placeStartBox(game: Game): void {
    for (let attempt = 0; attempt < PlaceTries; attempt++) {
        const w = randomSide()
        const h = randomSide()
        const gx = BoxConveyorX + Math.floor(Math.random() * (BoxConveyorWidth - w + 1))
        const gy = BoxConveyorY + Math.floor(Math.random() * (BoxConveyorHeight - h + 1))
        if (boxOverlaps(game, gx, gy, w, h)) continue
        game.boxes.push(openBox(game.nextId++, gx, gy, w, h))
        return
    }
}

function placeStartToy(game: Game): void {
    for (let attempt = 0; attempt < PlaceTries; attempt++) {
        const cells = turnedShape()
        const size = shapeSize(cells)
        if (size.w > ToyConveyorWidth || size.h > ToyConveyorHeight) continue
        const gx = ToyConveyorX + Math.floor(Math.random() * (ToyConveyorWidth - size.w + 1))
        const gy = ToyConveyorY + Math.floor(Math.random() * (ToyConveyorHeight - size.h + 1))
        if (hitsBelt(game, cells, gx, gy, false)) continue
        game.toys.push(beltToy(game.nextId++, cells, randomToyColor(), gx, gy))
        return
    }
}

function turnedShape(): Point[] {
    let cells = randomShape()
    const turns = Math.floor(Math.random() * 4)
    for (let i = 0; i < turns; i++) cells = rotateCW(cells)
    return cells
}

export function spawnToy(game: Game): SpawnResult {
    if (!game.pending) game.pending = { cells: randomShape(), color: randomToyColor() }
    const pending = game.pending
    const size = shapeSize(pending.cells)
    const lanes: number[] = []
    for (let gy = ToyConveyorY; gy <= ToyConveyorY + ToyConveyorHeight - size.h; gy++) lanes.push(gy)
    shuffle(lanes)
    const gx = -size.w - 1
    let movingBlock = false
    for (const gy of lanes) {
        if (!hitsBelt(game, pending.cells, gx, gy, false)) {
            game.toys.push(beltToy(game.nextId++, cloneCells(pending.cells), pending.color, gx, gy))
            game.pending = null
            game.nextToyTime = game.gameTime + ToyInterval
            return 'spawned'
        }
        if (!hitsBelt(game, pending.cells, gx, gy, true)) movingBlock = true
    }
    if (!movingBlock) return 'jam'
    game.nextToyTime = game.gameTime + ToyRetry
    return 'waiting'
}

// Presents that have cleared onto the present belt do not occupy the box conveyor.
// A box still above the belt does: it is already on the way in.
export function boxConveyorEmpty(game: Game): boolean {
    const floor = BoxConveyorY + BoxConveyorHeight
    for (const box of game.boxes) {
        const top = boxOrigin(box, game.phase).y
        const bottom = top + box.h
        if (bottom <= BoxConveyorY || top < floor) return false
    }
    return true
}

export function spawnBox(game: Game): void {
    const w = randomSide()
    const h = randomSide()
    const slots: number[] = []
    for (let x = BoxConveyorX; x <= BoxConveyorX + BoxConveyorWidth - w; x++) slots.push(x)
    shuffle(slots)
    const gy = -h - 1
    for (const gx of slots) {
        if (!boxOverlaps(game, gx, gy, w, h)) {
            game.boxes.push(openBox(game.nextId++, gx, gy, w, h))
            game.nextBoxTime = game.gameTime + BoxInterval
            return
        }
    }
    game.nextBoxTime = game.gameTime + BoxRetry
}

function hitsBelt(game: Game, cells: readonly Point[], gx: number, gy: number, parkedOnly: boolean): boolean {
    const x = gx + game.phase
    for (const other of game.toys) {
        if (other.place !== 'belt') continue
        if (parkedOnly && other.riding) continue
        const origin = toyOrigin(other, game.phase, game.boxes)
        if (!origin) continue
        if (cellsOverlap(x, gy, cells, origin.x, origin.y, other.cells)) return true
    }
    return false
}

function boxOverlaps(game: Game, gx: number, gy: number, w: number, h: number): boolean {
    const y = gy + game.phase
    for (const other of game.boxes) {
        const origin = boxOrigin(other, game.phase)
        if (
            rangesOverlap(gx, gx + w, origin.x, origin.x + other.w) &&
            rangesOverlap(y, y + h, origin.y, origin.y + other.h)
        ) return true
    }
    return false
}

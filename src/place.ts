import {
    BoxConveyorHeight,
    BoxConveyorWidth,
    BoxConveyorX,
    BoxConveyorY,
    PresentConveyorHeight,
    PresentConveyorWidth,
    PresentConveyorX,
    PresentConveyorY,
    TableHeight,
    TableWidth,
    TableX,
    TableY,
    ToyConveyorHeight,
    ToyConveyorWidth,
    ToyConveyorX,
    ToyConveyorY,
    SelectorStick,
} from './config.js'
import { cellIndex, cellsOverlap, cloneCells, contains, shapeSize, type Point } from './geom.js'
import { boxOrigin, findBox, toyLocked, toyOrigin, type Drag, type Toy } from './model.js'
import { playPlace } from './audio.js'
import { Gold, Ivory } from './palette.js'
import { sealIfFull } from './packing.js'
import { beltAnchorLimit, resolveBeltToys, resolveBoxes } from './belts.js'
import type { Game } from './state.js'
import { Theme } from './theme.js'

export type Snap = {
    kind: 'box' | 'table' | 'toys' | 'column'
    boxId: number
    ix: number
    iy: number
    x: number
    y: number
}

export type Placement = {
    valid: boolean
    snapped: boolean
    anchorX: number
    anchorY: number
    snap: Snap | null
}

export function evaluateDrag(game: Game): Placement {
    const empty: Placement = {
        valid: false,
        snapped: false,
        anchorX: game.pointerX,
        anchorY: game.pointerY,
        snap: null,
    }
    const drag = game.drag
    if (!drag) return empty
    const grab = drag.cells[drag.cellIndex]
    if (!grab) return empty
    const found = snapCell(game, game.pointerX, game.pointerY)
    // The box conveyor has no grid of its own. Snap only while the pointer is on an
    // unfilled box; everywhere else the ghost stays centered on the cursor.
    if (!found || looseBoxConveyor(game.pointerX, game.pointerY, found)) return centered(game, drag.cells)
    const snap = steadySnap(game, drag, grab, found)
    const anchorX = snap.x - grab.x
    const anchorY = snap.y - grab.y
    return {
        valid: fits(game, drag.cells, grab, anchorX, anchorY, snap, drag.toyId),
        snapped: true,
        anchorX,
        anchorY,
        snap,
    }
}

function centered(game: Game, cells: readonly Point[]): Placement {
    const center = shapeCenter(cells)
    return {
        valid: false,
        snapped: false,
        anchorX: game.pointerX - center.x,
        anchorY: game.pointerY - center.y,
        snap: null,
    }
}

function shapeCenter(cells: readonly Point[]): Point {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const cell of cells) {
        if (cell.x < minX) minX = cell.x
        if (cell.y < minY) minY = cell.y
        if (cell.x + 1 > maxX) maxX = cell.x + 1
        if (cell.y + 1 > maxY) maxY = cell.y + 1
    }
    return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }
}

function looseBoxConveyor(wx: number, wy: number, found: Snap): boolean {
    if (found.kind === 'box') return false
    return contains(wx, wy, BoxConveyorX, BoxConveyorY, BoxConveyorWidth, BoxConveyorHeight)
}

export function applyPlacement(game: Game, placement: Placement): void {
    const drag = game.drag
    if (!drag || !placement.valid || !placement.snap || placement.snap.kind === 'column') return
    const toy = game.toys.find(item => item.id === drag.toyId)
    const grab = drag.cells[drag.cellIndex]
    if (!toy || !grab) return
    const cells = cloneCells(drag.cells)
    const from = toyOrigin(toy, game.phase, game.boxes)
    const fromCells = toy.cells
    const oldBoxId = toy.place === 'box' ? toy.boxId : -1
    if (!commit(game, toy, cells, grab, placement.snap)) return
    if (oldBoxId !== -1) {
        const oldBox = findBox(game.boxes, oldBoxId)
        if (oldBox) sealIfFull(game, oldBox)
    }
    resolveBeltToys(game)
    resolveBoxes(game)
    const to = toyOrigin(toy, game.phase, game.boxes)
    if (from && to && sameFootprint(from, fromCells, to, toy.cells)) return
    if (to) sparkleFootprint(game, to, toy.cells, toy.color)
}

function sameFootprint(from: Point, fromCells: readonly Point[], to: Point, toCells: readonly Point[]): boolean {
    if (fromCells.length !== toCells.length) return false
    for (const cell of fromCells) {
        const x = from.x + cell.x
        const y = from.y + cell.y
        let stay = false
        for (const other of toCells) {
            if (Math.abs(to.x + other.x - x) < 1e-4 && Math.abs(to.y + other.y - y) < 1e-4) stay = true
        }
        if (!stay) return false
    }
    return true
}

function sparkleFootprint(game: Game, origin: Point, cells: readonly Point[], color: string): void {
    const sparkle = Theme.sparkle
    const palette = [Ivory, Gold, sparkle.white, color]
    const count = Math.min(sparkle.moveMax, sparkle.move + cells.length * sparkle.moveCell)
    for (let i = 0; i < count; i++) {
        const cell = cells[Math.floor(Math.random() * cells.length)]
        if (!cell) continue
        const angle = Math.random() * Math.PI * 2
        const speed = sparkle.speed + Math.random() * sparkle.speedRange
        const tint = palette[i % palette.length] ?? Ivory
        game.sparkles.push({
            x: origin.x + cell.x + Math.random(),
            y: origin.y + cell.y + Math.random(),
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - sparkle.lift,
            age: 0,
            life: sparkle.life + Math.random() * sparkle.lifeRange,
            size: sparkle.size + Math.random() * sparkle.sizeRange,
            spin: Math.random() * Math.PI,
            color: tint,
            impact: false,
        })
    }
}

export function toyAt(game: Game, wx: number, wy: number): { toy: Toy; index: number } | null {
    for (let i = game.toys.length - 1; i >= 0; i--) {
        const toy = game.toys[i]
        if (!toy || toyLocked(toy, game.boxes)) continue
        const origin = toyOrigin(toy, game.phase, game.boxes)
        if (!origin) continue
        for (let index = 0; index < toy.cells.length; index++) {
            const cell = toy.cells[index]
            if (!cell) continue
            if (contains(wx, wy, origin.x + cell.x, origin.y + cell.y, 1, 1)) return { toy, index }
        }
    }
    return null
}

function commit(game: Game, toy: Toy, cells: Point[], grab: Point, snap: Snap): boolean {
    const hx = snap.ix - grab.x
    const hy = snap.iy - grab.y
    if (snap.kind === 'toys') {
        toy.cells = cells
        toy.place = 'belt'
        toy.boxId = -1
        toy.riding = true
        toy.gx = hx
        toy.gy = hy
        playPlace()
        return true
    }
    if (snap.kind === 'table') {
        toy.cells = cells
        toy.place = 'table'
        toy.boxId = -1
        toy.riding = false
        toy.gx = hx
        toy.gy = hy
        playPlace()
        return true
    }
    if (snap.kind === 'box') {
        const box = findBox(game.boxes, snap.boxId)
        if (!box) return false
        toy.cells = cells
        toy.place = 'box'
        toy.boxId = box.id
        toy.riding = false
        toy.gx = hx
        toy.gy = hy
        playPlace()
        sealIfFull(game, box)
        return true
    }
    return false
}

type Hold = {
    kind: Snap['kind']
    boxId: number
    ix: number
    iy: number
    parked: boolean
    home: number
    aimX: number
    aimY: number
    phase: number
    stamp: string
}

const holds = new WeakMap<Drag, Hold>()

// A still pointer used to re-pick a cell on every belt tick, so the ghost hopped and
// its color blinked. Keep the landing until the pointer travels SelectorStick, while
// a riding landing keeps gliding with the belt. If that landing stops fitting, take a
// valid one immediately so the ghost does not flash red.
function steadySnap(game: Game, drag: Drag, grab: Point, found: Snap): Snap {
    const stamp = drag.cells.map(cell => cell.x + ':' + cell.y).join(',') + '@' + drag.cellIndex
    const hold = holds.get(drag)
    const moved = hold ? Math.hypot(game.pointerX - hold.aimX, game.pointerY - hold.aimY) : Infinity
    if (hold && hold.stamp === stamp && moved < SelectorStick) {
        const kept = revive(game, hold, grab)
        if (kept && poseFits(game, drag, grab, kept)) return kept
        const settled = kept && !hold.parked ? parkHeld(game, drag, hold, grab) : null
        if (settled && poseFits(game, drag, grab, settled)) {
            hold.parked = true
            hold.home = settled.ix - grab.x
            hold.ix = settled.ix
            hold.iy = settled.iy
            return settled
        }
        const fresh = retarget(game, drag, grab, found)
        if (!kept || poseFits(game, drag, grab, fresh)) {
            remember(game, drag, grab, fresh, stamp)
            return fresh
        }
        return kept
    }
    const fresh = retarget(game, drag, grab, found)
    const kept = hold && hold.stamp === stamp ? revive(game, hold, grab) : null
    if (kept && poseFits(game, drag, grab, kept) && !poseFits(game, drag, grab, fresh) && moved < SelectorStick * 2) return kept
    remember(game, drag, grab, fresh, stamp)
    return fresh
}

function parkHeld(game: Game, drag: Drag, hold: Hold, grab: Point): Snap | null {
    if (hold.kind !== 'toys') return null
    const homeY = hold.iy - grab.y
    const limit = beltAnchorLimit(game, drag.cells, homeY, hold.home + game.phase, drag.toyId)
    if (hold.home + game.phase + 1e-9 < limit) return null
    return beltPose(hold.home, homeY, grab, true, game.phase, limit)
}

function retarget(game: Game, drag: Drag, grab: Point, found: Snap): Snap {
    if (found.kind === 'toys') return chooseBelt(game, drag.cells, grab, drag.toyId)
    return found
}

function poseFits(game: Game, drag: Drag, grab: Point, snap: Snap): boolean {
    return fits(game, drag.cells, grab, snap.x - grab.x, snap.y - grab.y, snap, drag.toyId)
}

function remember(game: Game, drag: Drag, grab: Point, snap: Snap, stamp: string): void {
    holds.set(drag, {
        kind: snap.kind,
        boxId: snap.boxId,
        ix: snap.ix,
        iy: snap.iy,
        parked: snap.kind === 'toys' && game.phase > 1e-6 && Math.abs(snap.x - snap.ix) <= 1e-6,
        home: snap.ix - grab.x,
        aimX: game.pointerX,
        aimY: game.pointerY,
        phase: game.phase,
        stamp,
    })
}

function revive(game: Game, hold: Hold, grab: Point): Snap | null {
    if (hold.kind === 'toys') {
        let home = hold.home
        if (!hold.parked && game.phase + 0.5 < hold.phase) home += 1
        hold.home = home
        hold.phase = game.phase
        const snap = beltPose(home, hold.iy - grab.y, grab, hold.parked, game.phase, home)
        hold.ix = snap.ix
        hold.iy = snap.iy
        return snap
    }
    if (hold.kind === 'box') {
        const box = findBox(game.boxes, hold.boxId)
        if (!box || box.present) return null
        const origin = boxOrigin(box, game.phase)
        return { kind: 'box', boxId: box.id, ix: hold.ix, iy: hold.iy, x: origin.x + hold.ix, y: origin.y + hold.iy }
    }
    if (hold.kind === 'column') {
        let iy = hold.iy
        if (game.phase + 0.5 < hold.phase) iy += 1
        hold.iy = iy
        hold.phase = game.phase
        return { kind: 'column', boxId: -1, ix: hold.ix, iy, x: hold.ix, y: iy + game.phase }
    }
    return { kind: hold.kind, boxId: hold.boxId, ix: hold.ix, iy: hold.iy, x: hold.ix, y: hold.iy }
}

// The belt cell under the pointer slides forward and turns red as soon as it touches
// the toy ahead, even when the gap behind that toy can hold this shape the whole time.
// Keep the ghost on a pose that fits: a moving cell when the lane is open, or the still
// cell flush against a stopped toy when the moving cell would be pushed into it.
function chooseBelt(game: Game, cells: readonly Point[], grab: Point, ignoreId: number): Snap {
    const phase = game.phase
    const homeY = cellIndex(game.pointerY, 0) - grab.y
    const natural = cellIndex(game.pointerX, phase) - grab.x
    const reach = shapeSize(cells).w
    const candidates: Snap[] = []
    for (let home = natural - reach; home <= natural + 1; home++) {
        const parked = parkedLanding(game, cells, home, homeY, ignoreId)
        const snap = beltPose(home, homeY, grab, parked !== null, phase, parked ?? home)
        if (fits(game, cells, grab, snap.x - grab.x, snap.y - grab.y, snap, ignoreId)) candidates.push(snap)
    }
    const held = candidates.filter(snap => contains(game.pointerX, game.pointerY, snap.x, snap.y, 1, 1))
    if (held.length > 0) return rightmost(held)
    const behind = candidates.filter(snap => snap.x <= game.pointerX + 1e-6)
    if (behind.length > 0) return rightmost(behind)
    // A fitting cell just ahead of the pointer still beats the blocked cell under it.
    // Falling through used to show red for a frame whenever that cell slid past the cursor.
    if (candidates.length > 0) return nearest(candidates, game.pointerX)
    const fallbackAt = parkedLanding(game, cells, natural, homeY, ignoreId)
    return beltPose(natural, homeY, grab, fallbackAt !== null, phase, fallbackAt ?? natural)
}

function parkedLanding(game: Game, cells: readonly Point[], homeX: number, homeY: number, ignoreId: number): number | null {
    const worldX = homeX + game.phase
    const limit = beltAnchorLimit(game, cells, homeY, worldX, ignoreId)
    if (worldX + 1e-9 < limit) return null
    return limit
}

function beltPose(homeX: number, homeY: number, grab: Point, parked: boolean, phase: number, at: number): Snap {
    const ix = (parked ? at : homeX) + grab.x
    const iy = homeY + grab.y
    return { kind: 'toys', boxId: -1, ix, iy, x: ix + (parked ? 0 : phase), y: iy }
}

function rightmost(snaps: Snap[]): Snap {
    let best = snaps[0]
    for (const snap of snaps) {
        if (!best || snap.x > best.x) best = snap
    }
    return best ?? snaps[0]!
}

function nearest(snaps: Snap[], pointerX: number): Snap {
    let best = snaps[0]
    let bestDist = best ? Math.abs(best.x - pointerX) : Infinity
    for (const snap of snaps) {
        const dist = Math.abs(snap.x - pointerX)
        if (!best || dist < bestDist) {
            best = snap
            bestDist = dist
        }
    }
    return best ?? snaps[0]!
}

function snapCell(game: Game, wx: number, wy: number): Snap | null {
    const phase = game.phase
    for (let i = game.boxes.length - 1; i >= 0; i--) {
        const box = game.boxes[i]
        if (!box || box.present) continue
        const origin = boxOrigin(box, phase)
        if (!contains(wx, wy, origin.x, origin.y, box.w, box.h)) continue
        const ix = cellIndex(wx, origin.x)
        const iy = cellIndex(wy, origin.y)
        if (ix < 0 || iy < 0 || ix >= box.w || iy >= box.h) continue
        return { kind: 'box', boxId: box.id, ix, iy, x: origin.x + ix, y: origin.y + iy }
    }
    if (contains(wx, wy, TableX, TableY, TableWidth, TableHeight)) {
        const ix = cellIndex(wx, 0)
        const iy = cellIndex(wy, 0)
        return { kind: 'table', boxId: -1, ix, iy, x: ix, y: iy }
    }
    if (contains(wx, wy, ToyConveyorX, ToyConveyorY, ToyConveyorWidth, ToyConveyorHeight)) {
        const ix = cellIndex(wx, phase)
        const iy = cellIndex(wy, 0)
        return { kind: 'toys', boxId: -1, ix, iy, x: ix + phase, y: iy }
    }
    if (contains(wx, wy, PresentConveyorX, PresentConveyorY, PresentConveyorWidth, PresentConveyorHeight)) {
        const ix = cellIndex(wx, 0)
        const iy = cellIndex(wy, phase)
        return { kind: 'column', boxId: -1, ix, iy, x: ix, y: iy + phase }
    }
    return null
}

function fits(
    game: Game,
    cells: readonly Point[],
    grab: Point,
    anchorX: number,
    anchorY: number,
    snap: Snap,
    ignoreId: number,
): boolean {
    if (snap.kind === 'column') return false
    const hx = snap.ix - grab.x
    const hy = snap.iy - grab.y
    if (snap.kind === 'box') {
        const box = findBox(game.boxes, snap.boxId)
        if (!box || box.present) return false
        for (const cell of cells) {
            const lx = hx + cell.x
            const ly = hy + cell.y
            if (lx < 0 || ly < 0 || lx >= box.w || ly >= box.h) return false
        }
    } else if (snap.kind === 'table') {
        for (const cell of cells) {
            const x = hx + cell.x
            const y = hy + cell.y
            if (x < TableX || y < TableY || x + 1 > TableX + TableWidth || y + 1 > TableY + TableHeight) return false
        }
    } else if (snap.kind === 'toys') {
        for (const cell of cells) {
            const x = hx + cell.x
            const y = hy + cell.y
            if (x < ToyConveyorX || y < ToyConveyorY || x + 1 > ToyConveyorX + ToyConveyorWidth || y + 1 > ToyConveyorY + ToyConveyorHeight) return false
        }
    }
    for (const other of game.toys) {
        if (other.id === ignoreId) continue
        const origin = toyOrigin(other, game.phase, game.boxes)
        if (!origin) continue
        if (cellsOverlap(anchorX, anchorY, cells, origin.x, origin.y, other.cells)) return false
    }
    return true
}

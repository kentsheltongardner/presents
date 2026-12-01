import type { Point } from './geom.js'
import { randomPresentColor } from './shapes.js'

export type Place = 'belt' | 'table' | 'box'

// On a belt, gx and gy are integer homes. A riding piece is drawn at home + phase
// along the belt; a parked piece stays on its home while the slats slide past.
export type Toy = {
    id: number
    cells: Point[]
    color: string
    place: Place
    gx: number
    gy: number
    boxId: number
    riding: boolean
    faceCell: number
}

export type Box = {
    id: number
    w: number
    h: number
    gx: number
    gy: number
    riding: boolean
    present: boolean
    paidOut: boolean
    color: string
}

export type Drag = {
    toyId: number
    cellIndex: number
    cells: Point[]
}

export type Floater = {
    x: number
    y: number
    text: string
    age: number
}

export type Sparkle = {
    x: number
    y: number
    vx: number
    vy: number
    age: number
    life: number
    size: number
    spin: number
    color: string
    impact: boolean
}

// A point of scored energy traveling from a present to the score.
export type Energy = {
    x0: number
    y0: number
    x1: number
    y1: number
    bend: number
    wander: number
    turns: number
    phase: number
    age: number
    life: number
    size: number
    spin: number
    color: string
    points: number
    paid: boolean
    departed: boolean
    payoutId: number
}

export type Payout = {
    id: number
    x: number
    y: number
    width: number
    remaining: number
}

export type PendingToy = {
    cells: Point[]
    color: string
}

export function beltToy(id: number, cells: Point[], color: string, gx: number, gy: number): Toy {
    return {
        id,
        cells,
        color,
        place: 'belt',
        gx,
        gy,
        boxId: -1,
        riding: true,
        faceCell: Math.floor(Math.random() * cells.length),
    }
}

export function openBox(id: number, gx: number, gy: number, w: number, h: number): Box {
    return {
        id,
        w,
        h,
        gx,
        gy,
        riding: true,
        present: false,
        paidOut: false,
        color: randomPresentColor(),
    }
}

export function findBox(boxes: readonly Box[], id: number): Box | undefined {
    return boxes.find(box => box.id === id)
}

export function boxOrigin(box: Box, phase: number): Point {
    return { x: box.gx, y: box.gy + (box.riding ? phase : 0) }
}

export function toyOrigin(toy: Toy, phase: number, boxes: readonly Box[]): Point | null {
    if (toy.place === 'table') return { x: toy.gx, y: toy.gy }
    if (toy.place === 'belt') return { x: toy.gx + (toy.riding ? phase : 0), y: toy.gy }
    const box = findBox(boxes, toy.boxId)
    if (!box) return null
    const origin = boxOrigin(box, phase)
    return { x: origin.x + toy.gx, y: origin.y + toy.gy }
}

export function toyLocked(toy: Toy, boxes: readonly Box[]): boolean {
    if (toy.place !== 'box') return false
    const box = findBox(boxes, toy.boxId)
    return !box || box.present
}

export function parkToy(toy: Toy, x: number): void {
    toy.riding = false
    toy.gx = x
}

export function parkBox(box: Box, y: number): void {
    box.riding = false
    box.gy = y
}

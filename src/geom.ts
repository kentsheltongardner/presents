export type Point = { x: number; y: number }

export function cellsOf(pairs: readonly (readonly [number, number])[]): Point[] {
    return pairs.map(([x, y]) => ({ x, y }))
}

export function cloneCells(cells: readonly Point[]): Point[] {
    return cells.map(cell => ({ x: cell.x, y: cell.y }))
}

export function shapeSize(cells: readonly Point[]): { w: number; h: number } {
    let w = 0
    let h = 0
    for (const cell of cells) {
        w = Math.max(w, cell.x + 1)
        h = Math.max(h, cell.y + 1)
    }
    return { w, h }
}

export function rotateCW(cells: readonly Point[]): Point[] {
    const spun = cells.map(cell => ({ x: -cell.y, y: cell.x }))
    let minX = Infinity
    let minY = Infinity
    for (const cell of spun) {
        if (cell.x < minX) minX = cell.x
        if (cell.y < minY) minY = cell.y
    }
    return spun.map(cell => ({ x: cell.x - minX, y: cell.y - minY }))
}

// Cells are half-open, so a shared edge is not an overlap. The belt phase is added
// onto each origin on its own, and that sum lands a fraction past the edge on some
// frames. Without this margin the placement ghost flashes blocked beside a toy
// that it is only touching.
const Touch = 1e-4

export function rangesOverlap(a0: number, a1: number, b0: number, b1: number): boolean {
    return a0 + Touch < b1 && b0 + Touch < a1
}

export function cellsOverlap(
    ax: number,
    ay: number,
    a: readonly Point[],
    bx: number,
    by: number,
    b: readonly Point[],
): boolean {
    for (const ca of a) {
        for (const cb of b) {
            if (
                rangesOverlap(ax + ca.x, ax + ca.x + 1, bx + cb.x, bx + cb.x + 1) &&
                rangesOverlap(ay + ca.y, ay + ca.y + 1, by + cb.y, by + cb.y + 1)
            ) return true
        }
    }
    return false
}

export function contains(px: number, py: number, x: number, y: number, w: number, h: number): boolean {
    return px >= x && py >= y && px < x + w && py < y + h
}

// Cell 0 of a grid sits at `zero` in world space. The line where a cell starts belongs to that cell.
export function cellIndex(world: number, zero: number): number {
    return Math.floor(world - zero + 1e-9)
}

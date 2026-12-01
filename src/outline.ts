import type { Point } from './geom.js'

export function traceToy(
    ctx: CanvasRenderingContext2D,
    cells: readonly Point[],
    ox: number,
    oy: number,
    inset: number,
    radius: number,
    append = false,
): boolean {
    const points = insetOutline(cells, inset)
    const count = points.length
    if (count < 3) return false
    const at = (index: number) => points[(index + count) % count]
    const first = at(0)
    const second = at(1)
    if (!first || !second) return false
    if (!append) ctx.beginPath()
    ctx.moveTo(ox + (first.x + second.x) / 2, oy + (first.y + second.y) / 2)
    for (let i = 1; i <= count; i++) {
        const prev = at(i - 1)
        const corner = at(i)
        const next = at(i + 1)
        if (!prev || !corner || !next) continue
        const inLen = Math.hypot(corner.x - prev.x, corner.y - prev.y)
        const outLen = Math.hypot(next.x - corner.x, next.y - corner.y)
        const r = Math.min(radius, inLen / 2, outLen / 2)
        ctx.arcTo(ox + corner.x, oy + corner.y, ox + next.x, oy + next.y, Math.max(0, r))
    }
    ctx.closePath()
    return true
}

function insetOutline(cells: readonly Point[], inset: number): Point[] {
    const filled = new Set<string>()
    for (const cell of cells) filled.add(cell.x + ',' + cell.y)
    const has = (x: number, y: number) => filled.has(x + ',' + y)
    const next = new Map<string, Point>()
    const link = (x0: number, y0: number, x1: number, y1: number) => {
        next.set(x0 + ',' + y0, { x: x1, y: y1 })
    }
    for (const cell of cells) {
        const x = cell.x
        const y = cell.y
        if (!has(x, y - 1)) link(x, y, x + 1, y)
        if (!has(x + 1, y)) link(x + 1, y, x + 1, y + 1)
        if (!has(x, y + 1)) link(x + 1, y + 1, x, y + 1)
        if (!has(x - 1, y)) link(x, y + 1, x, y)
    }
    const firstKey = next.keys().next().value
    if (firstKey === undefined) return []
    const raw: Point[] = []
    let key = firstKey
    for (let i = 0; i < next.size; i++) {
        const comma = key.indexOf(',')
        raw.push({ x: Number(key.slice(0, comma)), y: Number(key.slice(comma + 1)) })
        const step = next.get(key)
        if (!step) break
        const nextKey = step.x + ',' + step.y
        if (nextKey === firstKey) break
        key = nextKey
    }
    const corners: Point[] = []
    const count = raw.length
    for (let i = 0; i < count; i++) {
        const prev = raw[(i + count - 1) % count]
        const cur = raw[i]
        const nxt = raw[(i + 1) % count]
        if (!prev || !cur || !nxt) continue
        const cross = (cur.x - prev.x) * (nxt.y - cur.y) - (cur.y - prev.y) * (nxt.x - cur.x)
        if (cross !== 0) corners.push(cur)
    }
    const outlined: Point[] = []
    const cornerCount = corners.length
    for (let i = 0; i < cornerCount; i++) {
        const prev = corners[(i + cornerCount - 1) % cornerCount]
        const cur = corners[i]
        const nxt = corners[(i + 1) % cornerCount]
        if (!prev || !cur || !nxt) continue
        const inDx = cur.x - prev.x
        const inDy = cur.y - prev.y
        const outDx = nxt.x - cur.x
        const outDy = nxt.y - cur.y
        const inLen = Math.hypot(inDx, inDy)
        const outLen = Math.hypot(outDx, outDy)
        const inNx = -inDy / inLen
        const inNy = inDx / inLen
        const outNx = -outDy / outLen
        const outNy = outDx / outLen
        outlined.push({
            x: cur.x + (inNx + outNx) * inset,
            y: cur.y + (inNy + outNy) * inset,
        })
    }
    return outlined
}

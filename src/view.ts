import { GridHeight, GridWidth } from './config.js'
import type { Point } from './geom.js'

export type View = { scale: number; x: number; y: number }

export function fit(canvas: HTMLCanvasElement, view: View): void {
    const dpr = window.devicePixelRatio || 1
    const cssW = window.innerWidth
    const cssH = window.innerHeight
    canvas.width = Math.max(1, Math.round(cssW * dpr))
    canvas.height = Math.max(1, Math.round(cssH * dpr))
    const horizontal = cssW / cssH > GridWidth / GridHeight
    const cssScale = horizontal ? cssH / GridHeight : cssW / GridWidth
    view.scale = cssScale * dpr
    view.x = (canvas.width - GridWidth * view.scale) / 2
    view.y = (canvas.height - GridHeight * view.scale) / 2
}

export function eventWorld(canvas: HTMLCanvasElement, view: View, event: MouseEvent): Point {
    const rect = canvas.getBoundingClientRect()
    const sx = (event.clientX - rect.left) * (canvas.width / rect.width)
    const sy = (event.clientY - rect.top) * (canvas.height / rect.height)
    return {
        x: (sx - view.x) / view.scale,
        y: (sy - view.y) / view.scale,
    }
}

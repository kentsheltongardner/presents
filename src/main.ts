import { MaxStep } from './config.js'
import { Black } from './palette.js'
import { render } from './draw.js'
import { tick } from './game.js'
import { createGame } from './state.js'
import { bindInput } from './input.js'
import { fit, type View } from './view.js'

const canvasEl = document.getElementById('canvas')
if (!(canvasEl instanceof HTMLCanvasElement)) throw new Error('canvas missing')
const canvas: HTMLCanvasElement = canvasEl
document.documentElement.style.backgroundColor = Black
document.body.style.backgroundColor = Black
canvas.style.backgroundColor = Black
const context = canvas.getContext('2d')
if (!context) throw new Error('2d context missing')
const ctx: CanvasRenderingContext2D = context

const game = createGame()
const view: View = { scale: 1, x: 0, y: 0 }
fit(canvas, view)
bindInput(canvas, view, game)
window.addEventListener('resize', () => fit(canvas, view))

let lastTime = -1
function loop(timestamp: number) {
    const time = timestamp / 1000
    if (lastTime >= 0) {
        const dt = Math.min(MaxStep, Math.max(0, time - lastTime))
        if (tick(game, dt)) canvas.style.cursor = 'default'
    }
    lastTime = time
    render(ctx, canvas, view, game)
    requestAnimationFrame(loop)
}

requestAnimationFrame(loop)

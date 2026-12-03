import { playSelect, primeAudio, startHold, stopHold } from './audio.js'
import { MaxBeltRate, MinBeltRate } from './config.js'
import { modalDismissible } from './game.js'
import { cloneCells, rotateCW } from './geom.js'
import { hitFast, hitHelp, hitRestart, hitSlow } from './hits.js'
import { startMusic } from './music.js'
import { applyPlacement, evaluateDrag, toyAt } from './place.js'
import { resetGame, type Game } from './state.js'
import { eventWorld, type View } from './view.js'

// A right-click during a drag is easy to lose under pointer capture: Chrome may
// skip pointerdown for button 2 and may emit a primary pointerup in the same
// turn. Rotate from every event that reports the right button, and defer the
// drop so that pointerup cannot release the toy before the rotate arrives.

export function bindInput(canvas: HTMLCanvasElement, view: View, game: Game): void {
    const aim = (event: MouseEvent) => {
        const point = eventWorld(canvas, view, event)
        game.pointerX = point.x
        game.pointerY = point.y
    }

    window.addEventListener('pointerdown', (event: PointerEvent) => {
        startMusic()
        primeAudio()
        aim(event)
        if (event.button === 2 || (game.drag !== null && (event.buttons & 2) !== 0)) {
            rotateFromRightButton(canvas, game)
            return
        }
        if (event.button !== 0) return
        event.preventDefault()
        if (game.lost && !game.helpOpen) {
            if (modalDismissible(game)) resetGame(game)
            refreshCursor(canvas, game)
            return
        }
        if (hitHelp(game.pointerX, game.pointerY)) {
            if (!game.helpOpen || modalDismissible(game)) game.helpOpen = !game.helpOpen
            refreshCursor(canvas, game)
            return
        }
        if (game.modalAlpha > 0) {
            const onButton = hitRestart(game.pointerX, game.pointerY) || hitSlow(game.pointerX, game.pointerY) || hitFast(game.pointerX, game.pointerY)
            if (!onButton) {
                if (game.helpOpen && modalDismissible(game)) game.helpOpen = false
                refreshCursor(canvas, game)
                return
            }
            if (game.helpOpen && modalDismissible(game)) game.helpOpen = false
        }
        if (hitRestart(game.pointerX, game.pointerY)) {
            resetGame(game)
            canvas.style.cursor = 'default'
            return
        }
        if (hitSlow(game.pointerX, game.pointerY)) {
            if (game.beltRate > MinBeltRate) game.beltRate /= 2
            refreshCursor(canvas, game)
            return
        }
        if (hitFast(game.pointerX, game.pointerY)) {
            if (game.beltRate < MaxBeltRate) game.beltRate *= 2
            refreshCursor(canvas, game)
            return
        }
        if (game.lost || game.drag) return
        const hit = toyAt(game, game.pointerX, game.pointerY)
        if (!hit) {
            refreshCursor(canvas, game)
            return
        }
        game.dragGeneration++
        game.drag = {
            toyId: hit.toy.id,
            cellIndex: hit.index,
            cells: cloneCells(hit.toy.cells),
        }
        game.dragPointerId = event.pointerId
        playSelect()
        startHold()
        try {
            canvas.setPointerCapture(event.pointerId)
        } catch {
            // Synthetic events and cancelled pointers have no capture target.
        }
        refreshCursor(canvas, game)
    }, true)

    window.addEventListener('pointerup', (event: PointerEvent) => {
        aim(event)
        if (event.button === 2) {
            cancelPendingDrop(game)
            recapture(canvas, game)
            return
        }
        if (event.button !== 0) return
        if (!game.drag) {
            refreshCursor(canvas, game)
            return
        }
        if (game.spunThisClick || (event.buttons & 2) !== 0 || (event.buttons & 1) !== 0) {
            cancelPendingDrop(game)
            recapture(canvas, game)
            return
        }
        const placement = evaluateDrag(game)
        const token = ++game.releaseToken
        const generation = game.dragGeneration
        const pointerId = event.pointerId
        window.setTimeout(() => {
            if (token !== game.releaseToken || generation !== game.dragGeneration || !game.drag) return
            if (placement.valid) applyPlacement(game, placement)
            game.drag = null
            game.dragPointerId = -1
            stopHold()
            if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId)
            refreshCursor(canvas, game)
        }, 0)
    }, true)

    window.addEventListener('pointermove', (event: PointerEvent) => {
        aim(event)
        refreshCursor(canvas, game)
    }, true)

    window.addEventListener('mousedown', (event: MouseEvent) => {
        if (event.button !== 2) return
        aim(event)
        rotateFromRightButton(canvas, game)
    }, true)

    window.addEventListener('contextmenu', (event: Event) => {
        event.preventDefault()
        if (event instanceof MouseEvent) aim(event)
        cancelPendingDrop(game)
        if (game.drag && !game.spunThisClick) rotateSelection(canvas, game)
        game.spunThisClick = false
        recapture(canvas, game)
    }, true)
}

function rotateFromRightButton(canvas: HTMLCanvasElement, game: Game): void {
    cancelPendingDrop(game)
    if (!game.drag) return
    if (game.spunThisClick && performance.now() - game.spinAt < 50) return
    game.spunThisClick = true
    game.spinAt = performance.now()
    rotateSelection(canvas, game)
    recapture(canvas, game)
}

function rotateSelection(canvas: HTMLCanvasElement, game: Game): void {
    if (!game.drag) return
    game.drag.cells = rotateCW(game.drag.cells)
    refreshCursor(canvas, game)
}

function cancelPendingDrop(game: Game): void {
    game.releaseToken++
}

function recapture(canvas: HTMLCanvasElement, game: Game): void {
    if (!game.drag || game.dragPointerId < 0) return
    try {
        canvas.setPointerCapture(game.dragPointerId)
    } catch {
        // The pointer is already released, or this gesture cannot capture.
    }
}

function refreshCursor(canvas: HTMLCanvasElement, game: Game): void {
    if (game.drag) {
        canvas.style.cursor = 'grabbing'
        return
    }
    if (game.lost && !game.helpOpen) {
        canvas.style.cursor = modalDismissible(game) ? 'pointer' : 'default'
        return
    }
    if (hitRestart(game.pointerX, game.pointerY) || hitHelp(game.pointerX, game.pointerY) || (game.beltRate < MaxBeltRate && hitFast(game.pointerX, game.pointerY)) || (game.beltRate > MinBeltRate && hitSlow(game.pointerX, game.pointerY))) {
        canvas.style.cursor = 'pointer'
        return
    }
    if (!game.lost && !game.helpOpen && game.modalAlpha === 0 && toyAt(game, game.pointerX, game.pointerY)) {
        canvas.style.cursor = 'grab'
        return
    }
    canvas.style.cursor = 'default'
}

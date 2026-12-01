import { stopHold } from './audio.js'
import { PresentConveyorHeight, PresentConveyorY, VictoryScore } from './config.js'
import { bankEnergy, startPayout, stepEnergy } from './energy.js'
import { boxOrigin } from './model.js'
import { catchWaiting, resolveBeltToys, resolveBoxes, stepBelt } from './belts.js'
import { boxConveyorEmpty, spawnBox, spawnToy } from './spawn.js'
import type { Game, ModalName } from './state.js'
import { Theme } from './theme.js'

export function tick(game: Game, dt: number): boolean {
    game.clock += dt
    let jammed = false
    if (!game.lost && !game.helpOpen && game.modal !== 'help') {
        jammed = play(game, dt)
    }
    stepEnergy(game, dt)
    advanceModal(game, dt)
    return jammed
}

function play(game: Game, dt: number): boolean {
    game.gameTime += dt
    const waitingToyIds = new Set(game.toys.filter(toy => toy.place === 'belt' && !toy.riding).map(toy => toy.id))
    const waitingBoxIds = new Set(game.boxes.filter(box => !box.riding).map(box => box.id))
    const carry = stepBelt(game, dt)
    resolveBeltToys(game)
    resolveBoxes(game)
    catchWaiting(game, carry, waitingToyIds, waitingBoxIds)
    resolveBeltToys(game)
    resolveBoxes(game)
    releasePayouts(game)
    collectPresents(game)
    if (game.gameTime >= game.nextToyTime) {
        const spawned = spawnToy(game)
        if (spawned === 'jam') {
            bankEnergy(game)
            game.lost = true
            game.lossScore = game.score
            game.drag = null
            stopHold()
            return true
        }
    }
    if (boxConveyorEmpty(game) || game.gameTime >= game.nextBoxTime) spawnBox(game)
    for (const floater of game.floaters) floater.age += dt
    game.floaters = game.floaters.filter(floater => floater.age < Theme.floater.life)
    for (const sparkle of game.sparkles) {
        sparkle.age += dt
        sparkle.x += sparkle.vx * dt
        sparkle.y += sparkle.vy * dt
        sparkle.vy += Theme.sparkle.gravity * dt
    }
    game.sparkles = game.sparkles.filter(sparkle => sparkle.age < sparkle.life)
    return false
}

export function modalDismissible(game: Game): boolean {
    return game.modalShown > 0 && game.clock - game.modalShown >= Theme.modal.hold
}

function advanceModal(game: Game, dt: number): void {
    const wanted: ModalName | null = game.helpOpen ? 'help' : game.lost ? (game.lossScore >= VictoryScore ? 'victory' : 'loss') : null
    if (game.modal !== wanted) {
        game.modalShown = 0
        game.modalAlpha = approach(game.modalAlpha, 0, dt)
        if (game.modalAlpha > 0) return
        game.modal = wanted
        return
    }
    const shown = game.modalAlpha >= 1
    game.modalAlpha = approach(game.modalAlpha, wanted === null ? 0 : 1, dt)
    if (wanted !== null && !shown && game.modalAlpha >= 1) game.modalShown = game.clock
    if (wanted === null || game.modalAlpha < 1) game.modalShown = 0
}

function approach(current: number, target: number, dt: number): number {
    const step = dt / Theme.modal.fade
    if (current < target) return Math.min(target, current + step)
    if (current > target) return Math.max(target, current - step)
    return current
}

function releasePayouts(game: Game): void {
    for (const box of game.boxes) {
        if (!box.present || box.paidOut) continue
        const origin = boxOrigin(box, game.phase)
        if (origin.y + box.h < PresentConveyorY) continue
        startPayout(game, box)
    }
}

function collectPresents(game: Game): void {
    const gone = game.boxes.filter(box => box.present && boxOrigin(box, game.phase).y >= PresentConveyorY + PresentConveyorHeight)
    for (const box of gone) {
        game.toys = game.toys.filter(toy => !(toy.place === 'box' && toy.boxId === box.id))
        game.boxes = game.boxes.filter(other => other.id !== box.id)
    }
}

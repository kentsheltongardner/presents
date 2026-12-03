import { stopHold } from './audio.js'
import { MinBeltRate, ToyInterval } from './config.js'
import { type Box, type Drag, type Energy, type Floater, type Payout, type PendingToy, type Sparkle, type Toy } from './model.js'
import { stockConveyors } from './spawn.js'

export type ModalName = 'help' | 'loss' | 'victory'

export type Game = {
    phase: number
    gameTime: number
    score: number
    clock: number
    beltRate: number
    lost: boolean
    helpOpen: boolean
    lossScore: number
    modal: ModalName | null
    modalAlpha: number
    modalShown: number
    nextId: number
    nextToyTime: number
    nextBoxTime: number
    toys: Toy[]
    boxes: Box[]
    floaters: Floater[]
    sparkles: Sparkle[]
    energy: Energy[]
    payouts: Payout[]
    scoreGlow: number
    pending: PendingToy | null
    drag: Drag | null
    dragPointerId: number
    dragGeneration: number
    releaseToken: number
    spunThisClick: boolean
    spinAt: number
    pointerX: number
    pointerY: number
}

export function createGame(): Game {
    const game: Game = {
        phase: 0,
        gameTime: 0,
        score: 0,
        clock: 0,
        beltRate: MinBeltRate,
        lost: false,
        helpOpen: false,
        lossScore: 0,
        modal: null,
        modalAlpha: 0,
        modalShown: 0,
        nextId: 1,
        nextToyTime: 0,
        nextBoxTime: 0,
        toys: [],
        boxes: [],
        floaters: [],
        sparkles: [],
        energy: [],
        payouts: [],
        scoreGlow: 0,
        pending: null,
        drag: null,
        dragPointerId: -1,
        dragGeneration: 0,
        releaseToken: 0,
        spunThisClick: false,
        spinAt: 0,
        pointerX: 0,
        pointerY: 0,
    }
    resetGame(game)
    return game
}

export function resetGame(game: Game): void {
    game.phase = 0
    game.gameTime = 0
    game.score = 0
    game.clock = 0
    game.beltRate = MinBeltRate
    game.lost = false
    game.helpOpen = false
    game.modalShown = 0
    game.nextId = 1
    game.nextToyTime = ToyInterval
    game.nextBoxTime = 8
    game.toys = []
    game.boxes = []
    game.floaters = []
    game.sparkles = []
    game.energy = []
    game.payouts = []
    game.scoreGlow = 0
    stopHold()
    game.pending = null
    game.drag = null
    game.dragPointerId = -1
    game.dragGeneration++
    game.releaseToken++
    game.spunThisClick = false
    game.spinAt = 0
    stockConveyors(game)
}

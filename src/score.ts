import { pace, PresentPoints } from './config.js'
import type { Box } from './model.js'
import type { Game } from './state.js'

// Area squared, times the present point value, times how far the round has progressed.
export function presentAward(game: Game, box: Box): number {
    const area = box.w * box.h
    return Math.round(area * area * PresentPoints * pace(game.gameTime))
}

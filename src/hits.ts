import { Cell, FastX, FastY, HelpH, HelpW, HelpX, HelpY, RestartH, RestartW, RestartX, RestartY, SlowX, SlowY } from './config.js'
import { contains } from './geom.js'

export function hitRestart(x: number, y: number): boolean {
    return contains(x, y, RestartX, RestartY, RestartW, RestartH)
}

export function hitHelp(x: number, y: number): boolean {
    return contains(x, y, HelpX, HelpY, HelpW, HelpH)
}

export function hitSlow(x: number, y: number): boolean {
    return contains(x, y, SlowX, SlowY, Cell, Cell)
}

export function hitFast(x: number, y: number): boolean {
    return contains(x, y, FastX, FastY, Cell, Cell)
}

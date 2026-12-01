import { cellsOf, type Point } from './geom.js'
import { PresentColors, ToyColors } from './palette.js'
import { pick } from './random.js'

export { PresentColors, ToyColors }

const SizeBag = [1, 2, 2, 3, 3, 3, 4, 4, 5]
const SideBag = [2, 2, 3, 3, 3, 4, 4, 5]

const Shapes: readonly (readonly (readonly [number, number])[])[] = [
    [[0, 0]],
    [[0, 0], [1, 0]],
    [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [1, 0], [0, 1]],
    [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 2]],
    [[1, 0], [1, 1], [1, 2], [0, 2]],
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
    [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]],
    [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]],
    [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 0], [1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
    [[0, 0], [1, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [2, 0], [1, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
    [[1, 0], [1, 1], [1, 2], [1, 3], [0, 3]],
    [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
    [[0, 0], [0, 1], [1, 1], [0, 2], [0, 3]],
    [[1, 0], [1, 1], [0, 2], [1, 2], [0, 3]],
    [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3]],
]

export function randomShape(): Point[] {
    const size = pick(SizeBag)
    const matching = Shapes.filter(shape => shape.length === size)
    return cellsOf(pick(matching))
}

export function randomSide(): number {
    return pick(SideBag)
}

export function randomToyColor(): string {
    return pick(ToyColors)
}

export function randomPresentColor(): string {
    return pick(PresentColors)
}

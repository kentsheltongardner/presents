export const GridWidth = 16
export const GridHeight = 9
export const Cell = 1

export const TitleX = 0
export const TitleY = 0
export const TitleWidth = 10
export const TitleHeight = 1

export const ToyConveyorX = 0
export const ToyConveyorY = 1
export const ToyConveyorWidth = 10
export const ToyConveyorHeight = 5

export const BoxConveyorX = 10
export const BoxConveyorY = 0
export const BoxConveyorWidth = 6
export const BoxConveyorHeight = 8

export const TableX = 5
export const TableY = 6
export const TableWidth = 5
export const TableHeight = 3

export const PresentConveyorX = 10
export const PresentConveyorY = 8
export const PresentConveyorWidth = 6
export const PresentConveyorHeight = 1

export const ScoreX = 0
export const ScoreY = 6
export const ScoreWidth = 2
export const ScoreHeight = 3

export const ButtonsX = 2
export const ButtonsY = 6
export const ButtonsWidth = 3
export const ButtonsHeight = 3

export const SlowX = ButtonsX
export const SlowY = ButtonsY
export const FastX = ButtonsX + Cell * 2
export const FastY = ButtonsY
export const SpeedX = ButtonsX + Cell
export const SpeedY = ButtonsY
export const RestartX = ButtonsX
export const RestartY = ButtonsY + Cell
export const RestartW = ButtonsWidth
export const RestartH = Cell
export const HelpX = ButtonsX
export const HelpY = ButtonsY + Cell * 2
export const HelpW = ButtonsWidth
export const HelpH = Cell

export const BeltSpeed = 0.28
export const MinBeltRate = 1
export const MaxBeltRate = 16
// Seconds of play for the belt, and for present scores, to double.
export const PaceSeconds = 90

export function pace(gameTime: number): number {
    return 1 + gameTime / PaceSeconds
}
// The belt keeps sliding under a still pointer. Ignore smaller pointer travel so the
// ghost does not hop between cells, or flip color, until the pointer really moves.
export const SelectorStick = 0.25
export const ToyInterval = 3.6
export const BoxInterval = 9.5
export const MaxStep = 0.05

export const PresentPoints = 2
export const VictoryScore = 2026

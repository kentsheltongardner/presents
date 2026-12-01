export const Face = 'Cambria, Georgia, "Palatino Linotype", serif'
export const Figures = 'Cambria, Georgia, "Palatino Linotype", serif'

// Cloth, metal, and wood.
export const Black = '#000000'
export const White = '#ffffff'
export const Ink = '#161310'
export const Ivory = '#f4efe6'
export const Parchment = '#f0e2c4'
export const Hint = '#d9cbb0'
export const ButtonInk = '#2a221c'
export const Gold = '#c4a36a'
export const GoldDeep = '#8d6e3f'
export const ButtonStone = '#a3988c'
export const Walnut = '#4a2f22'

// Toy lacquer.
export const Cranberry = '#9c3044'
export const Pine = '#176b42'
export const Champagne = '#c09638'
export const Delft = '#2a4c7e'
export const Plum = '#74325a'
export const Copper = '#c25a22'
export const Sage = '#5a722e'
export const Blush = '#b05264'
export const Spruce = '#165e68'
export const Claret = '#7a2038'
export const ToyColors = [Cranberry, Pine, Champagne, Delft, Plum, Copper, Sage, Blush, Spruce, Claret]

// Present wrap.
export const PresentClaret = '#8c303c'
export const PresentPine = '#1f5e45'
export const PresentDelft = '#2e4d73'
export const PresentColors = [PresentClaret, PresentPine, PresentDelft]

// Toy finish and placement.
export const ToyEdge = '#1a120e'
export const Sheen = '#fff4e0'
export const SheenGlow = withAlpha(Sheen, 0.2)
export const SheenClear = withAlpha(Sheen, 0)
export const PlaceYes = '#7dcea0'
export const PlaceNo = '#e09090'

// Conveyor.
export const Bed = '#0b0908'
export const Rail = '#100e0c'
export const Belt = '#1c1612'
export const SlatFace = '#2e2824'
export const SlatGilt = withAlpha(Gold, 0.55)
export const SlatShadow = withAlpha(Black, 0.45)
export const SlatRivet = '#9a9691'

// Table.
export const Board = '#6e4e38'
export const BoardEdge = '#4a3326'
const Warm = '#ffecd2'
const Umber = '#2a180e'
export const BoardLight = withAlpha(Warm, 0.16)
export const BoardShade = withAlpha(Umber, 0.28)

// Gate. Clear is idle, blocked is an open box, pass is a present.
export const GateClear = '#3d78c4'
export const GateClearEdge = '#1c4578'
export const GateBlocked = '#c44747'
export const GateBlockedEdge = '#7a2428'
export const GatePass = '#2f9a58'
export const GatePassEdge = '#1a5c34'

// Box.
export const BoxFloor = '#2a1a12'
export const BoxWall = '#6e4a30'

// Effects. Shadows fall down and right from a light at the top left.
const ShadowGray = '#141210'
export const CastShadow = withAlpha(ShadowGray, 0.5)
const CandleWhite = '#fff4e0'
const CandleYellow = '#ffd24a'
const CandleOrange = '#f07820'
const CandleRed = '#c4232a'
export const VignetteWhite = withAlpha(CandleWhite, 0.34)
export const VignetteYellow = withAlpha(CandleYellow, 0.46)
export const VignetteOrange = withAlpha(CandleOrange, 0.56)
export const VignetteRed = withAlpha(CandleRed, 0.66)
export const Spark = '#fffaf4'
export const FloaterShadow = withAlpha(Black, 0.65)
const MoteGold = '#ffe7a8'
const MoteWhite = '#fff8e6'
export const MoteGoldColor = MoteGold
export const MoteWhiteColor = MoteWhite
export const MoteGlow = withAlpha(MoteGold, 0.82)
export const MoteFade = withAlpha(MoteGold, 0)
export const ScoreGlowCore = withAlpha(MoteWhite, 0.95)
export const ScoreGlowMid = withAlpha(MoteGold, 0.62)
export const ScoreGlowClear = withAlpha(MoteGold, 0)

// Modal.
export const ModalFill = '#1c1814'
export const ModalScrim = withAlpha(Black, 0.74)
export const ModalShadow = withAlpha(Black, 0.5)
export const ModalWash = withAlpha(White, 0.045)
export const ModalInner = withAlpha(Gold, 0.4)

export function mix(hex: string, toward: string, amount: number): string {
    const from = rgb(hex)
    const to = rgb(toward)
    const channel = (a: number, b: number) => Math.round(a + (b - a) * amount)
    return 'rgb(' + channel(from[0], to[0]) + ',' + channel(from[1], to[1]) + ',' + channel(from[2], to[2]) + ')'
}

function withAlpha(hex: string, alpha: number): string {
    const [r, g, b] = rgb(hex)
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')'
}

function rgb(hex: string): [number, number, number] {
    const value = Number.parseInt(hex.slice(1), 16)
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

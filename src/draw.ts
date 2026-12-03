import {
    BoxConveyorHeight,
    BoxConveyorWidth,
    BoxConveyorX,
    BoxConveyorY,
    ButtonsHeight,
    ButtonsWidth,
    ButtonsX,
    ButtonsY,
    Cell,
    FastX,
    FastY,
    HelpH,
    HelpW,
    HelpX,
    HelpY,
    GridHeight,
    GridWidth,
    PresentConveyorHeight,
    PresentConveyorWidth,
    PresentConveyorX,
    PresentConveyorY,
    RestartH,
    RestartW,
    RestartX,
    RestartY,
    VictoryScore,
    ScoreHeight,
    ScoreWidth,
    ScoreX,
    ScoreY,
    SlowX,
    SlowY,
    SpeedX,
    SpeedY,
    TableHeight,
    TableWidth,
    TableX,
    TableY,
    TitleHeight,
    TitleWidth,
    TitleX,
    TitleY,
    ToyConveyorHeight,
    ToyConveyorWidth,
    ToyConveyorX,
    ToyConveyorY,
} from './config.js'
import type { Point } from './geom.js'
import { energyPoint, energyProgress } from './energy.js'
import { ButtonStone, Face, Figures, Gold, GoldDeep, Ink, Ivory, mix, MoteWhiteColor } from './palette.js'
import type { Game } from './state.js'
import { boxOrigin, toyOrigin, type Box, type Toy } from './model.js'
import { traceToy } from './outline.js'
import { evaluateDrag } from './place.js'
import { Theme } from './theme.js'
import type { View } from './view.js'

export function render(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, view: View, game: Game): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = Theme.page
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, GridWidth, GridHeight)
    ctx.clip()
    drawBelt(ctx, game.phase, ToyConveyorX, ToyConveyorY, ToyConveyorWidth, ToyConveyorHeight, 'x')
    drawBelt(ctx, game.phase, BoxConveyorX, BoxConveyorY, BoxConveyorWidth, BoxConveyorHeight, 'y')
    drawBelt(ctx, game.phase, PresentConveyorX, PresentConveyorY, PresentConveyorWidth, PresentConveyorHeight, 'y')
    drawTable(ctx)
    drawDropShadows(ctx, game)
    drawToyStop(ctx)
    drawBoxes(ctx, game)
    drawGate(ctx, game)
    drawLooseToys(ctx, game)
    drawSelection(ctx, game)
    drawSparkles(ctx, game, false)
    drawPresentAwards(ctx, game)
    drawFloaters(ctx, game)
    drawTitle(ctx)
    drawButtons(ctx, game)
    drawEnergy(ctx, game)
    drawScore(ctx, game)
    drawDrag(ctx, game)
    drawVignette(ctx)
    drawScoreCelebrate(ctx, game)
    drawSparkles(ctx, game, true)
    drawSnow(ctx, game.clock)
    drawModals(ctx, game)
    ctx.restore()
}

function drawVignette(ctx: CanvasRenderingContext2D): void {
    const vignette = Theme.vignette
    const cx = GridWidth / 2
    const cy = GridHeight / 2
    const outer = Math.hypot(cx, cy)
    const wash = ctx.createRadialGradient(cx, cy, 0, cx, cy, outer)
    wash.addColorStop(0, vignette.white)
    wash.addColorStop(vignette.yellowAt, vignette.yellow)
    wash.addColorStop(vignette.orangeAt, vignette.orange)
    wash.addColorStop(1, vignette.red)
    ctx.save()
    ctx.globalCompositeOperation = vignette.operation
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, GridWidth, GridHeight)
    ctx.restore()
}

function drawBelt(
    ctx: CanvasRenderingContext2D,
    phase: number,
    x: number,
    y: number,
    w: number,
    h: number,
    axis: 'x' | 'y',
): void {
    const conveyor = Theme.conveyor
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()
    ctx.fillStyle = conveyor.bed
    ctx.fillRect(x, y, w, h)
    drawUnderBelts(ctx, x, y, w, h, axis === 'x')
    const pitch = conveyor.pitch
    const origin = phase + conveyor.center
    const slats: number[] = []
    const rail = conveyor.railThickness
    if (axis === 'x') {
        let sx = origin + Math.ceil((x - pitch - origin) / pitch) * pitch
        for (; sx < x + w + pitch; sx += pitch) slats.push(sx)
        for (const sx of slats) drawSlat(ctx, sx, y, h, true)
        for (const sx of slats) drawSlatHardware(ctx, sx, y, h, true)
        ctx.fillStyle = conveyor.rail
        ctx.fillRect(x, y, w, rail)
        ctx.fillRect(x, y + h - rail, w, rail)
    } else {
        let sy = origin + Math.ceil((y - pitch - origin) / pitch) * pitch
        for (; sy < y + h + pitch; sy += pitch) slats.push(sy)
        for (const sy of slats) drawSlat(ctx, sy, x, w, false)
        for (const sy of slats) drawSlatHardware(ctx, sy, x, w, false)
        ctx.fillStyle = conveyor.rail
        ctx.fillRect(x, y, rail, h)
        ctx.fillRect(x + w - rail, y, rail, h)
    }
    ctx.restore()
}

function drawUnderBelts(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, verticalSlats: boolean): void {
    const conveyor = Theme.conveyor
    ctx.fillStyle = conveyor.belt
    const cross = verticalSlats ? y : x
    const span = verticalSlats ? h : w
    const inset = conveyor.beltInset
    for (const p of [cross + inset, cross + span / 2, cross + span - inset]) {
        if (verticalSlats) ctx.fillRect(x, p - conveyor.beltWidth / 2, w, conveyor.beltWidth)
        else ctx.fillRect(p - conveyor.beltWidth / 2, y, conveyor.beltWidth, h)
    }
}

function drawSlat(ctx: CanvasRenderingContext2D, along: number, cross: number, span: number, vertical: boolean): void {
    const conveyor = Theme.conveyor
    const start = along - conveyor.slatThickness / 2
    const edge = conveyor.edge
    ctx.fillStyle = conveyor.slat
    if (vertical) ctx.fillRect(start, cross, conveyor.slatThickness, span)
    else ctx.fillRect(cross, start, span, conveyor.slatThickness)
    ctx.fillStyle = conveyor.gilt
    if (vertical) ctx.fillRect(start, cross, edge, span)
    else ctx.fillRect(cross, start, span, edge)
    ctx.fillStyle = conveyor.shadow
    if (vertical) ctx.fillRect(start + conveyor.slatThickness - edge, cross, edge, span)
    else ctx.fillRect(cross, start + conveyor.slatThickness - edge, span, edge)
}

function drawSlatHardware(ctx: CanvasRenderingContext2D, along: number, cross: number, span: number, vertical: boolean): void {
    const conveyor = Theme.conveyor
    const start = along - conveyor.slatThickness / 2
    const inset = conveyor.fastenerInset
    ctx.fillStyle = conveyor.rivet
    for (const a of [start + inset, start + conveyor.slatThickness - inset]) {
        for (const c of [cross + inset, cross + span - inset]) {
            ctx.beginPath()
            ctx.arc(vertical ? a : c, vertical ? c : a, conveyor.fastenerRadius, 0, Math.PI * 2)
            ctx.fill()
        }
    }
}

function drawTable(ctx: CanvasRenderingContext2D): void {
    const table = Theme.table
    ctx.fillStyle = table.frame
    ctx.fillRect(TableX, TableY, TableWidth, TableHeight)
    const margin = table.margin
    const boardH = Cell - margin * 2
    const x = TableX + margin
    const w = TableWidth - margin * 2
    const inset = table.fastenerInset
    const highlight = table.highlight
    for (let row = 0; row < TableHeight; row++) {
        const y = TableY + row + margin
        ctx.fillStyle = table.board
        ctx.fillRect(x, y, w, boardH)
        ctx.fillStyle = table.boardLight
        ctx.fillRect(x, y, w, highlight)
        ctx.fillStyle = table.boardShade
        ctx.fillRect(x, y + boardH - highlight, w, highlight)
        ctx.fillStyle = GoldDeep
        for (const px of [x + inset, x + w - inset]) {
            for (const py of [y + inset, y + boardH - inset]) {
                ctx.beginPath()
                ctx.arc(px, py, table.fastenerRadius, 0, Math.PI * 2)
                ctx.fill()
            }
        }
    }
}

function drawToyStop(ctx: CanvasRenderingContext2D): void {
    const stop = Theme.stop
    ctx.fillStyle = Ink
    ctx.fillRect(ToyConveyorX + ToyConveyorWidth - stop.thickness, ToyConveyorY, stop.thickness, ToyConveyorHeight)
    ctx.fillStyle = Gold
    ctx.fillRect(ToyConveyorX + ToyConveyorWidth - stop.thickness, ToyConveyorY, stop.gilt, ToyConveyorHeight)
}

function drawGate(ctx: CanvasRenderingContext2D, game: Game): void {
    const gate = Theme.gate
    const count = BoxConveyorWidth * gate.perCell
    const spacing = BoxConveyorWidth / count
    const y = PresentConveyorY
    for (let i = 0; i < count; i++) {
        const x = BoxConveyorX + spacing * (i + Cell / 2)
        const pressure = gatePressure(game, x)
        ctx.beginPath()
        ctx.arc(x, y, gate.radius, 0, Math.PI * 2)
        ctx.fillStyle = pressure === 'present' ? gate.pass : pressure === 'box' ? gate.blocked : gate.clear
        ctx.fill()
        ctx.lineWidth = gate.stroke
        ctx.strokeStyle = pressure === 'present' ? gate.passEdge : pressure === 'box' ? gate.blockedEdge : gate.clearEdge
        ctx.stroke()
    }
}

function gatePressure(game: Game, x: number): 'clear' | 'box' | 'present' {
    let blocked = false
    for (const box of game.boxes) {
        if (!pressesGate(game, box, x)) continue
        if (box.present) return 'present'
        blocked = true
    }
    return blocked ? 'box' : 'clear'
}

function pressesGate(game: Game, box: Box, x: number): boolean {
    const origin = boxOrigin(box, game.phase)
    if (x < origin.x || x >= origin.x + box.w) return false
    const line = PresentConveyorY
    const slop = Theme.gate.press
    return origin.y + box.h >= line - slop && origin.y <= line + slop
}

function drawDropShadows(ctx: CanvasRenderingContext2D, game: Game): void {
    ctx.beginPath()
    for (const box of game.boxes) {
        const origin = boxOrigin(box, game.phase)
        addCastShadow(ctx, origin.x, origin.y, box.w, box.h)
    }
    for (const toy of game.toys) {
        if (toy.place === 'box') continue
        const origin = toyOrigin(toy, game.phase, game.boxes)
        if (!origin) continue
        addToyShadow(ctx, toy.cells, origin.x, origin.y)
    }
    fillShadow(ctx)
}

function drawBoxes(ctx: CanvasRenderingContext2D, game: Game): void {
    const ordered = game.boxes.slice().sort((a, b) => boxOrigin(a, game.phase).y - boxOrigin(b, game.phase).y)
    for (const box of ordered) drawBox(ctx, game, box)
}

function drawBox(ctx: CanvasRenderingContext2D, game: Game, box: Box): void {
    const origin = boxOrigin(box, game.phase)
    const x = origin.x
    const y = origin.y
    if (box.present) {
        drawPresent(ctx, game, x, y, box.w, box.h, box.color, box.id)
        return
    }
    const wood = Theme.box
    const wall = wood.wallThickness
    ctx.fillStyle = wood.shell
    ctx.fillRect(x, y, box.w, box.h)
    ctx.fillStyle = wood.floor
    ctx.fillRect(x + wall, y + wall, box.w - wall * 2, box.h - wall * 2)
    ctx.save()
    ctx.beginPath()
    ctx.rect(x + wall, y + wall, box.w - wall * 2, box.h - wall * 2)
    ctx.clip()
    const packed = game.toys.filter(toy => toy.place === 'box' && toy.boxId === box.id)
    drawPackedShadows(ctx, packed, x, y, box.w, box.h)
    for (const toy of packed) {
        drawToy(ctx, toy.cells, x + toy.gx, y + toy.gy, toy.color)
        drawFace(ctx, toy.cells, x + toy.gx, y + toy.gy, gazeOf(game, toy.id), toy.faceCell, 0)
    }
    ctx.restore()
    ctx.fillStyle = wood.wall
    ctx.fillRect(x, y, box.w, wall)
    ctx.fillRect(x, y + box.h - wall, box.w, wall)
    ctx.fillRect(x, y, wall, box.h)
    ctx.fillRect(x + box.w - wall, y, wall, box.h)
    ctx.fillStyle = Gold
    ctx.fillRect(x, y, box.w, wood.gilt)
    ctx.fillRect(x, y, wood.gilt, box.h)
}

function drawPresent(ctx: CanvasRenderingContext2D, game: Game, x: number, y: number, w: number, h: number, color: string, id: number): void {
    const present = Theme.present
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = Gold
    ctx.lineWidth = present.stroke
    ctx.strokeRect(x + present.inset, y + present.inset, w - present.inset * 2, h - present.inset * 2)
    drawPresentFace(ctx, game, x, y, w, h, id)
    const span = Math.min(w, h)
    const band = Math.max(Math.min(present.ribbon, span * present.ribbonRatio), present.mouthStroke * span)
    ctx.save()
    ctx.globalAlpha = 1
    ctx.fillStyle = present.ribbonColor
    ctx.fillRect(x, y + (h - band) / 2, w, band)
    ctx.fillRect(x + (w - band) / 2, y, band, h)
    ctx.restore()
}

function drawPresentFace(ctx: CanvasRenderingContext2D, game: Game, x: number, y: number, w: number, h: number, id: number): void {
    const present = Theme.present
    const span = Math.min(w, h)
    const cx = x + w / 2
    const cy = y + h / 2
    const gaze = gazeOf(game, id)
    const open = eyeOpen(gaze.time, gaze.seed)
    const scale = (present.eyeRadius * span) / Theme.face.eyeRadius
    const spread = present.eyeSpread * span
    const lift = present.eyeLift * span
    drawEye(ctx, cx - spread, cy - lift, gaze, open, scale)
    drawEye(ctx, cx + spread, cy - lift, gaze, open, scale)
    ctx.save()
    ctx.strokeStyle = Theme.face.mouth
    ctx.lineWidth = present.mouthStroke * span
    ctx.lineCap = 'round'
    const mouthY = cy + present.mouthDrop * span
    const half = present.mouthHalf * span
    ctx.beginPath()
    ctx.moveTo(cx - half, mouthY)
    ctx.quadraticCurveTo(cx, mouthY + present.mouthDepth * span, cx + half, mouthY)
    ctx.stroke()
    ctx.restore()
}

function drawLooseToys(ctx: CanvasRenderingContext2D, game: Game): void {
    for (const toy of game.toys) {
        if (toy.place === 'box') continue
        const origin = toyOrigin(toy, game.phase, game.boxes)
        if (!origin) continue
        drawToy(ctx, toy.cells, origin.x, origin.y, toy.color)
        drawFace(ctx, toy.cells, origin.x, origin.y, gazeOf(game, toy.id), toy.faceCell, worryOf(toy, origin))
    }
}

function addCastShadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    const light = Theme.light
    ctx.rect(x + light.x, y + light.y, w, h)
}

function drawPackedShadows(ctx: CanvasRenderingContext2D, toys: readonly Toy[], x: number, y: number, w: number, h: number): void {
    const light = Theme.light
    const wall = Theme.box.wallThickness
    const innerX = x + wall
    const innerY = y + wall
    const innerW = w - wall * 2
    const innerH = h - wall * 2
    if (innerW <= 0 || innerH <= 0) return
    ctx.beginPath()
    ctx.rect(innerX, innerY, innerW, Math.min(light.interior, innerH))
    ctx.rect(innerX, innerY, Math.min(light.interior, innerW), innerH)
    for (const toy of toys) addToyShadow(ctx, toy.cells, x + toy.gx, y + toy.gy)
    fillShadow(ctx)
}

function addToyShadow(ctx: CanvasRenderingContext2D, cells: readonly Point[], ox: number, oy: number): void {
    const light = Theme.light
    const toy = Theme.toy
    traceToy(ctx, cells, ox + light.x, oy + light.y, toy.inset, toy.radius, true)
}

function fillShadow(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = Theme.light.shadow
    ctx.fill()
}

function drawSelection(ctx: CanvasRenderingContext2D, game: Game): void {
    const drag = game.drag
    if (!drag) return
    const toy = game.toys.find(item => item.id === drag.toyId)
    if (!toy) return
    const origin = toyOrigin(toy, game.phase, game.boxes)
    if (!origin) return
    const look = Theme.toy
    if (!traceToy(ctx, toy.cells, origin.x, origin.y, look.inset, look.radius)) return
    ctx.strokeStyle = look.select
    ctx.lineWidth = look.selectStroke
    ctx.lineJoin = 'round'
    ctx.stroke()
}

function drawDrag(ctx: CanvasRenderingContext2D, game: Game): void {
    if (!game.drag) return
    const placement = evaluateDrag(game)
    drawIndicator(ctx, game.drag.cells, placement.anchorX, placement.anchorY, placement.valid)
}

type Gaze = { x: number; y: number; time: number; seed: number }

function gazeOf(game: Game, seed: number): Gaze {
    return { x: game.pointerX, y: game.pointerY, time: game.clock, seed }
}

function drawToy(ctx: CanvasRenderingContext2D, cells: readonly Point[], ox: number, oy: number, color: string): void {
    const toy = Theme.toy
    if (!traceToy(ctx, cells, ox, oy, toy.inset, toy.radius)) return
    ctx.fillStyle = color
    ctx.fill()
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const cell of cells) {
        minX = Math.min(minX, ox + cell.x)
        minY = Math.min(minY, oy + cell.y)
        maxX = Math.max(maxX, ox + cell.x + Cell)
        maxY = Math.max(maxY, oy + cell.y + Cell)
    }
    ctx.save()
    ctx.clip()
    const sheen = ctx.createLinearGradient(minX, minY, minX, maxY)
    sheen.addColorStop(0, toy.sheenGlow)
    sheen.addColorStop(toy.sheenStop, toy.sheenClear)
    ctx.fillStyle = sheen
    ctx.fillRect(minX, minY, maxX - minX, maxY - minY)
    ctx.restore()
    if (!traceToy(ctx, cells, ox, oy, toy.inset, toy.radius)) return
    ctx.strokeStyle = mix(color, toy.edge, toy.shade)
    ctx.lineWidth = toy.stroke
    ctx.lineJoin = 'round'
    ctx.stroke()
}

function eyeOpen(time: number, seed: number): number {
    const face = Theme.face
    const cycle = (time + seed * face.blinkStagger) % face.blinkEvery
    if (cycle >= face.blink) return 1
    return Math.abs((cycle / face.blink) * 2 - 1)
}

function worryOf(toy: Toy, origin: Point): number {
    if (toy.place !== 'belt' || toy.riding) return 0
    let minX = Infinity
    let maxX = -Infinity
    for (const cell of toy.cells) {
        minX = Math.min(minX, origin.x + cell.x)
        maxX = Math.max(maxX, origin.x + cell.x + Cell)
    }
    const center = (minX + maxX) / 2
    const stop = ToyConveyorX + ToyConveyorWidth
    const along = (stop - center) / ToyConveyorWidth
    if (along <= 0) return 0
    if (along >= 1) return 1
    return along
}

function drawFace(
    ctx: CanvasRenderingContext2D,
    cells: readonly Point[],
    ox: number,
    oy: number,
    gaze: Gaze,
    faceCell: number,
    worry: number,
): void {
    const cell = cells[faceCell]
    if (!cell) return
    const face = Theme.face
    const cx = ox + cell.x + Cell / 2
    const cy = oy + cell.y + Cell / 2
    const open = eyeOpen(gaze.time, gaze.seed)
    const scale = 1 + worry * face.worry
    const radius = face.eyeRadius * scale
    const spread = face.eyeSpread + (radius - face.eyeRadius) * face.worrySpread
    const shake = faceShake(gaze.time, gaze.seed)
    const jx = shake.x * worry * face.worryJitter
    const jy = shake.y * worry * face.worryJitter
    drawEye(ctx, cx - spread + jx, cy - face.eyeLift + jy, gaze, open, scale)
    drawEye(ctx, cx + spread + jx, cy - face.eyeLift + jy, gaze, open, scale)
    ctx.save()
    ctx.strokeStyle = face.mouth
    ctx.lineWidth = face.mouthStroke
    ctx.lineCap = 'round'
    const mouthX = cx + jx
    const mouthY = cy + face.mouthSeat + jy
    const depth = face.mouthDepth * (1 - worry * 2)
    ctx.beginPath()
    ctx.moveTo(mouthX - face.mouthHalf, mouthY)
    ctx.quadraticCurveTo(mouthX, mouthY + depth, mouthX + face.mouthHalf, mouthY)
    ctx.stroke()
    ctx.restore()
}

function faceShake(time: number, seed: number): Point {
    const t = time * Theme.face.worryRate + seed
    return {
        x: Math.sin(t) * 0.65 + Math.sin(t * 2.7 + 0.6) * 0.35,
        y: Math.sin(t * 1.6 + 1.1) * 0.65 + Math.sin(t * 3.4) * 0.35,
    }
}

function drawEye(ctx: CanvasRenderingContext2D, eyeX: number, eyeY: number, gaze: Gaze, open: number, scale: number): void {
    const face = Theme.face
    const radius = face.eyeRadius * scale
    const pupilRadius = face.pupilRadius * scale
    const travel = face.pupilTravel * scale
    ctx.save()
    if (open < face.closed) {
        ctx.strokeStyle = face.eye
        ctx.lineWidth = face.lid * scale
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(eyeX - radius, eyeY)
        ctx.lineTo(eyeX + radius, eyeY)
        ctx.stroke()
        ctx.restore()
        return
    }
    ctx.translate(eyeX, eyeY)
    ctx.scale(1, open)
    ctx.fillStyle = face.eye
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.clip()
    const dx = gaze.x - eyeX
    const dy = gaze.y - eyeY
    const dist = Math.hypot(dx, dy)
    if (dist > 0) {
        ctx.fillStyle = face.pupil
        ctx.beginPath()
        ctx.arc((dx / dist) * travel, ((dy / dist) * travel) / open, pupilRadius, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.restore()
}

function drawIndicator(ctx: CanvasRenderingContext2D, cells: readonly Point[], ox: number, oy: number, ok: boolean): void {
    const toy = Theme.toy
    if (!traceToy(ctx, cells, ox, oy, toy.inset, toy.radius)) return
    ctx.save()
    ctx.globalAlpha = toy.indicatorAlpha
    ctx.fillStyle = ok ? toy.placeYes : toy.placeNo
    ctx.fill()
    ctx.restore()
}

function drawSparkles(ctx: CanvasRenderingContext2D, game: Game, impact: boolean): void {
    const sparkleLook = Theme.sparkle
    for (const sparkle of game.sparkles) {
        if (sparkle.impact !== impact) continue
        const t = sparkle.age / sparkle.life
        const s = sparkle.size * (1 - t * sparkleLook.shrink)
        ctx.save()
        ctx.translate(sparkle.x, sparkle.y)
        ctx.rotate(sparkle.spin + sparkle.age * sparkleLook.spin)
        ctx.globalAlpha = Math.max(0, 1 - t * t)
        ctx.fillStyle = sparkle.color
        drawStar(ctx, s, sparkleLook.point, sparkleLook.waist)
        ctx.restore()
    }
    ctx.globalAlpha = 1
}

function drawPresentAwards(ctx: CanvasRenderingContext2D, game: Game): void {
    const present = Theme.present
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const payout of game.payouts) {
        if (payout.remaining <= 0) continue
        const text = '+' + String(payout.remaining)
        const maxWidth = payout.width - present.awardInset * 2
        let size = present.awardSize
        ctx.font = typeface(size)
        const measured = ctx.measureText(text).width
        if (maxWidth > 0 && measured > maxWidth) size *= maxWidth / measured
        ctx.font = typeface(size)
        ctx.fillStyle = Theme.floater.shadow
        ctx.fillText(text, payout.x + present.awardShadow, payout.y + present.awardShadow)
        ctx.fillStyle = Gold
        ctx.fillText(text, payout.x, payout.y)
    }
    ctx.restore()
}

function drawFloaters(ctx: CanvasRenderingContext2D, game: Game): void {
    const floaterLook = Theme.floater
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = typeface(floaterLook.size)
    for (const floater of game.floaters) {
        ctx.globalAlpha = Math.max(0, 1 - floater.age / floaterLook.life)
        const y = floater.y - floater.age * floaterLook.rise
        ctx.fillStyle = floaterLook.shadow
        ctx.fillText(floater.text, floater.x + floaterLook.shadowOffset, y + floaterLook.shadowOffset)
        ctx.fillStyle = Gold
        ctx.fillText(floater.text, floater.x, y)
    }
    ctx.globalAlpha = 1
}

const vortexX = [0, 0, 0]
const vortexY = [0, 0, 0]
const curled = { x: 0, y: 0 }

function drawSnow(ctx: CanvasRenderingContext2D, time: number): void {
    const snow = Theme.snow
    // Integrated, so a flurry changes speed without jumping the flakes to a new place.
    const gust = snowGustShift(time)
    placeVortices(time)
    ctx.save()
    ctx.fillStyle = snow.color
    for (let i = 0; i < snow.count; i++) {
        const depth = unit(i + 1.7)
        const heading = (unit(i + 2.2) - 0.5) * snow.spread
        const speed = snow.fall * (0.7 + depth * 0.6) * (0.75 + unit(i + 3.1) * snow.speedSpread)
        const drift = (unit(i + 5.5) - 0.32) * snow.wind * (0.65 + depth)
        const vx = Math.sin(heading) * speed + drift
        const vy = Math.cos(heading) * speed
        const boost = snow.flurryBoost * (0.6 + depth * 0.55) * (0.7 + unit(i + 6.2) * 0.6)
        const shear = (unit(i + 7.4) - 0.5) * 1.1
        const flutter = snow.flutter * (0.45 + depth)
        let x = unit(i + 8.3) * GridWidth + time * vx + Math.sin(heading + shear) * boost * gust
        let y = unit(i + 13.9) * GridHeight + time * vy + Math.cos(heading + shear * 0.45) * boost * gust
        x += Math.sin(time * (0.8 + unit(i + 1.1) * 1.5) + unit(i + 4.1) * Math.PI * 2) * flutter
        y += Math.sin(time * (0.5 + unit(i + 2.8) * 1.2) + unit(i + 9.2) * Math.PI * 2) * flutter * 0.7
        x = wrap(x, GridWidth)
        y = wrap(y, GridHeight)
        const curled = whirl(x, y, time, depth, gust)
        const size = snow.sizeFar + (snow.size - snow.sizeFar) * depth
        const alpha = snow.alphaFar + (snow.alpha - snow.alphaFar) * depth
        ctx.globalAlpha = alpha * snow.haloAlpha
        ctx.beginPath()
        ctx.arc(curled.x, curled.y, size * snow.halo, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(curled.x, curled.y, size, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.restore()
}

function placeVortices(time: number): void {
    const snow = Theme.snow
    for (let v = 0; v < snow.whorls; v++) {
        const pace = 0.45 + unit(v + 8.1) * 0.9
        vortexX[v] = wrap(unit(v + 1.3) * GridWidth + time * snow.whorlDrift * pace, GridWidth)
        vortexY[v] = wrap(unit(v + 4.7) * GridHeight + time * snow.whorlDrift * 0.62 * (0.4 + unit(v + 2.4)), GridHeight)
    }
}

function whirl(x: number, y: number, time: number, depth: number, gust: number): { x: number; y: number } {
    const snow = Theme.snow
    let ox = 0
    let oy = 0
    for (let v = 0; v < snow.whorls; v++) {
        const radius = snow.whorl * (0.72 + unit(v + 0.4) * 0.55)
        const dx = wrapDelta(x - (vortexX[v] ?? x), GridWidth)
        const dy = wrapDelta(y - (vortexY[v] ?? y), GridHeight)
        const dist = Math.hypot(dx, dy)
        const falloff = Math.exp(-(dist * dist) / (radius * radius)) * (dist / (dist + radius * 0.4))
        const sign = v % 2 === 0 ? 1 : -1
        const spin = sign * (snow.whorlSpin * time + snow.whorlGust * gust) + unit(v + 3.3) * Math.PI * 2
        const ang = Math.atan2(dy, dx) + spin
        const mag = falloff * snow.whorlPull * (0.55 + depth * 0.7)
        const radial = Math.sin(spin * 0.65 + v) * 0.32
        ox += (Math.cos(ang) * radial - Math.sin(ang)) * mag
        oy += (Math.sin(ang) * radial + Math.cos(ang)) * mag
    }
    curled.x = wrap(x + ox, GridWidth)
    curled.y = wrap(y + oy, GridHeight)
    return curled
}

function snowGustShift(time: number): number {
    const snow = Theme.snow
    const a = snow.flurryA
    const b = snow.flurryB
    const c = snow.flurryC
    const p = snow.flurryPhase
    const q = snow.flurryPhaseB
    // Integral of sin(at) * sin(bt + p) * sin(ct + q). The product peaks only when the three line up.
    return 0.25 * (
        sineIntegral(time, a + b - c, p - q)
        + sineIntegral(time, -a + b + c, p + q)
        + sineIntegral(time, a - b + c, q - p)
        - sineIntegral(time, a + b + c, p + q)
    )
}

function sineIntegral(time: number, freq: number, phase: number): number {
    return -Math.cos(freq * time + phase) / freq
}

function unit(n: number): number {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
    return x - Math.floor(x)
}

function wrap(value: number, span: number): number {
    return value - Math.floor(value / span) * span
}

function wrapDelta(delta: number, span: number): number {
    const wrapped = wrap(delta, span)
    return wrapped > span / 2 ? wrapped - span : wrapped
}

function drawModals(ctx: CanvasRenderingContext2D, game: Game): void {
    if (game.modal === null || game.modalAlpha <= 0) return
    ctx.save()
    ctx.globalAlpha = game.modalAlpha
    ctx.fillStyle = Theme.modal.scrim
    ctx.fillRect(0, 0, GridWidth, GridHeight)
    if (game.modal === 'loss') drawLoss(ctx, game)
    else if (game.modal === 'victory') drawVictory(ctx)
    else drawHelp(ctx)
    ctx.restore()
}

function drawLoss(ctx: CanvasRenderingContext2D, game: Game): void {
    const loss = Theme.loss
    const frame = Theme.modal
    const title = 'Whoops!'
    const body = "Little Timmy isn't getting any presents this year..."
    const score = String(game.lossScore)
    const secret = 'If you score at least ' + VictoryScore + ' points, a secret will be revealed!'
    const hint = 'Click anywhere to play again.'
    const content = Math.max(
        textWidth(ctx, title, loss.titleSize),
        textWidth(ctx, body, loss.bodySize),
        textWidth(ctx, 'SCORE', loss.scoreLabelSize),
        textWidth(ctx, score, loss.scoreSize, true),
        textWidth(ctx, secret, loss.secretSize),
        textWidth(ctx, hint, loss.hintSize),
    )
    const layout = layoutModal(content, loss.titleSize, [
        { size: loss.bodySize, spaceBefore: frame.afterRule },
        { size: loss.scoreLabelSize, spaceBefore: frame.blockGap },
        { size: loss.scoreSize, spaceBefore: loss.scoreGap },
        { size: loss.secretSize, spaceBefore: frame.blockGap },
    ], { size: loss.hintSize, spaceBefore: frame.beforeHint })
    const placed = pinModal(layout.width, layout.height)
    drawModalPanel(ctx, placed.x, placed.y, layout.width, layout.height)
    const cx = placed.x + layout.width / 2
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = Gold
    ctx.font = typeface(loss.titleSize)
    ctx.fillText(title, cx, placed.y + layout.titleY)
    drawModalRule(ctx, cx, placed.y + layout.ruleY)
    ctx.fillStyle = Ivory
    ctx.font = typeface(loss.bodySize)
    ctx.fillText(body, cx, placed.y + blockCenter(layout, 0))
    ctx.fillStyle = Gold
    ctx.font = typeface(loss.scoreLabelSize)
    ctx.fillText('SCORE', cx, placed.y + blockCenter(layout, 1))
    ctx.fillStyle = Ivory
    ctx.font = figures(loss.scoreSize)
    ctx.fillText(score, cx, placed.y + blockCenter(layout, 2))
    ctx.font = typeface(loss.secretSize)
    ctx.fillText(secret, cx, placed.y + blockCenter(layout, 3))
    ctx.fillStyle = Theme.chrome.hint
    ctx.font = typeface(loss.hintSize)
    ctx.fillText(hint, cx, placed.y + layout.hintY)
}

const Gifts: readonly (readonly [string, string])[] = [
    ['Karen', 'Sean'],
    ['Keith', 'Tori'],
    ['Kent', 'Karen'],
    ['Lindsay', 'Melody'],
    ['Luke', 'Ryan'],
    ['Melody', 'Zach'],
    ['Ryan', 'Lindsay'],
    ['Sean', 'Keith'],
    ['Tori', 'Wayne'],
    ['Wayne', 'Luke'],
    ['Zach', 'Kent'],
]

function drawVictory(ctx: CanvasRenderingContext2D): void {
    const victory = Theme.victory
    const frame = Theme.modal
    const title = 'Well Done!'
    const intro = "You've unlocked the gift that keeps on giving!"
    const hint = 'Click anywhere to play again.'
    const arrow = '→'
    const arrowWidth = textWidth(ctx, arrow, victory.listSize)
    let content = Math.max(
        textWidth(ctx, title, victory.titleSize),
        textWidth(ctx, intro, victory.bodySize),
        textWidth(ctx, hint, victory.hintSize),
    )
    for (const pair of Gifts) {
        const row = textWidth(ctx, pair[0], victory.listSize) + victory.nameGap + arrowWidth + victory.nameGap + textWidth(ctx, pair[1], victory.listSize)
        if (row > content) content = row
    }
    const listGap = Math.max(0, victory.leading - victory.listSize)
    const blocks: ModalBlock[] = [{ size: victory.bodySize, spaceBefore: frame.afterRule }]
    for (let i = 0; i < Gifts.length; i++) blocks.push({ size: victory.listSize, spaceBefore: listGap })
    const layout = layoutModal(content, victory.titleSize, blocks, { size: victory.hintSize, spaceBefore: frame.beforeHint })
    const placed = pinModal(layout.width, layout.height)
    drawModalPanel(ctx, placed.x, placed.y, layout.width, layout.height)
    const cx = placed.x + layout.width / 2
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = Gold
    ctx.font = typeface(victory.titleSize)
    ctx.fillText(title, cx, placed.y + layout.titleY)
    drawModalRule(ctx, cx, placed.y + layout.ruleY)
    ctx.fillStyle = Ivory
    ctx.font = typeface(victory.bodySize)
    ctx.fillText(intro, cx, placed.y + blockCenter(layout, 0))
    ctx.font = typeface(victory.listSize)
    const half = arrowWidth / 2
    const side = cx - half - victory.nameGap
    const other = cx + half + victory.nameGap
    for (let i = 0; i < Gifts.length; i++) {
        const pair = Gifts[i]
        if (!pair) continue
        const line = placed.y + blockCenter(layout, i + 1)
        ctx.fillStyle = Ivory
        ctx.textAlign = 'right'
        ctx.fillText(pair[0], side, line)
        ctx.fillStyle = Gold
        ctx.textAlign = 'center'
        ctx.fillText(arrow, cx, line)
        ctx.fillStyle = Ivory
        ctx.textAlign = 'left'
        ctx.fillText(pair[1], other, line)
    }
    ctx.fillStyle = Theme.chrome.hint
    ctx.textAlign = 'center'
    ctx.font = typeface(victory.hintSize)
    ctx.fillText(hint, cx, placed.y + layout.hintY)
}

function drawHelp(ctx: CanvasRenderingContext2D): void {
    const help = Theme.help
    const frame = Theme.modal
    const title = 'How to Play'
    const hint = 'Click anywhere to close.'
    const lines = [
        'Drag a toy with the left button. Right-click to rotate it.',
        'Drop it into a box, or onto the table to hold it.',
        'A full box becomes a present and can pass the dots.',
        'If a new toy cannot get on the line, you lose.',
        'If you score at least ' + VictoryScore + ' points, a secret will be revealed!',
    ]
    let content = Math.max(textWidth(ctx, title, help.titleSize), textWidth(ctx, hint, help.hintSize))
    for (const line of lines) {
        const width = textWidth(ctx, line, help.bodySize)
        if (width > content) content = width
    }
    const lineGap = Math.max(0, help.leading - help.bodySize)
    const blocks = lines.map((_line, i) => ({
        size: help.bodySize,
        spaceBefore: i === 0 ? frame.afterRule : lineGap,
    }))
    const layout = layoutModal(content, help.titleSize, blocks, { size: help.hintSize, spaceBefore: frame.beforeHint })
    const placed = pinModal(layout.width, layout.height)
    drawModalPanel(ctx, placed.x, placed.y, layout.width, layout.height)
    const cx = placed.x + layout.width / 2
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = Gold
    ctx.font = typeface(help.titleSize)
    ctx.fillText(title, cx, placed.y + layout.titleY)
    drawModalRule(ctx, cx, placed.y + layout.ruleY)
    ctx.fillStyle = Ivory
    ctx.font = typeface(help.bodySize)
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        if (line) ctx.fillText(line, cx, placed.y + blockCenter(layout, i))
    }
    ctx.fillStyle = Theme.chrome.hint
    ctx.font = typeface(help.hintSize)
    ctx.fillText(hint, cx, placed.y + layout.hintY)
}

interface ModalBlock {
    size: number
    spaceBefore: number
}

interface ModalLayout {
    width: number
    height: number
    titleY: number
    ruleY: number
    blockY: number[]
    hintY: number
}

function layoutModal(contentWidth: number, titleSize: number, blocks: readonly ModalBlock[], hint: ModalBlock): ModalLayout {
    const frame = Theme.modal
    const width = Math.max(contentWidth, frame.rule * 2) + frame.padX * 2
    const titleY = frame.padTop + titleSize / 2
    const ruleY = titleY + titleSize / 2 + frame.titleRule
    let bottom = ruleY + frame.diamond
    const blockY: number[] = []
    for (const block of blocks) {
        const y = bottom + block.spaceBefore + block.size / 2
        blockY.push(y)
        bottom = y + block.size / 2
    }
    const hintY = bottom + hint.spaceBefore + hint.size / 2
    const height = hintY + hint.size / 2 + frame.padBottom
    return { width, height, titleY, ruleY, blockY, hintY }
}

function blockCenter(layout: ModalLayout, index: number): number {
    return layout.blockY[index] ?? 0
}

function pinModal(width: number, height: number): { x: number; y: number } {
    return {
        x: (GridWidth - width) / 2,
        y: (GridHeight - height) / 2,
    }
}

function textWidth(ctx: CanvasRenderingContext2D, text: string, size: number, numeric = false): number {
    ctx.font = numeric ? figures(size) : typeface(size)
    return ctx.measureText(text).width
}

function drawModalPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    const modal = Theme.modal
    const radius = modal.radius
    ctx.fillStyle = modal.shadow
    traceRoundRect(ctx, x + modal.shadowX, y + modal.shadowY, w, h, radius)
    ctx.fill()
    ctx.fillStyle = modal.fill
    traceRoundRect(ctx, x, y, w, h, radius)
    ctx.fill()
    ctx.save()
    traceRoundRect(ctx, x, y, w, h, radius)
    ctx.clip()
    ctx.fillStyle = modal.wash
    ctx.fillRect(x, y, w, h * modal.washSpan)
    ctx.restore()
    ctx.strokeStyle = Gold
    ctx.lineWidth = modal.stroke
    traceRoundRect(ctx, x, y, w, h, radius)
    ctx.stroke()
    ctx.strokeStyle = modal.inner
    ctx.lineWidth = modal.innerStroke
    const inset = modal.innerInset
    traceRoundRect(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, modal.innerRadius)
    ctx.stroke()
}

function drawModalRule(ctx: CanvasRenderingContext2D, cx: number, y: number): void {
    const modal = Theme.modal
    ctx.strokeStyle = Gold
    ctx.lineWidth = modal.ruleStroke
    ctx.beginPath()
    ctx.moveTo(cx - modal.rule, y)
    ctx.lineTo(cx - modal.ruleGap, y)
    ctx.moveTo(cx + modal.ruleGap, y)
    ctx.lineTo(cx + modal.rule, y)
    ctx.stroke()
    ctx.fillStyle = Gold
    const diamond = modal.diamond
    ctx.beginPath()
    ctx.moveTo(cx, y - diamond)
    ctx.lineTo(cx + diamond, y)
    ctx.lineTo(cx, y + diamond)
    ctx.lineTo(cx - diamond, y)
    ctx.closePath()
    ctx.fill()
}

function traceRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const radius = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.arcTo(x + w, y, x + w, y + h, radius)
    ctx.arcTo(x + w, y + h, x, y + h, radius)
    ctx.arcTo(x, y + h, x, y, radius)
    ctx.arcTo(x, y, x + w, y, radius)
    ctx.closePath()
}

function drawTitle(ctx: CanvasRenderingContext2D): void {
    const chrome = Theme.chrome
    ctx.fillStyle = Ink
    ctx.fillRect(TitleX, TitleY, TitleWidth, TitleHeight)
    ctx.fillStyle = chrome.title
    ctx.font = typeface(chrome.titleSize)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Presents of Mind', TitleX + TitleWidth / 2, TitleY + TitleHeight / 2 + chrome.titleOffset)
}

function drawButtons(ctx: CanvasRenderingContext2D, game: Game): void {
    const chrome = Theme.chrome
    ctx.fillStyle = Ink
    ctx.fillRect(ButtonsX, ButtonsY, ButtonsWidth, ButtonsHeight)
    drawGridButton(ctx, SlowX, SlowY, Cell, Cell, ButtonStone, '−', typeface(chrome.symbolSize))
    drawGridButton(ctx, FastX, FastY, Cell, Cell, ButtonStone, '+', typeface(chrome.symbolSize))
    drawGridButton(ctx, RestartX, RestartY, RestartW, RestartH, ButtonStone, 'Restart', typeface(chrome.labelSize))
    drawGridButton(ctx, HelpX, HelpY, HelpW, HelpH, ButtonStone, 'Help', typeface(chrome.labelSize))
    ctx.fillStyle = Ivory
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const speed = String(game.beltRate) + 'x'
    let speedSize = chrome.speedSize
    ctx.font = figures(speedSize)
    const speedWidth = ctx.measureText(speed).width
    const speedLimit = Cell * 0.88
    if (speedWidth > speedLimit) speedSize *= speedLimit / speedWidth
    ctx.font = figures(speedSize)
    ctx.fillText(speed, SpeedX + Cell / 2, SpeedY + Cell / 2)
}

function drawGridButton(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    label: string,
    font: string,
): void {
    const cells: Point[] = []
    for (let ix = 0; ix < w; ix++) {
        for (let iy = 0; iy < h; iy++) cells.push({ x: ix, y: iy })
    }
    drawToy(ctx, cells, x, y, color)
    ctx.fillStyle = Theme.chrome.buttonInk
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = font
    ctx.fillText(label, x + w / 2, y + h / 2)
}

function drawEnergy(ctx: CanvasRenderingContext2D, game: Game): void {
    const look = Theme.energy
    for (const mote of game.energy) {
        const alpha = moteAlpha(mote)
        if (alpha <= 0) continue
        const point = energyPoint(mote)
        const twinkle = 1 + Math.sin(mote.age * look.pulse + mote.phase) * look.pulseDepth
        const size = mote.size * twinkle
        const swell = Math.sin(Math.PI * energyProgress(mote))
        ctx.save()
        ctx.globalAlpha = alpha
        const radius = size * look.halo * (look.haloFloor + (1 - look.haloFloor) * swell)
        const halo = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius)
        halo.addColorStop(0, look.glow)
        halo.addColorStop(1, look.fade)
        ctx.fillStyle = halo
        ctx.beginPath()
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.translate(point.x, point.y)
        ctx.rotate(mote.spin + mote.age * look.spin)
        ctx.fillStyle = mote.color
        drawStar(ctx, size, look.point, look.waist)
        ctx.restore()
    }
}

function moteAlpha(mote: { age: number; life: number }): number {
    const look = Theme.energy
    if (mote.age <= 0) return 0
    if (mote.age < look.fadeIn) return mote.age / look.fadeIn
    const fadeStart = Math.max(look.fadeIn, mote.life - look.fadeOut)
    if (mote.age < fadeStart) return 1
    if (mote.age < mote.life) return 1 - (mote.age - fadeStart) / (mote.life - fadeStart)
    return Math.max(0, 1 - (mote.age - mote.life) / look.linger)
}

function drawStar(ctx: CanvasRenderingContext2D, size: number, point: number, waist: number): void {
    ctx.beginPath()
    ctx.moveTo(0, -size * point)
    ctx.lineTo(size * waist, -size * waist)
    ctx.lineTo(size * point, 0)
    ctx.lineTo(size * waist, size * waist)
    ctx.lineTo(0, size * point)
    ctx.lineTo(-size * waist, size * waist)
    ctx.lineTo(-size * point, 0)
    ctx.lineTo(-size * waist, -size * waist)
    ctx.closePath()
    ctx.fill()
}

function drawScore(ctx: CanvasRenderingContext2D, game: Game): void {
    ctx.fillStyle = Ink
    ctx.fillRect(ScoreX, ScoreY, ScoreWidth, ScoreHeight)
    if (game.scoreGlow >= 1) return
    ctx.save()
    ctx.globalAlpha = 1 - game.scoreGlow
    drawScoreFigures(ctx, game, false)
    ctx.restore()
}

function drawScoreCelebrate(ctx: CanvasRenderingContext2D, game: Game): void {
    if (game.scoreGlow <= 0) return
    const glow = Theme.scoreGlow
    const shake = scoreShake(game)
    const cx = ScoreX + ScoreWidth / 2 + shake.x
    const cy = ScoreY + Theme.chrome.scoreY + shake.y
    ctx.save()
    ctx.globalAlpha = game.scoreGlow
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, glow.radius)
    halo.addColorStop(0, glow.core)
    halo.addColorStop(glow.coreAt, glow.mid)
    halo.addColorStop(1, glow.clear)
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(cx, cy, glow.radius, 0, Math.PI * 2)
    ctx.fill()
    drawScoreFigures(ctx, game, true)
    ctx.restore()
}

function drawScoreFigures(ctx: CanvasRenderingContext2D, game: Game, bright: boolean): void {
    const chrome = Theme.chrome
    const shake = scoreShake(game)
    const glow = Theme.scoreGlow
    ctx.save()
    ctx.translate(shake.x, shake.y)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = bright ? mix(Ivory, MoteWhiteColor, glow.brighten) : Ivory
    ctx.font = figures(game.score >= chrome.scoreCompactAt ? chrome.scoreCompactSize : chrome.scoreSize)
    ctx.fillText(String(game.score), ScoreX + ScoreWidth / 2, ScoreY + chrome.scoreY)
    ctx.restore()
}

function scoreShake(game: Game): { x: number; y: number } {
    const glow = Theme.scoreGlow
    const amount = glow.shake * game.scoreGlow
    return {
        x: (Math.sin(game.clock * glow.wobble) + Math.sin(game.clock * glow.wobble * glow.flutter) * glow.flutterMix) * amount,
        y: Math.cos(game.clock * glow.wobble * glow.cross) * amount * glow.vertical,
    }
}

function typeface(size: number): string {
    return 'bold ' + size + 'px ' + Face
}

function figures(size: number): string {
    return 'bold ' + size + 'px ' + Figures
}

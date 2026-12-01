const GridWidth = 16
const GridHeight = 9

const TitleX = 0
const TitleY = 0
const TitleWidth = 10
const TitleHeight = 1

const ToyConveyorX = 0
const ToyConveyorY = 1
const ToyConveyorWidth = 10
const ToyConveyorHeight = 5

const BoxConveyorX = 10
const BoxConveyorY = 0
const BoxConveyorWidth = 6
const BoxConveyorHeight = 8

const TableX = 4
const TableY = 6
const TableWidth = 6
const TableHeight = 3

const PresentConveyorX = 10
const PresentConveyorY = 8
const PresentConveyorWidth = 6
const PresentConveyorHeight = 1

const ScoreX = 0
const ScoreY = 6
const ScoreWidth = 2
const ScoreHeight = 3

const ButtonsX = 2
const ButtonsY = 6
const ButtonsWidth = 2
const ButtonsHeight = 3

const canvas = document.getElementById('canvas') as HTMLCanvasElement
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D

canvas.addEventListener('pointerdown', onPointerDown)
canvas.addEventListener('pointerup', onPointerUp)
canvas.addEventListener('pointermove', onPointerMove)
window.addEventListener('resize', onResize)

function init() {
    onResize()
}

function onResize() {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
    
    const horizontal = canvas.width / canvas.height > GridWidth / GridHeight
    const scale = horizontal ? canvas.height / GridHeight : canvas.width / GridWidth
    const w = GridWidth * scale
    const h = GridHeight * scale
    const x = (canvas.width - w) / 2
    const y = (canvas.height - h) / 2

    ctx.translate(x, y)
    ctx.scale(scale, scale)
}
function onPointerDown() {

}
function onPointerUp() {

}
function onPointerMove() {

}

function update(time: number) {

}

function render(time: number) {
    clearCanvas()
    renderToyConveyor(time)
    renderBoxConveyor(time)
    renderPresentConveyor(time)
    renderTable(time)
    renderTitle(time)
    renderButtons(time)
    renderScore(time)
    renderGrid(time)
}
function clearCanvas() {
    ctx.save()
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.restore()
}

function renderTitle(time: number) {
    ctx.fillStyle = 'cyan'
    ctx.fillRect(TitleX, TitleY, TitleWidth, TitleHeight)
    ctx.fillStyle = 'black'
    ctx.font = '0.5px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Kent Gardner Presents', TitleX + TitleWidth / 2, TitleY + TitleHeight / 2)
}
function renderToyConveyor(time: number) {
    ctx.fillStyle = 'red'
    ctx.fillRect(ToyConveyorX, ToyConveyorY, ToyConveyorWidth, ToyConveyorHeight)
}
function renderBoxConveyor(time: number) {
    ctx.fillStyle = 'orange'
    ctx.fillRect(BoxConveyorX, BoxConveyorY, BoxConveyorWidth, BoxConveyorHeight)
}
function renderPresentConveyor(time: number) {
    ctx.fillStyle = 'yellow'
    ctx.fillRect(PresentConveyorX, PresentConveyorY, PresentConveyorWidth, PresentConveyorHeight)
}
function renderTable(time: number) {
    ctx.fillStyle = 'green'
    ctx.fillRect(TableX, TableY, TableWidth, TableHeight)
}
function renderButtons(time: number) {
    ctx.fillStyle = 'blue'
    ctx.fillRect(ButtonsX, ButtonsY, ButtonsWidth, ButtonsHeight)
}
function renderScore(time: number) {
    ctx.fillStyle = 'purple'
    ctx.fillRect(ScoreX, ScoreY, ScoreWidth, ScoreHeight)
}
function renderGrid(time: number) {
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 0.0625
    ctx.beginPath()
    for (let i = 0; i <= GridWidth; i++) {
        ctx.moveTo(i, 0)
        ctx.lineTo(i, GridHeight)
    }
    for (let i = 0; i <= GridHeight; i++) {
        ctx.moveTo(0, i)
        ctx.lineTo(GridWidth, i)
    }
    ctx.stroke()
}

function loop(timestamp: number) {
    const time = timestamp / 1000
    update(time)
    render(time)
    requestAnimationFrame(loop)
}


init()
requestAnimationFrame(loop)

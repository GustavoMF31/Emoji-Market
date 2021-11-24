window.requestAnimationFrame(gameLoop);
window.addEventListener("keydown", handleKeydown)

interface LevelData {
  indicatorSpeed : number
  negotiatedObject : string

  // Between zero and one, representing a point in the bar
  goalMin : number
  goalMax : number
}

interface PlayerData {
  currency  : number
  inventory : LevelData[]
}

// Mathematically correct mod function
// (Unlike %)
function mod(n : number, m : number) {
  return ((n % m) + m) % m;
}

// Draws he indicator triangle
function drawIndicator(ctx : Ctx, pos : number) : void {
  const size = 100
  const centerX = pos * barWidth + barX
  const x = centerX - size / 2
  const y = barY - size/2

  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + size, y)
  ctx.lineTo(x + size / 2, y + size / 2)
  ctx.fillStyle = rgbStyle(200, 0, 0)
  ctx.fill()
}

// Draws the lines representing where the player should stop
function drawGoalBoundaries(ctx : Ctx, min : number, max : number){
  ctx.beginPath()
  ctx.moveTo(barX + barWidth * min, barY)
  ctx.lineTo(barX + barWidth * min, barY + barHeight)
  ctx.fillStyle = rgbStyle(100, 100, 100)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(barX + barWidth * max, barY)
  ctx.lineTo(barX + barWidth * max, barY + barHeight)
  ctx.fillStyle = rgbStyle(100, 100, 100)
  ctx.stroke()
}

function drawNegotitatedObject(ctx : Ctx, object : string): void {
  ctx.font = '100px serif' // TODO: Better font and stuff
  ctx.fillStyle = rgbStyle(0, 0, 0)

  const width : number = ctx.measureText(object).width
  ctx.fillText(object, centerX - width/2, centerY)
}

function drawLevelData(ctx : Ctx, levelData : LevelData): void {
  drawBar(ctx)
  drawGoalBoundaries(ctx, levelData.goalMin, levelData.goalMax)
  drawNegotitatedObject(ctx, levelData.negotiatedObject)
}

function drawSpeechText(ctx : Ctx, text : string) : void{
  ctx.font = '48px serif' // TODO: Better font and stuff
  ctx.fillStyle = rgbStyle(0, 0, 0)
  ctx.fillText(text, 10, 600)
}

const gameWidth = 1080
const gameHeight = 720
const centerX = gameWidth / 2
const centerY = gameHeight / 2

const barWidth = 700
const barHeight = 50
const xOffset = 0
const yOffset = 100
const barX = centerX - barWidth  / 2 + xOffset
const barY = centerY - barHeight / 2 + yOffset

function drawBar(ctx : Ctx){
  ctx.strokeRect(barX, barY, barWidth, barHeight)
}

type Ctx = CanvasRenderingContext2D

abstract class Scene {
  abstract draw(ctx : Ctx) : void
  abstract update(dt : number, spaceBarEvent : boolean) : Scene
}

class IndicatorMoving extends Scene {
  timeElapsed: number;
  levelData: LevelData;

  constructor(timeElapsed : number, levelData : LevelData){
    super()
    this.timeElapsed = timeElapsed // In milliseconds
    this.levelData = levelData
  } 

  draw(ctx : Ctx){
    drawLevelData(ctx, this.levelData)

    const indicatorPos = indicatorPosition(this.levelData.indicatorSpeed, this.timeElapsed)
    drawIndicator(ctx, indicatorPos);
  }

  update(dt : number, spaceBarEvent : boolean){
    if (spaceBarEvent){
      const indicatorPos : number = indicatorPosition(this.levelData.indicatorSpeed, this.timeElapsed)
      const missed : boolean = indicatorPos < this.levelData.goalMin || indicatorPos > this.levelData.goalMax
      return new IndicatorStopped(this.levelData, indicatorPos, !missed)
    }

    return new IndicatorMoving(this.timeElapsed + dt, this.levelData)
  }
}

/*
enum StopReason {
  TooLittle,
  Success,
  TooMuch
}

function isSuccess(x : StopReason): boolean {
  switch (x) {
    case StopReason.Success: return true
    default: return false
  } 
}
*/

class StartMenu extends Scene {
  playerData : PlayerData

  constructor(playerData : PlayerData){
    this.playerData = playerData
  }

  draw(ctx : Ctx){
    drawSpeechText(ctx, "Start Menu")
  }
  update(_ : number, spaceBarEvent : boolean): Scene{
    return spaceBarEvent ? new ChoosePurchase() : this 
  }
}

class ChoosePurchase extends Scene {
  draw(ctx : Ctx){
    drawSpeechText(ctx, "Choose purchase")
  }
  update(_ : number, spaceBarEvent : boolean){
    return spaceBarEvent ? new IndicatorMoving(0, defaultLevel) : this 
  }
}

class IndicatorStopped extends Scene {
  levelData : LevelData
  indicatorPos : number; // Between 0 and 1
  indicatorStopSuccess : boolean

  constructor(levelData : LevelData, indicatorPos : number, indicatorStopSuccess : boolean){
    super()
    this.levelData = levelData
    this.indicatorPos = indicatorPos
    this.indicatorStopSuccess = indicatorStopSuccess
  }

  draw(ctx : Ctx){
    drawLevelData(ctx, this.levelData)
    drawIndicator(ctx, this.indicatorPos)

    // "O quê?? Esse item vale muito mais do que isso!"
    drawSpeechText(ctx, this.indicatorStopSuccess ? "Acertou!" : "Errou" )
  }
  update(_ : number, spaceBarEvent : boolean){
    if (!spaceBarEvent) return this
    return this.indicatorStopSuccess ?
        new ChoosePurchase()
      : new IndicatorMoving(0, this.levelData)
  }
}

function rgbStyle(r : number, g : number, b : number){
  return 'rgb(' + r + ', ' + g + ', ' + b + ')'
}

// Returns a float between 0 and 1 specifying the position of the indicator in the bar
function indicatorPosition(indicatorSpeed : number, now : number) : number {
  // indicatorSpeed in bar percentage per millisecond
  return Math.abs((mod(indicatorSpeed * (now / 1000) - 1, 2) - 1))
}

let lastTime = Date.now(); // In milliseconds
let spaceBarEvent = false
const defaultLevel = {
  indicatorSpeed: 1,
  negotiatedObject: "💎",
  goalMin: 0.5,
  goalMax: 0.8,
}
let scene : Scene = new StartMenu()
function gameLoop(){
  const now = Date.now()
  const dt = now - lastTime
  lastTime = now

  const canvas = <HTMLCanvasElement> document.getElementById("main-canvas")

  // If getting the context fails, just crash
  const ctx : CanvasRenderingContext2D = canvas.getContext('2d')!

  // Clear the canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  // Draw the new scene
  const newScene = scene.update(dt, spaceBarEvent)
  spaceBarEvent = false

  newScene.draw(ctx)
  scene = newScene

  window.requestAnimationFrame(gameLoop)
}

function handleKeydown(event : KeyboardEvent){
  if (event.key != " ") return
  spaceBarEvent = true
}

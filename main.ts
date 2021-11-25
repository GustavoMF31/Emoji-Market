// 🧢 🐎 🤖 🏎️ 🍎 📺 🔨 🛹 🏆 🏀 🎹 🎧

window.requestAnimationFrame(gameLoop)
window.addEventListener("keydown", handleKeydown)
window.addEventListener("mousemove", handleMouseMove)
window.addEventListener("click", handleMouseClick)

interface LevelData {
  indicatorSpeed : number
  negotiatedObject : string
  fullPrice : number

  // Between zero and one, representing a point in the bar
  goalMin : number
  goalMax : number
}

interface PlayerData {
  currency  : number
  inventory : LevelData[]
}

interface Input {
  spaceBarEvent : boolean
  mouse : MousePos
  mouseClick : boolean
}

// Mathematically correct mod function
// (Unlike %)
function mod(n : number, m : number) {
  return ((n % m) + m) % m
}

// Assumes the array is not empty
function randomElement<T>(xs : T[]): T {
  return xs[Math.floor(Math.random() * xs.length)]
}

// Draws the indicator triangle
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

function drawSpeechText(ctx : Ctx, text : string) : void {
  ctx.font = '48px serif'
  ctx.fillStyle = rgbStyle(0, 0, 0)
  ctx.fillText(text, 10, 600)
}

function drawCurrency(ctx : Ctx, x : number) : void {
  ctx.font = '30px serif'
  ctx.fillStyle = rgbStyle(0, 0, 0)
  ctx.fillText(x.toString() + " 🪙", 20, 20)
}

const marketButton1Rect : Rect = {
  x: 100,
  y: 100,
  width: 300,
  height: 300,
}

const marketButton2Rect : Rect = {
  x: 520,
  y: 100,
  width: 300,
  height: 300,
}

function drawMarketButtons(ctx : Ctx, item1 : LevelData, item2 : LevelData,
                           mouse : MousePos): void {

  const button1 = {
    text: item1.negotiatedObject,
    rect: marketButton1Rect
  }

  const button2 = {
    text: item2.negotiatedObject,
    rect: marketButton2Rect
  }

  drawButton(ctx, button1, mouse)
  drawButton(ctx, button2, mouse)
}

const itemsButton : Button = {
  text: "Items",
  rect: {
    x: 960,
    y: 20,
    height: 20,
    width: 100,
  }
}

function drawRect(ctx : Ctx, r : Rect){
  ctx.strokeRect(r.x, r.y, r.width, r.height)
}

// TODO: Center text in the button
function drawButton(ctx : Ctx, b : Button, mouse : MousePos) : void {
  const hovered : boolean = isHoveringRect(b.rect, mouse)
  drawRect(ctx, b.rect)
  ctx.font = '36px serif'
  ctx.fillStyle = hovered ? rgbStyle(255, 0, 0) : rgbStyle(0, 0, 0)
  // ctx.fillStyle = rgbStyle(255, 0, 0)
  ctx.fillText(b.text, b.rect.x + b.rect.width / 5, b.rect.y + b.rect.height)
}

function isHoveringRect(r : Rect, pos : MousePos): boolean {
  if (pos == null) return false

  return pos.x >= r.x && pos.x <= r.x + r.width 
      && pos.y >= r.y && pos.y <= r.y + r.height
}

const gameWidth = 1080
const gameHeight = 600
const centerX = gameWidth / 2
const centerY = gameHeight / 2

const barWidth = 700
const barHeight = 50
const xOffset = 0
const yOffset = 100
const barX = centerX - barWidth  / 2 + xOffset
const barY = centerY - barHeight / 2 + yOffset

const winThreshold = 10_000
// const winThreshold = 1_300 // For testing

function drawBar(ctx : Ctx){
  ctx.strokeRect(barX, barY, barWidth, barHeight)
}

type Ctx = CanvasRenderingContext2D

type Rect = {
  x : number
  y : number
  width : number
  height : number
}

type Button = {
  text : string
  rect : Rect
}

abstract class Scene {
  abstract draw(ctx : Ctx, mousePos : MousePos) : void
  abstract update(dt : number, input : Input) : Scene
}

type IndicatorMoving = {
  state: "moving"
}

type IndicatorStopped = {
  state: "stopped"
  pos: number
}

type IndicatorState = IndicatorMoving | IndicatorStopped

function getIndicatorPosition(s : IndicatorState, speed : number , time : number): number {
  switch (s.state) {
    case "stopped": return s.pos
    case "moving": return indicatorPosition(speed, time)
  }
}

class GamePlayScene extends Scene {
  levelData: LevelData
  playerData: PlayerData
  indicatorState: IndicatorState
  timeElapsed: number
  buyTransaction: boolean

  constructor(levelData : LevelData, playerData : PlayerData, indicatorState : IndicatorState, buyTransaction : boolean,
              timeElapsed : number = 0){
    super()
    this.levelData = levelData
    this.playerData = playerData
    this.indicatorState = indicatorState
    this.buyTransaction = buyTransaction
    this.timeElapsed = timeElapsed // In milliseconds
  } 

  draw(ctx : Ctx, mouse : MousePos){
    drawLevelData(ctx, this.levelData)
    drawCurrency(ctx, this.playerData.currency)
    drawButton(ctx, itemsButton, mouse)

    const indicatorPos = getIndicatorPosition(this.indicatorState, this.levelData.indicatorSpeed, this.timeElapsed)
    drawIndicator(ctx, indicatorPos)
    switch (this.indicatorState.state){
      case "stopped":
          // "O quê?? Esse item vale muito mais do que isso!"
          // TODO: Slowly revealing Text
          // TODO: Character portrait
          drawSpeechText(ctx, this.indicatorOnGoal() ? "Acertou!" : "Errou!")
          break
      case "moving": break
    }
  }

  indicatorPosition(){
    return getIndicatorPosition(this.indicatorState, this.levelData.indicatorSpeed, this.timeElapsed)
  }

  indicatorOnGoal(){
    const pos = this.indicatorPosition()
    return pos >= this.levelData.goalMin && pos <= this.levelData.goalMax
  }

  negotiationGain(): number {
    if (!this.indicatorOnGoal()) return 0
    const value = Math.floor(this.levelData.fullPrice * this.indicatorPosition())
    // "Buy" transactions cost money while "Sell" transactions make money
    return this.buyTransaction ? -value : value
  }

  update(dt : number, input : Input) : Scene {
    if (input.spaceBarEvent){
      const pos = this.indicatorPosition()
      switch (this.indicatorState.state) {
        case "moving":

          const inventoryWithItem = this.buyTransaction ?
              [...this.playerData.inventory, this.levelData]
            : this.playerData.inventory.filter((x : LevelData) => x.negotiatedObject != this.levelData.negotiatedObject)

          // Only give the player the item if the negotiation worked out
          const newInventory : LevelData[] = this.indicatorOnGoal() ? inventoryWithItem : this.playerData.inventory
          return new GamePlayScene(
              this.levelData,
              { currency: this.playerData.currency + this.negotiationGain(),
                inventory: newInventory,
              },
              { state: "stopped", pos: pos },
              this.buyTransaction,
          )

        case "stopped":
          if (!this.indicatorOnGoal())
            // TODO: Lives?
            return new GamePlayScene(this.levelData, this.playerData, { state: "moving" },
                                     this.buyTransaction)

          return this.playerData.currency >= winThreshold ?
                new YouWon(this.playerData)
              : new ChoosePurchase(this.playerData, randomElement(gameItems), randomElement(gameItems))
      }
    }

    if (input.mouseClick && isHoveringRect(itemsButton.rect, input.mouse)){
      return new BoughtItems(this.playerData)
    }

    return new GamePlayScene(this.levelData, this.playerData, this.indicatorState,
                             this.buyTransaction, this.timeElapsed + dt)

  }
}

class BoughtItems extends Scene {
  playerData : PlayerData

  constructor(playerData : PlayerData){
    super()
    this.playerData = playerData
  }

  draw(ctx : Ctx){
    drawSpeechText(ctx, "Items aqui: " + "".concat(...this.playerData.inventory.map((x : LevelData) => x.negotiatedObject)))
  }
  update(_ : number, input : Input): Scene {
    const placeHolderScene = new GamePlayScene(defaultLevel, this.playerData, { state: "moving" }, false)
    return input.spaceBarEvent ? placeHolderScene : this 
  }
}

class StartMenu extends Scene {
  playerData : PlayerData

  constructor(playerData : PlayerData){
    super()
    this.playerData = playerData
  }

  draw(ctx : Ctx){
    drawSpeechText(ctx, "Menu inicial")
  }
  update(_ : number, input : Input): Scene {
    return input.spaceBarEvent ? new ChoosePurchase(this.playerData, randomElement(gameItems), randomElement(gameItems)) : this 
  }
}

class ChoosePurchase extends Scene {
  playerData : PlayerData
  marketItem1 : LevelData
  marketItem2 : LevelData

  constructor(playerData : PlayerData, marketItem1 : LevelData, marketItem2 : LevelData){
    super()
    this.playerData = playerData
    this.marketItem1 = marketItem1
    this.marketItem2 = marketItem2
  }

  draw(ctx : Ctx, mouse : MousePos){
    drawSpeechText(ctx, "Escolha um item para negociar e comprar")
    drawMarketButtons(ctx, this.marketItem1, this.marketItem2, mouse)
    drawButton(ctx, itemsButton, mouse)
  }
  update(_ : number, input : Input){
    if (!input.mouseClick) return this
    if (isHoveringRect(itemsButton.rect, mouse))
        return new BoughtItems(this.playerData)

    const nextLevel : LevelData | null =
         isHoveringRect(marketButton1Rect, mouse) ? this.marketItem1
      : (isHoveringRect(marketButton2Rect, mouse) ? this.marketItem2
      :  null 
        )

    if (nextLevel == null) return this
    return new GamePlayScene(nextLevel, this.playerData, { state: "moving" }, true)
  }
}

class YouWon extends Scene {
  playerData : PlayerData

  constructor(playerData : PlayerData){
    super()
    this.playerData = playerData
  }

  draw(ctx : Ctx){
    drawSpeechText(ctx, "Ganhou! " + this.playerData.currency + " ")
  }
  update(){ return this }
}

function rgbStyle(r : number, g : number, b : number){
  return 'rgb(' + r + ', ' + g + ', ' + b + ')'
}

// Returns a float between 0 and 1 specifying the position of the indicator in the bar
function indicatorPosition(indicatorSpeed : number, now : number) : number {
  // indicatorSpeed in bar percentage per millisecond
  return Math.abs((mod(indicatorSpeed * (now / 1000) - 1, 2) - 1))
}

let canvas : HTMLCanvasElement | null = null

let lastTime = Date.now() // In milliseconds
let spaceBarEvent = false

type MousePos = { x : number, y : number} | null

let mouse : MousePos = null
let mouseClick : boolean = false

const defaultLevel : LevelData = {
  indicatorSpeed: 1,
  negotiatedObject: "💎",
  fullPrice: 200,
  goalMin: 0.5,
  goalMax: 0.8,
}

const testLevel2 : LevelData = {
  indicatorSpeed: 1,
  negotiatedObject: "A",
  fullPrice: 200,
  goalMin: 0.5,
  goalMax: 0.8,
}

const testLevel3 : LevelData = {
  indicatorSpeed: 1,
  negotiatedObject: "B",
  fullPrice: 200,
  goalMin: 0.5,
  goalMax: 0.8,
}

// Should never be empty, otherwise things will crash
// (Everything that calls randomElement(gameItems) to be specific)
const gameItems : LevelData[] = [defaultLevel, testLevel2, testLevel3, defaultLevel]

let scene : Scene = new StartMenu({ currency: 1000, inventory: []})
function gameLoop(){
  const now = Date.now()
  const dt = now - lastTime
  lastTime = now

  canvas = canvas || <HTMLCanvasElement> document.getElementById("main-canvas")

  // If getting the context fails, just crash
  const ctx : CanvasRenderingContext2D = canvas.getContext('2d')!

  // Clear the canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  // Draw the new scene
  const newScene = scene.update(dt, {
      spaceBarEvent: spaceBarEvent,
      mouse: mouse,
      mouseClick: mouseClick,
  })
  spaceBarEvent = false
  mouseClick = false

  newScene.draw(ctx, mouse)
  scene = newScene

  window.requestAnimationFrame(gameLoop)
}

function handleKeydown(event : KeyboardEvent){
  if (event.key != " ") return
  spaceBarEvent = true
}

function handleMouseMove(event : MouseEvent){
  if (canvas == null){
    mouse = null 
    return
  }

  const rect = canvas.getBoundingClientRect()
  mouse = {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  }
}

function handleMouseClick(_ : MouseEvent){
  mouseClick = true
}

window.requestAnimationFrame(gameLoop)
window.addEventListener("keydown", handleKeydown)
window.addEventListener("mousemove", handleMouseMove)
window.addEventListener("click", handleMouseClick)

type PlayerData = {
  currency  : number
  inventory : LevelData[]
}

type Input = {
  spaceBarEvent : boolean
  mouse : MousePos
  mouseClick : boolean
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

type InventoryButton = {
  rect : Rect
  level : LevelData
}

abstract class Scene {
  abstract draw(ctx : Ctx, mousePos : MousePos) : void
  abstract update(dt : number, input : Input) : Scene
}

type IndicatorMoving = {
  state: "moving"
  timeElapsed : number
}

type IndicatorStopped = {
  state: "stopped"
  pos: number
}

type IndicatorState = IndicatorMoving | IndicatorStopped

type MousePos = { x : number, y : number} | null

// Mathematically correct mod function
// (Unlike %)
function mod(n : number, m : number) {
  return ((n % m) + m) % m
}

// Assumes the array is not empty
function randomElement<T>(xs : T[]): T {
  return xs[Math.floor(Math.random() * xs.length)]
}

// Includes a check for the case that the array is empty
function randomElementSafe<T>(xs : T[]): T | null {
  if (xs.length == 0) return null
  return randomElement(xs)
}

function fontForSize(size : number): string {
  return size + 'px Prompt, Noto Color Emoji'
}

function drawIndicatorShape(ctx : Ctx, x : number, y : number, size : number): void {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + size, y)
  ctx.lineTo(x + size / 2, y + size / 2)
  ctx.fillStyle = rgbStyle(200, 0, 0)
  ctx.fill()
}

// Draws the indicator triangle
function drawIndicator(ctx : Ctx, pos : number) : void {
  const size = 100
  const centerX = pos * bar.width + bar.x
  const x = centerX - size / 2
  const y = bar.y - size/2

  drawIndicatorShape(ctx, x, y, size)
}

// Draws the lines representing where the player should stop
function drawGoalBoundaries(ctx : Ctx, min : number, max : number){
  // Draw green rectangle
  ctx.fillStyle = rgbStyle(186, 247, 94)
  ctx.fillRect(bar.x + bar.width * min        , bar.y,
               bar.width * (max - min), bar.height)

  // Draw first mark
  ctx.beginPath()
  ctx.moveTo(bar.x + bar.width * min, bar.y)
  ctx.lineTo(bar.x + bar.width * min, bar.y + bar.height)
  ctx.fillStyle = rgbStyle(100, 100, 100)
  ctx.stroke()

  // Draw second mark
  ctx.beginPath()
  ctx.moveTo(bar.x + bar.width * max, bar.y)
  ctx.lineTo(bar.x + bar.width * max, bar.y + bar.height)
  ctx.fillStyle = rgbStyle(100, 100, 100)
  ctx.stroke()
}

const gameArea : Rect = {
  x: 0,
  y: 0,
  width: 1080,
  height: 600,
}

function drawNegotiatedObject(ctx : Ctx, object : string): void {
  drawCenteredText(ctx, gameArea, object, 120, [0, -1/7])
}

function drawBuyOrSellText(ctx : Ctx, buyTransaction : boolean): void {
  drawCenteredText(ctx, gameArea, buyTransaction ? "Comprando" : "Vendendo", 40, [0, -0.4375])
}

function drawLevelData(ctx : Ctx, levelData : LevelData, buyTransaction : boolean): void {
  drawGoalBoundaries(ctx, levelData.goalMin, levelData.goalMax)
  // Drawing the bar after the goal boundaries ensures the green rectangle stays behind it
  drawBar(ctx)
  drawNegotiatedObject(ctx, levelData.negotiatedObject)
  drawPriceMarks(ctx, levelData.fullPrice)
  drawBuyOrSellText(ctx, buyTransaction)
}

function rangeUpTo(x : number): number[] {
  const acc = []
  for (let i = 0; i <= x; i ++){
    acc.push(i)
  }
  return acc
}

function drawPriceMarks(ctx : Ctx, price : number){
  const markCount = 5
  const distanceBetweenMarks = bar.width / markCount

  const height = 18
  ctx.font = fontForSize(height)
  ctx.fillStyle = rgbStyle(0, 0, 0)
  rangeUpTo(markCount).map((i) => {
    const text = Math.round(price / markCount * i) + coin
    const width = ctx.measureText(text).width
    ctx.fillText(text, bar.x + i * distanceBetweenMarks - width / 2, bar.y + bar.height + height)
  })

}

function drawSpeechText(ctx : Ctx, text : string) : void {
  drawCenteredText(ctx, gameArea, text, 48, [0, 0.4])
  /*
  ctx.font = fontForSize(48)
  ctx.fillStyle = rgbStyle(0, 0, 0)
  ctx.fillText(text, 20, 600 - 20)
  */
}

function drawCurrency(ctx : Ctx, x : number) : void {
  ctx.font = fontForSize(30)
  ctx.fillStyle = rgbStyle(0, 0, 0)
  ctx.fillText(x + " " + coin, 20, 50)
}

const marketButton1Rect : Rect = {
  x: 160,
  y: gameArea.height / 2 - 150 - 30,
  width: 300,
  height: 300,
}

const marketButton2Rect : Rect = {
  x: 2 * 160 + 300,
  y: gameArea.height / 2 - 150 - 30,
  width: 300,
  height: 300,
}

/*
function drawMarketButtons(ctx : Ctx, item1 : LevelData, item2 : LevelData,
                           mouse : MousePos): void {

  const button2 = {
    level: item2,
    rect: marketButton2Rect,
  }

  drawLevelButton(ctx, button1, mouse)
  drawLevelButton(ctx, button2, mouse)
} */

function drawRect(ctx : Ctx, r : Rect){
  ctx.strokeRect(r.x, r.y, r.width, r.height)
}

function isHoveringRect(r : Rect, pos : MousePos): boolean {
  if (pos == null) return false

  return pos.x >= r.x && pos.x <= r.x + r.width 
      && pos.y >= r.y && pos.y <= r.y + r.height
}

const bar : Rect = {
  x: center(gameArea)[0] - 700/2,
  y: center(gameArea)[1] - 50/2 + 100,
  width: 700,
  height: 50,
}

const winThreshold = 10_000
// const winThreshold = 1_300 // For testing

function drawBar(ctx : Ctx){
  ctx.strokeStyle = rgbStyle(0, 0, 0)
  drawRect(ctx, bar)
}

function getIndicatorPosition(s : IndicatorState, speed : number): number {
  switch (s.state) {
    case "stopped": return s.pos
    case "moving": return indicatorPosition(speed, s.timeElapsed)
  }
}

function gamePlaySceneFor(level : LevelData, player : PlayerData, buyTransaction : boolean): GamePlayScene {
  return new GamePlayScene(level, player, { state: "moving", timeElapsed: 0}, buyTransaction, 3)
}

function drawLives(ctx : Ctx, lives : number): void {
  const size = 50
  rangeUpTo(lives-1).map((i) =>
    drawIndicatorShape(ctx, bar.x + i * (size + 10), bar.y + bar.height + 40, size)
  )
}

function removeFromInventory(level : LevelData, inventory : LevelData[]): LevelData[] {
  return inventory.filter((x : LevelData) => x.negotiatedObject != level.negotiatedObject)
}

class GamePlayScene extends Scene {
  levelData: LevelData
  playerData: PlayerData
  livesLeft: number
  indicatorState: IndicatorState
  buyTransaction: boolean

  constructor(levelData : LevelData, playerData : PlayerData, indicatorState : IndicatorState,
              buyTransaction : boolean, livesLeft : number) {
    super()
    this.levelData = levelData
    this.playerData = playerData
    this.indicatorState = indicatorState
    this.buyTransaction = buyTransaction
    this.livesLeft = livesLeft
  } 

  draw(ctx : Ctx, mouse : MousePos){
    drawLevelData(ctx, this.levelData, this.buyTransaction)
    drawCurrency(ctx, this.playerData.currency)
    drawButton(ctx, itemsButton, mouse)
    drawLives(ctx, this.livesLeft)

    const indicatorPos = getIndicatorPosition(this.indicatorState, this.levelData.indicatorSpeed)
    drawIndicator(ctx, indicatorPos)
    switch (this.indicatorState.state){
      case "stopped":
          // "O quê?? Esse item vale muito mais do que isso!"
          // TODO: Slowly revealing Text
          // TODO: Character portrait
          drawSpeechText(ctx, this.indicatorOnGoal() ? "Acertou!" : "Errou!")
      case "moving": break
    }
  }

  indicatorPosition(){
    return getIndicatorPosition(this.indicatorState, this.levelData.indicatorSpeed)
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
            : removeFromInventory(this.levelData, this.playerData.inventory)

          // Only give the player the item if the negotiation worked out
          const newInventory : LevelData[] = this.indicatorOnGoal() ? inventoryWithItem : this.playerData.inventory
          return new GamePlayScene(
              this.levelData,
              { currency: this.playerData.currency + this.negotiationGain(),
                inventory: newInventory,
              },
              { state: "stopped", pos: pos },
              this.buyTransaction,
              this.livesLeft,
          )

        case "stopped":
          if (!this.indicatorOnGoal()){
            const newLives = this.livesLeft-1

            if (newLives <= 0) return this.buyTransaction ?
                randomChoosePurchaseScene(this.playerData)
              : randomChoosePurchaseScene({
                currency: this.playerData.currency,
                inventory: removeFromInventory(this.levelData, this.playerData.inventory)
              })

            return new GamePlayScene(this.levelData, this.playerData, { state: "moving", timeElapsed: 0},
                                     this.buyTransaction, newLives)
          }

          if (this.playerData.currency >= winThreshold) return new YouWon()

          gameItems.sort((x, y) => x.fullPrice - y.fullPrice)
          // Assumes gameItems is not empty
          const cheapestItemInTheMarket = gameItems[0]

          // A bit hacky. Better logic would require checking exactly how much the item can be bought for in the negotiation,
          // and also checking the player's balance whenever a purchase is made
          if (this.playerData.currency <= cheapestItemInTheMarket.fullPrice
           && this.playerData.inventory.length === 0)
            return new YouLost(this.playerData)

          return randomChoosePurchaseScene(this.playerData)
      }
    }

    if (input.mouseClick && isHoveringRect(itemsButton.rect, input.mouse)){
      return new BoughtItems(this.playerData, this)
    }

    return new GamePlayScene(this.levelData, this.playerData, incrementTime(dt, this.indicatorState),
                             this.buyTransaction, this.livesLeft)

  }
}

function incrementTime(dt : number, s : IndicatorState): IndicatorState {
  switch (s.state){
    case "stopped": return s
    case "moving": return { state : "moving", timeElapsed: s.timeElapsed + dt }
  }
}

function divideInGroupsOf<T>(n : number, xs : T[]): T[][]{
  const acc = []
  const groupCount = Math.ceil(xs.length / n)
  for (let i = 0; i < groupCount; i++){
    acc.push(xs.slice(i * n, (i + 1) * n))
  }
  return acc
}

function flatten<T>(xs : T[][]): T[] {
  return xs.reduce((x, y) => x.concat(y), [])
}

function center(r : Rect): [number, number] {
  return [r.x + r.width / 2, r.y + r.height / 2]
}

function drawCenteredText(ctx : Ctx, r : Rect, text : string, height : number, offsetPercent : [number, number] = [0, 0]): void {
  const [x, y] = center(r)
  ctx.font = fontForSize(height)
  const width = ctx.measureText(text).width
  ctx.fillStyle = rgbStyle(0, 0, 0)
  ctx.fillText(text, x - width / 2 + offsetPercent[0] * r.width, y + height / 2 + offsetPercent[1] * r.height)
}

function drawLevelButton(ctx : Ctx, b : InventoryButton, mouse : MousePos): void {
  drawHoverableRect(ctx, b.rect, mouse)
  const buttonSize = (b.rect.width + b.rect.height) / 2
  const iconFontProportion = 0.4
  const priceFontProportion = 0.15

  drawCenteredText(ctx, b.rect, b.level.negotiatedObject, Math.floor(iconFontProportion * buttonSize), [0, -0.2])
  drawCenteredText(ctx, b.rect, b.level.fullPrice + coin, Math.floor(priceFontProportion * buttonSize), [0, 0.2])
}

function drawButton(ctx : Ctx, b : Button, mouse : MousePos) : void {
  drawHoverableRect(ctx, b.rect, mouse)
  drawCenteredText(ctx, b.rect, b.text, 36, [0, -0.15])
}

function drawHoverableRect(ctx : Ctx, r : Rect, mouse : MousePos): void {
  const hovered : boolean = isHoveringRect(r, mouse)
  ctx.strokeStyle = hovered ? rgbStyle(255, 0, 0) : rgbStyle(0, 0, 0)
  drawRect(ctx, r)
}

function withSellingBonus(item : LevelData): LevelData {
  return {
    indicatorSpeed: item.indicatorSpeed,
    negotiatedObject: item.negotiatedObject,
    // 20% bonus when selling.
    // Should help players get money faster
    fullPrice : Math.ceil(item.fullPrice * 1.2),
    goalMin : item.goalMin,
    goalMax : item.goalMax,
  }
}

function inventoryButtons(levels : LevelData[]): InventoryButton[] {
  const buttonSize : number = 150
  const buttonFor : (_ : LevelData, x : number, y : number) => InventoryButton = (item, x, y) => {
    return {
      level: withSellingBonus(item),
      rect: {
        x: x,
        y: y + 60,
        width: buttonSize,
        height: buttonSize,
      }
    }
  }

  const margin = 20
  const objectsPerRow = Math.floor((gameArea.width - margin) / (buttonSize + margin))
  const groups = divideInGroupsOf(objectsPerRow, levels)
  return flatten(groups.map((group, y) => group.map((level, x) =>
        buttonFor(level, margin + x * (buttonSize + margin), margin + y * (buttonSize + margin))  
     )))
}

function head<T>(xs : T[]): T | null {
  if (xs.length == 0) return null
  return xs[0]
}

const topRightRect : Rect = {
  x: 940,
  y: 20,
  height: 40,
  width: 120,
}

const goBackButton : Button = {
  text: "Voltar",
  rect: topRightRect,
}

const itemsButton : Button = {
  text: "Itens",
  rect: topRightRect,
}

const inventoryCapacity = 30

class BoughtItems extends Scene {
  playerData : PlayerData
  previous : Scene

  constructor(playerData : PlayerData, previous : Scene){
    super()
    this.playerData = playerData
    this.previous = previous
  }

  draw(ctx : Ctx, mouse : MousePos){
    const buttons = inventoryButtons(this.playerData.inventory)
    // Draw the inventory items
    buttons.map(button => drawLevelButton(ctx, button, mouse))
    if (this.playerData.inventory.length == 0)
        drawCenteredText(ctx, gameArea, "Você não tem itens no momento", 20)

    // Draw the "go back" button
    drawButton(ctx, goBackButton, mouse)

    ctx.font = fontForSize(36)
    ctx.fillText("Selecione um item para vendê-lo", 20, 50)
  }

  update(_ : number, input : Input): Scene {
    const buttons : InventoryButton[] = inventoryButtons(this.playerData.inventory)
    if (!input.mouseClick) return this
    if (isHoveringRect(goBackButton.rect, mouse)) return this.previous
    const clicked = head(buttons.filter(x => isHoveringRect(x.rect, mouse)))
    if (clicked == null) return this
    return gamePlaySceneFor(clicked.level, this.playerData, false)
  }
}

// Assumes that two levels are the same if they have the same negotiatedObject
function findLevelIndex(level : LevelData, xs : LevelData[]): number | null {
  for (let i = 0; i < xs.length; i ++){
    if (xs[i].negotiatedObject == level.negotiatedObject) return i
  }
  return null
}

function randomChoosePurchaseScene(data : PlayerData): ChoosePurchase {
  // Prevent the player from grabbing more items than their inventory can hold
  if (data.inventory.length >= inventoryCapacity) return new ChoosePurchase(data, null, null)

  // Only choose between items the player can pay for (and doesn't already have)
  // (Approximate logic, since it assumes the player always buys at full price, which is not the case)
  const purchasableItems = gameItems.filter(x => x.fullPrice <= data.currency
                                            && findLevelIndex(x, data.inventory) == null)
  const item1 = randomElementSafe(purchasableItems)
  if (item1 == null) return new ChoosePurchase(data, null, null)
  // The filtering should ensure that the two items are different
  const item2 = randomElementSafe(purchasableItems.filter((item) => item.negotiatedObject != item1.negotiatedObject))
  return new ChoosePurchase(data, item1, item2)
}

const initialPlayerData = { currency: 30, inventory: []}
const play : Button = {
  text: "Jogar",
  rect: {
    x: gameArea.width / 2 - 60,
    y: gameArea.height / 2 + 60,
    width: 120,
    height: 70,
  }
}

function replicate<T>(n : number, xs : T[]): T[] {
  return flatten(rangeUpTo(n-1).map((_) => xs))
}

function drawEmojiBackground(ctx : Ctx, objs : string[]): void {
  const size = 30
  /*
  const objs : string[] = special ?
      [coin] //, '💵', '💎', '💰', '🤑', '✨', '💲']
    : gameItems.map((item) => item.negotiatedObject)
   */

  const objsPerRow = Math.ceil(gameArea.width / size)
  const objsPerCol = Math.ceil(gameArea.height / size)
  const repeatedObjs = replicate(Math.ceil(objsPerRow * objsPerCol / objs.length), objs)
  const groups = divideInGroupsOf(objsPerRow, repeatedObjs)
  groups.map((group, y) => group.map((obj, x) => {
    ctx.font = fontForSize(22)
    ctx.fillText(obj, x * size, y * size + size - 6)
  }))
  ctx.fillStyle = rgbaStyle(255, 255, 255, 0.5)
  ctx.fillRect(0, 0, gameArea.width, gameArea.height)
}

const gameObjectEmojis : string[] = gameItems.map((item) => item.negotiatedObject)

class StartMenu extends Scene {
  draw(ctx : Ctx, mouse : MousePos){
    drawEmojiBackground(ctx, gameObjectEmojis)
    drawCenteredText(ctx, gameArea, "Emoji Market", 80, [0, -0.4])
    drawCenteredText(ctx, gameArea, "📈", 160, [0, -0.16])
    // TODO: Unhardcode the win threshold
    drawCenteredText(ctx, gameArea, "Objetivo: chegar a 10.000 " + coin, 30, [0, 0.25])
    drawSpeechText(ctx, "Por Gustavo Freire")
    drawButton(ctx, play, mouse)
  }

  update(_ : number, input : Input): Scene {
    if (!input.mouseClick) return this
    if (!isHoveringRect(play.rect, input.mouse)) return this
    return randomChoosePurchaseScene(initialPlayerData)
  }
}

class ChoosePurchase extends Scene {
  playerData : PlayerData
  marketItem1 : LevelData | null
  marketItem2 : LevelData | null

  constructor(playerData : PlayerData, marketItem1 : LevelData | null, marketItem2 : LevelData | null){
    super()
    this.playerData = playerData
    this.marketItem1 = marketItem1
    this.marketItem2 = marketItem2
  }

  draw(ctx : Ctx, mouse : MousePos){
    if (this.marketItem1 != null){
      const button1 = {
        level: this.marketItem1,
        rect: marketButton1Rect,
      }
      drawLevelButton(ctx, button1, mouse)
    }
    if (this.marketItem2 != null){
      const button2 = {
        level: this.marketItem2,
        rect: marketButton2Rect,
      }
      drawLevelButton(ctx, button2, mouse)
    }

    // TODO: Custom message for when the player's inventory is full
    if (this.marketItem1 == null && this.marketItem2 == null){
      drawCenteredText(ctx, gameArea, "Sem items disponíveis para compra.", 30, [0, -0.1])
      drawCenteredText(ctx, gameArea, "Venda um dos que você adquiriu"   , 30, [0, -0.05])
    } else {
      drawSpeechText(ctx, "Escolha um item para negociar e comprar")
    }

    drawButton(ctx, itemsButton, mouse)
    drawCurrency(ctx, this.playerData.currency)
  }

  update(_ : number, input : Input){
    if (!input.mouseClick) return this
    if (isHoveringRect(itemsButton.rect, mouse))
        return new BoughtItems(this.playerData, this)

    const nextLevel : LevelData | null =
         isHoveringRect(marketButton1Rect, mouse) ? this.marketItem1
      : (isHoveringRect(marketButton2Rect, mouse) ? this.marketItem2
      :  null 
        )

    if (nextLevel == null) return this
    return gamePlaySceneFor(nextLevel, this.playerData, true)
  }
}

const backToTitleScren : Button = {
  text: "Voltar à tela inicial",
  rect: {
    x: gameArea.width / 2 - 175,
    y: gameArea.height / 2 + 30,
    width: 350,
    height: 60,
  }
}

class YouWon extends Scene {

  draw(ctx : Ctx){
    drawEmojiBackground(ctx, [coin])
    drawCenteredText(ctx, gameArea, "Você ganhou!", 80, [0, -0.3])
    drawCenteredText(ctx, gameArea, "Obrigado por jogar", 40, [0, -0.15])
    drawButton(ctx, backToTitleScren, mouse)
    // drawSpeechText(ctx, "Ganhou! " + this.playerData.currency + " " + coin)
  }

  update(_ : number, input : Input) : Scene {
    if (!input.mouseClick) return this
    if (!isHoveringRect(backToTitleScren.rect, mouse)) return this
    return new StartMenu()
  }
}

class YouLost extends Scene {
  playerData : PlayerData

  constructor(playerData : PlayerData){
    super()
    this.playerData = playerData
  }

  draw(ctx : Ctx, mouse : MousePos): void {
    drawEmojiBackground(ctx, ['📉'])
    drawCenteredText(ctx, gameArea, "Você foi à falência", 80, [0, -0.3])
    drawCenteredText(ctx, gameArea, "Sobraram apenas " + this.playerData.currency + coin + "...", 40, [0, -0.15])
    drawButton(ctx, backToTitleScren, mouse)
  }

  update(_ : number, input : Input): Scene {
    if (!input.mouseClick) return this
    if (!isHoveringRect(backToTitleScren.rect, mouse)) return this
    return new StartMenu()
  }
}

function rgbStyle(r : number, g : number, b : number): string {
  return 'rgb(' + r + ', ' + g + ', ' + b + ')'
}

function rgbaStyle(r : number, g : number, b : number, a : number): string {
  return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + a + ')'
}

// Returns a float between 0 and 1 specifying the position of the indicator in the bar
function indicatorPosition(indicatorSpeed : number, now : number) : number {
  // indicatorSpeed in bar percentage per millisecond
  return Math.abs((mod(indicatorSpeed * (now / 1000) - 1, 2) - 1))
}

const coin = "🪙"

let canvas : HTMLCanvasElement | null = null

let lastTime = Date.now() // In milliseconds
let spaceBarEvent = false

let mouse : MousePos = null
let mouseClick : boolean = false

let scene : Scene = new StartMenu()
// let scene : Scene = new YouWon() // For testing
// let scene : Scene = new YouLost({ currency : 10_100, inventory: []}) // For testing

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

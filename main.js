var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
window.requestAnimationFrame(gameLoop);
window.addEventListener("keydown", handleKeydown);
window.addEventListener("mousemove", handleMouseMove);
window.addEventListener("click", handleMouseClick);
// Mathematically correct mod function
// (Unlike %)
function mod(n, m) {
    return ((n % m) + m) % m;
}
// Draws the indicator triangle
function drawIndicator(ctx, pos) {
    var size = 100;
    var centerX = pos * barWidth + barX;
    var x = centerX - size / 2;
    var y = barY - size / 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size / 2, y + size / 2);
    ctx.fillStyle = rgbStyle(200, 0, 0);
    ctx.fill();
}
// Draws the lines representing where the player should stop
function drawGoalBoundaries(ctx, min, max) {
    ctx.beginPath();
    ctx.moveTo(barX + barWidth * min, barY);
    ctx.lineTo(barX + barWidth * min, barY + barHeight);
    ctx.fillStyle = rgbStyle(100, 100, 100);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(barX + barWidth * max, barY);
    ctx.lineTo(barX + barWidth * max, barY + barHeight);
    ctx.fillStyle = rgbStyle(100, 100, 100);
    ctx.stroke();
}
function drawNegotitatedObject(ctx, object) {
    ctx.font = '100px serif'; // TODO: Better font and stuff
    ctx.fillStyle = rgbStyle(0, 0, 0);
    var width = ctx.measureText(object).width;
    ctx.fillText(object, centerX - width / 2, centerY);
}
function drawLevelData(ctx, levelData) {
    drawBar(ctx);
    drawGoalBoundaries(ctx, levelData.goalMin, levelData.goalMax);
    drawNegotitatedObject(ctx, levelData.negotiatedObject);
}
function drawSpeechText(ctx, text) {
    ctx.font = '48px serif';
    ctx.fillStyle = rgbStyle(0, 0, 0);
    ctx.fillText(text, 10, 600);
}
function drawCurrency(ctx, x) {
    ctx.font = '30px serif';
    ctx.fillStyle = rgbStyle(0, 0, 0);
    ctx.fillText(x.toString() + " 🪙", 20, 20);
}
var itemsButtonX = 960;
var itemsButtonY = 20;
var itemsButtonHeight = 20;
var itemsButtonWidth = 100;
function drawItemsButton(ctx, hovered) {
    ctx.strokeRect(itemsButtonX, itemsButtonY, itemsButtonWidth, itemsButtonHeight);
    ctx.font = '36px serif';
    ctx.fillStyle = hovered ? rgbStyle(255, 0, 0) : rgbStyle(0, 0, 0);
    // ctx.fillStyle = rgbStyle(255, 0, 0)
    ctx.fillText("Items", itemsButtonX + itemsButtonWidth / 5, itemsButtonY + itemsButtonHeight);
}
function isHoveringItemsButton(pos) {
    if (pos == null)
        return false;
    return pos.x >= itemsButtonX && pos.x <= itemsButtonX + itemsButtonWidth
        && pos.y >= itemsButtonY && pos.y <= itemsButtonY + itemsButtonHeight;
}
var gameWidth = 1080;
var gameHeight = 600;
var centerX = gameWidth / 2;
var centerY = gameHeight / 2;
var barWidth = 700;
var barHeight = 50;
var xOffset = 0;
var yOffset = 100;
var barX = centerX - barWidth / 2 + xOffset;
var barY = centerY - barHeight / 2 + yOffset;
var winThreshold = 10000;
function drawBar(ctx) {
    ctx.strokeRect(barX, barY, barWidth, barHeight);
}
var Scene = /** @class */ (function () {
    function Scene() {
    }
    return Scene;
}());
function getIndicatorPosition(s, speed, time) {
    switch (s.state) {
        case "stopped": return s.pos;
        case "moving": return indicatorPosition(speed, time);
    }
}
var GamePlayScene = /** @class */ (function (_super) {
    __extends(GamePlayScene, _super);
    function GamePlayScene(levelData, playerData, indicatorState, buyTransaction, timeElapsed, itemsButtonHovered) {
        var _this = _super.call(this) || this;
        _this.levelData = levelData;
        _this.playerData = playerData;
        _this.indicatorState = indicatorState;
        _this.buyTransaction = buyTransaction;
        _this.timeElapsed = timeElapsed; // In milliseconds
        _this.itemsButtonHovered = itemsButtonHovered; // In milliseconds
        return _this;
    }
    GamePlayScene.prototype.draw = function (ctx) {
        drawLevelData(ctx, this.levelData);
        drawCurrency(ctx, this.playerData.currency);
        drawItemsButton(ctx, this.itemsButtonHovered);
        var indicatorPos = getIndicatorPosition(this.indicatorState, this.levelData.indicatorSpeed, this.timeElapsed);
        drawIndicator(ctx, indicatorPos);
        switch (this.indicatorState.state) {
            case "stopped":
                // "O quê?? Esse item vale muito mais do que isso!"
                // TODO: Slowly revealing Text
                // TODO: Character portrait
                drawSpeechText(ctx, this.indicatorOnGoal() ? "Errou!" : "Acertou");
                break;
            case "moving": break;
        }
    };
    GamePlayScene.prototype.indicatorPosition = function () {
        return getIndicatorPosition(this.indicatorState, this.levelData.indicatorSpeed, this.timeElapsed);
    };
    GamePlayScene.prototype.indicatorOnGoal = function () {
        var pos = this.indicatorPosition();
        return pos < this.levelData.goalMin || pos > this.levelData.goalMax;
    };
    GamePlayScene.prototype.update = function (dt, input) {
        if (input.spaceBarEvent) {
            var pos = this.indicatorPosition();
            switch (this.indicatorState.state) {
                case "moving":
                    return new GamePlayScene(this.levelData, this.playerData, { state: "stopped", pos: pos }, this.buyTransaction, 0, isHoveringItemsButton(input.mouse));
                case "stopped":
                    if (this.indicatorOnGoal()) {
                        return new GamePlayScene(this.levelData, this.playerData, { state: "moving" }, this.buyTransaction, 0, isHoveringItemsButton(input.mouse));
                    }
                    return new ChoosePurchase(this.playerData);
            }
        }
        if (input.mouseClick && isHoveringItemsButton(input.mouse)) {
            new BoughtItems(this.playerData);
        }
        return new GamePlayScene(this.levelData, this.playerData, this.indicatorState, this.buyTransaction, this.timeElapsed + dt, isHoveringItemsButton(input.mouse));
    };
    return GamePlayScene;
}(Scene));
var BoughtItems = /** @class */ (function (_super) {
    __extends(BoughtItems, _super);
    function BoughtItems(playerData) {
        var _this = _super.call(this) || this;
        _this.playerData = playerData;
        return _this;
    }
    BoughtItems.prototype.draw = function (ctx) {
        drawSpeechText(ctx, "Items aqui: " + "".concat.apply("", this.playerData.inventory.map(function (x) { return x.negotiatedObject; })));
    };
    BoughtItems.prototype.update = function (_, input) {
        var placeHolderScene = new GamePlayScene(defaultLevel, this.playerData, { state: "moving" }, true, 0, isHoveringItemsButton(input.mouse));
        return input.spaceBarEvent ? placeHolderScene : this;
    };
    return BoughtItems;
}(Scene));
var StartMenu = /** @class */ (function (_super) {
    __extends(StartMenu, _super);
    function StartMenu(playerData) {
        var _this = _super.call(this) || this;
        _this.playerData = playerData;
        return _this;
    }
    StartMenu.prototype.draw = function (ctx) {
        drawSpeechText(ctx, "Start Menu");
    };
    StartMenu.prototype.update = function (_, input) {
        return input.spaceBarEvent ? new ChoosePurchase(this.playerData) : this;
    };
    return StartMenu;
}(Scene));
var ChoosePurchase = /** @class */ (function (_super) {
    __extends(ChoosePurchase, _super);
    function ChoosePurchase(playerData) {
        var _this = _super.call(this) || this;
        _this.playerData = playerData;
        return _this;
    }
    ChoosePurchase.prototype.draw = function (ctx) {
        drawSpeechText(ctx, "Choose purchase");
    };
    ChoosePurchase.prototype.update = function (_, input) {
        return input.spaceBarEvent ?
            new GamePlayScene(defaultLevel, this.playerData, { state: "moving" }, true, 0, isHoveringItemsButton(input.mouse))
            : this;
    };
    return ChoosePurchase;
}(Scene));
/*
class IndicatorStopped extends Scene {
  levelData : LevelData
  playerData : PlayerData
  buyTransaction : boolean // If false then it's a sale

  indicatorPos : number // Between 0 and 1
  indicatorStopSuccess : boolean
  itemsButtonHovered : boolean

  constructor(levelData : LevelData, playerData : PlayerData, buyTransaction : boolean,
              indicatorPos : number, indicatorStopSuccess : boolean, itemsButtonHovered : boolean){
    super()
    this.levelData = levelData
    this.playerData = playerData
    this.buyTransaction = buyTransaction
    this.indicatorPos = indicatorPos
    this.indicatorStopSuccess = indicatorStopSuccess
    this.itemsButtonHovered = itemsButtonHovered
  }

  negotiationGain(): number {
    if (!this.indicatorStopSuccess) return 0
    const value = Math.floor(this.levelData.fullPrice * this.indicatorPos)
    // "Buy" transactions cost money while "Sell" transactions make money
    return this.buyTransaction ? -value : value
  }

  draw(ctx : Ctx){
    drawLevelData(ctx, this.levelData)
    drawCurrency(ctx, this.playerData.currency + this.negotiationGain())
    drawIndicator(ctx, this.indicatorPos)
    drawItemsButton(ctx, this.itemsButtonHovered)
    drawSpeechText(ctx, this.indicatorStopSuccess ? "Acertou!" : "Errou" )
  }

  update(_ : number, input : Input) : Scene {
    if (!input.spaceBarEvent) return this
    if (!this.indicatorStopSuccess)
        return new IndicatorMoving(this.levelData, this.playerData, this.buyTransaction, 0, false)

    const newBalance = this.playerData.currency + this.negotiationGain()

    return newBalance < winThreshold ?
        new ChoosePurchase({
          currency : newBalance,
          inventory : [...this.playerData.inventory, this.levelData],
        })
      : new YouWon(this.playerData)
  }
}
*/
var YouWon = /** @class */ (function (_super) {
    __extends(YouWon, _super);
    function YouWon(playerData) {
        var _this = _super.call(this) || this;
        _this.playerData = playerData;
        return _this;
    }
    YouWon.prototype.draw = function (ctx) {
        drawSpeechText(ctx, "Ganhou! " + this.playerData.currency + " ");
    };
    YouWon.prototype.update = function () { return this; };
    return YouWon;
}(Scene));
function rgbStyle(r, g, b) {
    return 'rgb(' + r + ', ' + g + ', ' + b + ')';
}
// Returns a float between 0 and 1 specifying the position of the indicator in the bar
function indicatorPosition(indicatorSpeed, now) {
    // indicatorSpeed in bar percentage per millisecond
    return Math.abs((mod(indicatorSpeed * (now / 1000) - 1, 2) - 1));
}
var canvas = null;
var lastTime = Date.now(); // In milliseconds
var spaceBarEvent = false;
var mouse = null;
var mouseClick = false;
var defaultLevel = {
    indicatorSpeed: 1,
    negotiatedObject: "💎",
    fullPrice: 200,
    goalMin: 0.5,
    goalMax: 0.8
};
var scene = new StartMenu({ currency: 1000, inventory: [] });
function gameLoop() {
    var now = Date.now();
    var dt = now - lastTime;
    lastTime = now;
    canvas = canvas || document.getElementById("main-canvas");
    // If getting the context fails, just crash
    var ctx = canvas.getContext('2d');
    // Clear the canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Draw the new scene
    var newScene = scene.update(dt, {
        spaceBarEvent: spaceBarEvent,
        mouse: mouse,
        mouseClick: mouseClick
    });
    spaceBarEvent = false;
    mouseClick = false;
    newScene.draw(ctx);
    scene = newScene;
    window.requestAnimationFrame(gameLoop);
}
function handleKeydown(event) {
    if (event.key != " ")
        return;
    spaceBarEvent = true;
}
function handleMouseMove(event) {
    if (canvas == null) {
        mouse = null;
        return;
    }
    var rect = canvas.getBoundingClientRect();
    mouse = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
    };
}
function handleMouseClick(_) {
    mouseClick = true;
}

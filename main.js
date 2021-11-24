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
// Mathematically correct mod function
// (Unlike %)
function mod(n, m) {
    return ((n % m) + m) % m;
}
// Draws he indicator triangle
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
    ctx.font = '48px serif'; // TODO: Better font and stuff
    ctx.fillStyle = rgbStyle(0, 0, 0);
    ctx.fillText(text, 10, 600);
}
var gameWidth = 1080;
var gameHeight = 720;
var centerX = gameWidth / 2;
var centerY = gameHeight / 2;
var barWidth = 700;
var barHeight = 50;
var xOffset = 0;
var yOffset = 100;
var barX = centerX - barWidth / 2 + xOffset;
var barY = centerY - barHeight / 2 + yOffset;
function drawBar(ctx) {
    ctx.strokeRect(barX, barY, barWidth, barHeight);
}
var Scene = /** @class */ (function () {
    function Scene() {
    }
    return Scene;
}());
var IndicatorMoving = /** @class */ (function (_super) {
    __extends(IndicatorMoving, _super);
    function IndicatorMoving(timeElapsed, levelData) {
        var _this = _super.call(this) || this;
        _this.timeElapsed = timeElapsed; // In milliseconds
        _this.levelData = levelData;
        return _this;
    }
    IndicatorMoving.prototype.draw = function (ctx) {
        drawLevelData(ctx, this.levelData);
        var indicatorPos = indicatorPosition(this.levelData.indicatorSpeed, this.timeElapsed);
        drawIndicator(ctx, indicatorPos);
    };
    IndicatorMoving.prototype.update = function (dt, spaceBarEvent) {
        if (spaceBarEvent) {
            var indicatorPos = indicatorPosition(this.levelData.indicatorSpeed, this.timeElapsed);
            var missed = indicatorPos < this.levelData.goalMin || indicatorPos > this.levelData.goalMax;
            return new IndicatorStopped(this.levelData, indicatorPos, !missed);
        }
        return new IndicatorMoving(this.timeElapsed + dt, this.levelData);
    };
    return IndicatorMoving;
}(Scene));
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
var StartMenu = /** @class */ (function (_super) {
    __extends(StartMenu, _super);
    function StartMenu(playerData) {
        var _this = this;
        _this.playerData = playerData;
        return _this;
    }
    StartMenu.prototype.draw = function (ctx) {
        drawSpeechText(ctx, "Start Menu");
    };
    StartMenu.prototype.update = function (_, spaceBarEvent) {
        return spaceBarEvent ? new ChoosePurchase() : this;
    };
    return StartMenu;
}(Scene));
var ChoosePurchase = /** @class */ (function (_super) {
    __extends(ChoosePurchase, _super);
    function ChoosePurchase() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    ChoosePurchase.prototype.draw = function (ctx) {
        drawSpeechText(ctx, "Choose purchase");
    };
    ChoosePurchase.prototype.update = function (_, spaceBarEvent) {
        return spaceBarEvent ? new IndicatorMoving(0, defaultLevel) : this;
    };
    return ChoosePurchase;
}(Scene));
var IndicatorStopped = /** @class */ (function (_super) {
    __extends(IndicatorStopped, _super);
    function IndicatorStopped(levelData, indicatorPos, indicatorStopSuccess) {
        var _this = _super.call(this) || this;
        _this.levelData = levelData;
        _this.indicatorPos = indicatorPos;
        _this.indicatorStopSuccess = indicatorStopSuccess;
        return _this;
    }
    IndicatorStopped.prototype.draw = function (ctx) {
        drawLevelData(ctx, this.levelData);
        drawIndicator(ctx, this.indicatorPos);
        // "O quê?? Esse item vale muito mais do que isso!"
        drawSpeechText(ctx, this.indicatorStopSuccess ? "Acertou!" : "Errou");
    };
    IndicatorStopped.prototype.update = function (_, spaceBarEvent) {
        if (!spaceBarEvent)
            return this;
        return this.indicatorStopSuccess ?
            new ChoosePurchase()
            : new IndicatorMoving(0, this.levelData);
    };
    return IndicatorStopped;
}(Scene));
function rgbStyle(r, g, b) {
    return 'rgb(' + r + ', ' + g + ', ' + b + ')';
}
// Returns a float between 0 and 1 specifying the position of the indicator in the bar
function indicatorPosition(indicatorSpeed, now) {
    // indicatorSpeed in bar percentage per millisecond
    return Math.abs((mod(indicatorSpeed * (now / 1000) - 1, 2) - 1));
}
var lastTime = Date.now(); // In milliseconds
var spaceBarEvent = false;
var defaultLevel = {
    indicatorSpeed: 1,
    negotiatedObject: "💎",
    goalMin: 0.5,
    goalMax: 0.8
};
var scene = new StartMenu();
function gameLoop() {
    var now = Date.now();
    var dt = now - lastTime;
    lastTime = now;
    var canvas = document.getElementById("main-canvas");
    // If getting the context fails, just crash
    var ctx = canvas.getContext('2d');
    // Clear the canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Draw the new scene
    var newScene = scene.update(dt, spaceBarEvent);
    spaceBarEvent = false;
    newScene.draw(ctx);
    scene = newScene;
    window.requestAnimationFrame(gameLoop);
}
function handleKeydown(event) {
    if (event.key != " ")
        return;
    spaceBarEvent = true;
}

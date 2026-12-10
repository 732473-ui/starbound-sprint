const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("startButton");
const scoreText = document.getElementById("score");
const timerText = document.getElementById("timer");

const W = 960;
const H = 540;
const worldWidth = 2400;
const gravity = 0.58;

const keys = { left: false, right: false, jump: false };
let state = "menu";
let startTime = 0;
let elapsed = 0;
let cameraX = 0;
let score = 0;

const player = {
  x: 90, y: 400, w: 30, h: 42,
  vx: 0, vy: 0, onGround: false,
  facing: 1, spawnX: 90, spawnY: 400
};

const platforms = [
  { x: 0, y: 475, w: 430, h: 65 },
  { x: 500, y: 475, w: 310, h: 65 },
  { x: 880, y: 475, w: 420, h: 65 },
  { x: 1370, y: 475, w: 300, h: 65 },
  { x: 1740, y: 475, w: 660, h: 65 },
  { x: 330, y: 365, w: 145, h: 22 },
  { x: 560, y: 350, w: 150, h: 22 },
  { x: 760, y: 285, w: 125, h: 22 },
  { x: 960, y: 375, w: 155, h: 22 },
  { x: 1180, y: 300, w: 145, h: 22 },
  { x: 1440, y: 365, w: 140, h: 22 },
  { x: 1620, y: 300, w: 150, h: 22 },
  { x: 1840, y: 365, w: 130, h: 22 }
];

const shards = [
  { x: 360, y: 325, collected: false },
  { x: 620, y: 305, collected: false },
  { x: 805, y: 240, collected: false },
  { x: 1020, y: 330, collected: false },
  { x: 1245, y: 255, collected: false },
  { x: 1495, y: 320, collected: false },
  { x: 1680, y: 255, collected: false },
  { x: 1900, y: 320, collected: false }
];

const enemies = [
  { x: 650, y: 443, w: 34, h: 32, min: 520, max: 775, vx: 1.1 },
  { x: 1000, y: 443, w: 34, h: 32, min: 910, max: 1260, vx: -1.3 },
  { x: 1780, y: 443, w: 34, h: 32, min: 1760, max: 2070, vx: 1.4 }
];

const portal = { x: 2260, y: 370, w: 62, h: 105 };

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
    a.y < b.y + b.h && a.y + a.h > b.y;
}

function resetPlayer() {
  player.x = player.spawnX;
  player.y = player.spawnY;
  player.vx = 0;
  player.vy = 0;
}

function startGame() {
  state = "playing";
  startTime = performance.now();
  elapsed = 0;
  score = 0;
  scoreText.textContent = "0";
  shards.forEach(shard => { shard.collected = false; });
  resetPlayer();
  overlay.classList.add("hidden");
}

function showEnd(won) {
  state = won ? "won" : "dead";
  document.getElementById("eyebrow").textContent = won ? "MISSION COMPLETE" : "SIGNAL LOST";
  document.getElementById("title").innerHTML = won ? "RUN<br />COMPLETE" : "TRY<br />AGAIN";
  document.getElementById("message").textContent = won
    ? `You collected ${score}/${shards.length} shards in ${formatTime(elapsed)}.`
    : "Watch the patrolling drones and find another route.";
  startButton.textContent = won ? "RUN AGAIN" : "RETRY";
  overlay.classList.remove("hidden");
}

function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function update(dt) {
  if (state !== "playing") return;

  elapsed = performance.now() - startTime;
  timerText.textContent = formatTime(elapsed);

  const acceleration = player.onGround ? 0.75 : 0.48;
  if (keys.left) { player.vx -= acceleration; player.facing = -1; }
  if (keys.right) { player.vx += acceleration; player.facing = 1; }
  if (!keys.left && !keys.right) player.vx *= player.onGround ? 0.78 : 0.94;
  player.vx = Math.max(-6.2, Math.min(6.2, player.vx));

  if (keys.jump && player.onGround) {
    player.vy = -13.2;
    player.onGround = false;
  }

  player.vy += gravity;
  player.vy = Math.min(player.vy, 16);
  player.x += player.vx;
  player.x = Math.max(0, Math.min(worldWidth - player.w, player.x));

  player.y += player.vy;
  player.onGround = false;

  for (const platform of platforms) {
    if (!rectsOverlap(player, platform)) continue;

    if (player.vy >= 0 && player.y + player.h - player.vy <= platform.y + 8) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.onGround = true;
    } else if (player.vy < 0) {
      player.y = platform.y + platform.h;
      player.vy = 0;
    }
  }

  if (player.y > H + 100) resetPlayer();

  for (const shard of shards) {
    if (!shard.collected && rectsOverlap(player, { x: shard.x - 10, y: shard.y - 10, w: 20, h: 20 })) {
      shard.collected = true;
      score++;
      scoreText.textContent = String(score);
    }
  }

  for (const enemy of enemies) {
    enemy.x += enemy.vx;
    if (enemy.x < enemy.min || enemy.x + enemy.w > enemy.max) enemy.vx *= -1;
    if (rectsOverlap(player, enemy)) resetPlayer();
  }

  if (rectsOverlap(player, portal) && score === shards.length) showEnd(true);
  cameraX += (Math.max(0, Math.min(worldWidth - W, player.x - W * 0.42)) - cameraX) * 0.1;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#17182f");
  gradient.addColorStop(1, "#26294a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255,255,255,0.6)";
  for (let i = 0; i < 38; i++) {
    const x = ((i * 173 - cameraX * 0.08) % (W + 100) + W + 100) % (W + 100) - 50;
    const y = 35 + (i * 79) % 270;
    ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
  }

  ctx.fillStyle = "#202344";
  ctx.beginPath();
  ctx.moveTo(0, 475);
  for (let x = -20; x <= W + 40; x += 80) {
    const worldX = x + cameraX * 0.18;
    const height = 45 + (Math.floor(worldX / 80) % 3) * 18;
    ctx.lineTo(x, 475 - height);
    ctx.lineTo(x + 80, 475 - height);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();
}

function drawPlatform(platform) {
  const x = platform.x - cameraX;
  ctx.fillStyle = "#454a78";
  ctx.fillRect(x, platform.y, platform.w, platform.h);
  ctx.fillStyle = "#747baa";
  ctx.fillRect(x, platform.y, platform.w, 5);
  ctx.fillStyle = "#34375f";
  ctx.fillRect(x, platform.y + 5, platform.w, 8);
}

function drawShard(shard, time) {
  if (shard.collected) return;
  const x = shard.x - cameraX;
  const y = shard.y + Math.sin(time * 0.004 + shard.x) * 5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.002);
  ctx.fillStyle = "#aeb5ff";
  ctx.shadowColor = "#8f96ff";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 12);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnemy(enemy) {
  const x = enemy.x - cameraX;
  ctx.fillStyle = "#202238";
  ctx.fillRect(x + 5, enemy.y + 8, enemy.w - 10, enemy.h - 8);
  ctx.fillStyle = "#ef6d91";
  ctx.fillRect(x + 8, enemy.y + 11, 5, 5);
  ctx.fillRect(x + enemy.w - 13, enemy.y + 11, 5, 5);
  ctx.fillStyle = "#353857";
  ctx.fillRect(x, enemy.y + enemy.h - 5, 10, 5);
  ctx.fillRect(x + enemy.w - 10, enemy.y + enemy.h - 5, 10, 5);
}

function drawPortal(time) {
  const x = portal.x - cameraX;
  ctx.save();
  ctx.translate(x + portal.w / 2, portal.y + portal.h / 2);
  const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
  const active = score === shards.length;

  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 78);
  glow.addColorStop(0, `rgba(255, 126, 35, ${active ? 0.3 : 0.18 + pulse * 0.08})`);
  glow.addColorStop(1, "rgba(255, 103, 23, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, 0, 72, 90, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const angle = time * 0.0012 + i * Math.PI / 6;
    const radius = 37 + Math.sin(time * 0.003 + i) * 8;
    const sparkX = Math.cos(angle) * radius;
    const sparkY = Math.sin(angle) * radius * 1.65;
    const size = 1.5 + (i % 3) * 0.6;
    ctx.fillStyle = i % 2 ? "#ffb15e" : "#fff0be";
    ctx.shadowColor = "#ff7928";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(sparkX, sparkY, size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = active ? "#fff0be" : "#ff9a43";
  ctx.lineWidth = 9;
  ctx.shadowColor = "#ff7928";
  ctx.shadowBlur = 18 + pulse * 12;
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 47, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(-time * 0.0014);
  ctx.strokeStyle = "rgba(255, 190, 105, 0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 39, Math.PI / 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 115, 36, 0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 32, -Math.PI / 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(time) {
  const x = player.x - cameraX;
  const bob = player.onGround ? Math.sin(time * 0.018) * (Math.abs(player.vx) > 1 ? 1 : 0) : 0;
  const armSwing = player.onGround
    ? Math.sin(time * 0.018) * Math.min(1, Math.abs(player.vx) / 3)
    : -0.65;
  ctx.save();
  ctx.translate(x + player.w / 2, player.y + player.h / 2 + bob);
  ctx.scale(player.facing, 1);

  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#cfd4ff";
  for (const side of [-1, 1]) {
    const armEndX = side * (17 + armSwing * 2);
    const armEndY = -3 + side * armSwing * 7;
    ctx.beginPath();
    ctx.moveTo(side * 9, -5);
    ctx.lineTo(armEndX, armEndY);
    ctx.stroke();
    ctx.fillStyle = "#eef0ff";
    ctx.beginPath();
    ctx.arc(armEndX, armEndY, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#dde2ff";
  ctx.fillRect(-12, -20, 24, 40);
  ctx.fillStyle = "#7e88ff";
  ctx.fillRect(-12, -20, 24, 7);
  ctx.fillStyle = "#242746";
  ctx.fillRect(-8, -8, 5, 5);
  ctx.fillRect(4, -8, 5, 5);
  ctx.fillStyle = "#cfd4ff";
  ctx.fillRect(-14, -14, 28, 5);
  ctx.restore();
}

function render(time) {
  drawBackground();
  for (const platform of platforms) drawPlatform(platform);
  for (const shard of shards) drawShard(shard, time);
  for (const enemy of enemies) drawEnemy(enemy);
  drawPortal(time);
  drawPlayer(time);
}

function loop(time) {
  update(time);
  render(time);
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", event => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) event.preventDefault();
  if (event.code === "KeyA" || event.code === "ArrowLeft") keys.left = true;
  if (event.code === "KeyD" || event.code === "ArrowRight") keys.right = true;
  if (event.code === "KeyW" || event.code === "ArrowUp" || event.code === "Space") keys.jump = true;
  if (event.code === "KeyR" && state !== "menu") startGame();
});

window.addEventListener("keyup", event => {
  if (event.code === "KeyA" || event.code === "ArrowLeft") keys.left = false;
  if (event.code === "KeyD" || event.code === "ArrowRight") keys.right = false;
  if (event.code === "KeyW" || event.code === "ArrowUp" || event.code === "Space") keys.jump = false;
});

function bindTouch(id, key) {
  const button = document.getElementById(id);
  button.addEventListener("pointerdown", event => {
    event.preventPreventDefault?.();
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    keys[key] = true;
  });
  button.addEventListener("pointerup", () => { keys[key] = false; });
  button.addEventListener("pointercancel", () => { keys[key] = false; });
}

bindTouch("leftButton", "left");
bindTouch("rightButton", "right");
bindTouch("jumpButton", "jump");
startButton.addEventListener("click", startGame);

requestAnimationFrame(loop);

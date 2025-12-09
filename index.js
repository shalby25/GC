/* --- CONSTANTS & CONFIG --- */
const DOM = {
  stage: document.getElementById("gameStage"),
  hero: document.getElementById("hero-container"),
  shadow: document.getElementById("char-shadow"),
  flyBtn: document.getElementById("flyBtn"),
  score: document.getElementById("scoreValue"),
  muzzle: document.getElementById("muzzleFlash"),
};

const CFG = {
  SPEED: 0.8,
  TURBO: 1.4,
  FRICTION: 0.9,
  GRAVITY: 0.8,
  FLY_SPEED: 1.2,
  LASER_Y_OFFSET: 220, // Height of eyes
  GROUND_OFFSET: 80,
};

const state = {
  x: 50, // %
  y: 0, // px
  vx: 0,
  vy: 0,
  isFlying: false,
  facingRight: true,
  theme: "dark",
  score: 0,
  scale: 100,
  skewX: 0,
  skewY: 0,
  rotations: {
    head: 0,
    "left-arm": 0,
    "right-arm": 0,
  },
};

const keys = {
  ArrowRight: false,
  ArrowLeft: false,
  ArrowUp: false,
  ArrowDown: false,
  Shift: false,
};

// Entity Arrays
const projectiles = [];
const particles = [];
const enemies = [];

// Performance: Particle Pool
const particlePool = [];
const MAX_PARTICLES = 100;

// Loop Variables
let lastTime = 0;

/* --- INITIALIZATION --- */
function init() {
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  // Pre-fill pool
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    p.style.display = "none";
    DOM.stage.appendChild(p);
    particlePool.push({
      el: p,
      active: false,
    });
  }
  requestAnimationFrame(gameLoop);
  setInterval(spawnEnemy, 2000);
}

/* --- INPUT HANDLING --- */
function handleKeyDown(e) {
  if (e.code === "Space") {
    e.preventDefault();
    if (!state.isFlying) toggleFlight();
  }
  if (e.code === "KeyF") shootProjectile();
  if (e.key === "Shift") keys.Shift = true;
  if (keys.hasOwnProperty(e.code)) keys[e.code] = true;
}

function handleKeyUp(e) {
  if (e.key === "Shift") keys.Shift = false;
  if (keys.hasOwnProperty(e.code)) keys[e.code] = false;
}

/* --- ACTIONS --- */
function toggleView() {
  document.body.classList.toggle("zen-mode");
  window.dispatchEvent(new Event("resize"));
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  document.body.setAttribute("data-theme", state.theme);
  document.getElementById("themeToggle").className = `celestial ${
    state.theme === "light" ? "sun" : "moon"
  }`;
}

function toggleFlight() {
  state.isFlying = !state.isFlying;
  DOM.hero.classList.toggle("flying-mode", state.isFlying);
  DOM.hero.classList.toggle("idle", !state.isFlying);
  DOM.flyBtn.classList.toggle("active", state.isFlying);

  if (state.isFlying) {
    state.vy = 8;
    spawnParticles(10, "cloud");
  }
}

function shootProjectile() {
  DOM.hero.classList.add("firing");
  setTimeout(() => DOM.hero.classList.remove("firing"), 100);

  triggerShake();

  // Muzzle Flash
  const stageWidth = DOM.stage.offsetWidth;
  const heroX = (state.x / 100) * stageWidth;
  const heroY = state.y + CFG.LASER_Y_OFFSET;

  // Show Muzzle Flash
  const muzzleOffset = state.facingRight ? 30 : -30;
  DOM.muzzle.style.transform = `translate3d(${
    heroX + muzzleOffset
  }px, -${heroY}px, 0)`;
  DOM.muzzle.classList.add("active");
  setTimeout(() => DOM.muzzle.classList.remove("active"), 50);

  // Recoil
  const recoilForce = state.isFlying ? 2 : 4;
  state.vx += state.facingRight ? -recoilForce : recoilForce;

  const p = document.createElement("div");
  p.className = "projectile";
  DOM.stage.appendChild(p);

  const direction = state.facingRight ? 1 : -1;

  projectiles.push({
    el: p,
    x: heroX,
    y: heroY,
    vx: 15 * direction,
    life: 100,
  });
}

function triggerShake() {
  DOM.stage.classList.remove("shaking");
  void DOM.stage.offsetWidth;
  DOM.stage.classList.add("shaking");
}

function addCoin(x, y) {
  state.score += 10;
  DOM.score.textContent = state.score;
  const popup = document.createElement("div");
  popup.className = "float-text";
  popup.textContent = "+10";
  // Important: Position using transform consistent with game space
  popup.style.transform = `translate3d(${x}px, -${y + 80}px, 0)`;
  // Wait, animation overwrites transform. Let's use left/bottom for initial placement for text only
  // Actually, simpler to let CSS animation handle the offset
  popup.style.left = x + "px";
  popup.style.bottom = y + 80 + "px";

  DOM.stage.appendChild(popup);
  setTimeout(() => popup.remove(), 1000);
}

/* --- SPAWNERS --- */
function spawnParticles(count, type, x, y) {
  const stageWidth = DOM.stage.offsetWidth;
  const originX = x !== undefined ? x : (state.x / 100) * stageWidth;
  const originY = y !== undefined ? y : state.y + 10;

  let spawned = 0;
  for (let i = 0; i < particlePool.length; i++) {
    if (spawned >= count) break;
    if (!particlePool[i].active) {
      const p = particlePool[i];
      p.active = true;
      p.el.style.display = "block";

      const size = Math.random() * 8 + 4;
      p.el.style.width = size + "px";
      p.el.style.height = size + "px";
      p.el.style.backgroundColor =
        type === "spark"
          ? getComputedStyle(document.body).getPropertyValue("--beam-color")
          : "rgba(255,255,255,0.5)";

      p.x = originX + (Math.random() * 40 - 20);
      p.y = originY;

      if (type === "spark") {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5 + 2;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed;
        p.life = 20;
        p.decay = true;
        p.gravity = 0.5;
      } else {
        p.vx = Math.random() * 2 - 1;
        p.vy = Math.random() * -2;
        p.life = 60;
        p.decay = true;
        p.gravity = 0;
      }

      spawned++;
    }
  }
}

function spawnEnemy() {
  if (enemies.length > 5) return;
  const el = document.createElement("div");
  el.className = "enemy";
  const inner = document.createElement("div");
  inner.className = "enemy-inner";
  el.appendChild(inner);
  DOM.stage.appendChild(el);

  const fromRight = Math.random() > 0.5;
  const startX = fromRight ? DOM.stage.offsetWidth + 50 : -50;
  const startY = Math.random() * 300 + 50;

  enemies.push({
    el: el,
    x: startX,
    y: startY,
    vx: fromRight ? -2 : 2,
    scale: 1,
  });
}

/* --- GAME LOOP PHASES --- */

function updatePhysics(dtFactor) {
  const currentSpeed = (keys.Shift ? CFG.TURBO : CFG.SPEED) * dtFactor;

  // Horizontal Move
  if (keys.ArrowRight) {
    state.vx += state.isFlying ? currentSpeed * 1.5 : currentSpeed;
    state.facingRight = true;
    if (!state.isFlying && Math.random() > 0.8) spawnParticles(1, "dust");
  }
  if (keys.ArrowLeft) {
    state.vx -= state.isFlying ? currentSpeed * 1.5 : currentSpeed;
    state.facingRight = false;
    if (!state.isFlying && Math.random() > 0.8) spawnParticles(1, "dust");
  }

  // Friction & Position
  state.vx *= Math.pow(CFG.FRICTION, dtFactor); // Time-corrected friction
  state.x += (state.vx / 6) * dtFactor;

  // Boundaries
  if (state.x < 2) {
    state.x = 2;
    state.vx = 0;
  }
  if (state.x > 98) {
    state.x = 98;
    state.vx = 0;
  }

  // Vertical Physics
  if (state.isFlying) {
    if (keys.ArrowUp) state.vy += CFG.FLY_SPEED * dtFactor;
    if (keys.ArrowDown) state.vy -= CFG.FLY_SPEED * dtFactor;
    state.vy *= Math.pow(0.9, dtFactor);
    state.y += state.vy * dtFactor;
  } else {
    if (state.y > 0) {
      state.vy -= CFG.GRAVITY * dtFactor;
      state.y += state.vy * dtFactor;
    }
    if (state.y <= 0) {
      state.y = 0;
      state.vy = 0;
    }
  }
  if (state.y > 380) state.y = 380;
}

function updateEntities(dtFactor) {
  const stageWidth = DOM.stage.offsetWidth;

  // 1. Enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.x += e.vx * dtFactor;
    e.y += Math.sin(Date.now() / 200) * 1 * dtFactor; // Float effect

    // Render via Transform (Performance)
    e.el.style.transform = `translate3d(${e.x}px, -${
      e.y + CFG.GROUND_OFFSET
    }px, 0)`;

    // Boundary bounce
    if (e.x < -100 || e.x > stageWidth + 100) {
      if ((e.x < 0 && e.vx < 0) || (e.x > stageWidth && e.vx > 0)) e.vx *= -1;
    }
  }

  // 2. Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dtFactor;
    p.life -= 1 * dtFactor;

    // Render
    p.el.style.transform = `translate3d(${p.x}px, -${p.y}px, 0)`;

    // Collision Logic
    let destroyed = false;

    // Hit Enemy
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      const dx = p.x - e.x;
      const dy = p.y - (e.y + CFG.GROUND_OFFSET);
      if (Math.sqrt(dx * dx + dy * dy) < 40) {
        spawnParticles(12, "spark", e.x, e.y + CFG.GROUND_OFFSET);
        addCoin(e.x, e.y);
        e.el.remove();
        enemies.splice(j, 1);
        destroyed = true;
        break;
      }
    }

    if (!destroyed && (p.x > stageWidth || p.x < 0)) {
      spawnParticles(5, "spark", p.x, p.y);
      destroyed = true;
    }

    if (destroyed || p.life <= 0) {
      p.el.remove();
      projectiles.splice(i, 1);
    }
  }

  // 3. Particles (Pool)
  particlePool.forEach((p) => {
    if (p.active) {
      p.x += p.vx * dtFactor;
      p.y += p.vy * dtFactor;
      if (p.gravity) p.vy -= p.gravity * dtFactor;
      p.life -= 1 * dtFactor;

      // Render
      const yOffset = p.gravity ? 0 : 80;
      p.el.style.transform = `translate3d(${p.x}px, -${
        p.y + yOffset
      }px, 0) scale(${p.decay ? p.life / 20 : 1})`;
      p.el.style.opacity = p.decay ? p.life / 20 : 1;

      if (p.life <= 0) {
        p.active = false;
        p.el.style.display = "none";
      }
    }
  });
}

function renderHero() {
  const dir = state.facingRight ? 1 : -1;
  const tilt = state.isFlying ? state.vx * 2 : 0;

  // Calc X position in pixels for transform
  const stageWidth = DOM.stage.offsetWidth;
  const pixelX = (state.x / 100) * stageWidth;

  // Complex transform for hero
  // Translate is handled here rather than left/bottom for performance
  const t = `translate3d(${pixelX - 70}px, -${
    state.y + CFG.GROUND_OFFSET
  }px, 0) 
                       scaleX(${(dir * state.scale) / 100}) 
                       scaleY(${state.scale / 100}) 
                       rotate(${tilt}deg) 
                       skewX(${state.skewX}deg) 
                       skewY(${state.skewY}deg)`;

  DOM.hero.style.transform = t;

  // Shadow
  const shadowOpacity = Math.max(0, 1 - state.y / 200);
  DOM.shadow.style.opacity = shadowOpacity;
  DOM.shadow.style.transform = `translate3d(${pixelX - 40}px, -75px, 0) scale(${
    (shadowOpacity * state.scale) / 100
  })`;
}

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = (timestamp - lastTime) / 16.66; // Normalize to ~60fps (1.0 at 60fps)
  lastTime = timestamp;

  // Cap dt to prevent huge jumps if tab inactive
  const safeDt = Math.min(dt, 4);

  updatePhysics(safeDt);
  updateEntities(safeDt);
  renderHero();

  requestAnimationFrame(gameLoop);
}

/* --- UI HELPERS --- */
function rotatePart(partId, degrees) {
  state.rotations[partId] = parseInt(degrees);
  document.getElementById(partId).style.transform = `rotate(${degrees}deg)`;
  document.getElementById(partId.replace("-", "") + "Value").textContent =
    degrees + "°";
}

function updateTransform() {
  state.scale = document.getElementById("scale").value;
  state.skewX = document.getElementById("skewX").value;
  state.skewY = document.getElementById("skewY").value;
  document.getElementById("scaleValue").textContent = state.scale + "%";
  document.getElementById("skewXValue").textContent = state.skewX + "°";
  document.getElementById("skewYValue").textContent = state.skewY + "°";
}

function resetGame() {
  state.x = 50;
  state.y = 0;
  state.vx = 0;
  state.vy = 0;
  state.isFlying = false;
  state.score = 0;
  DOM.score.textContent = "0";
  toggleFlight(); // Reset flight state
  if (state.isFlying) toggleFlight(); // Ensure off
  enemies.forEach((e) => e.el.remove());
  enemies.length = 0;
  projectiles.forEach((p) => p.el.remove());
  projectiles.length = 0;
  particlePool.forEach((p) => {
    p.active = false;
    p.el.style.display = "none";
  });
}

function resetTransform() {
  document.getElementById("scale").value = 100;
  document.getElementById("skewX").value = 0;
  document.getElementById("skewY").value = 0;
  ["head", "left-arm", "right-arm"].forEach((p) => {
    document.getElementById(p.replace("-", "") + "Rotation").value = 0;
    rotatePart(p, 0);
  });
  updateTransform();
}

// Start
init();

// Motor y definición de ROCAS, adaptados de references/started-games/02-asteroids/game.js.
import { setGlow, type GameDefinition, type GameEngine } from "@/lib/game-engine";
const ROCAS_WIDTH = 800;
const ROCAS_HEIGHT = 600;
const INITIAL_STATS = { score: 0, lives: 3, level: 1 };
// Controles que se mantienen apretados.
type RocasInput = { left: boolean; right: boolean; thrust: boolean };
const isHeld = (control: string): control is keyof RocasInput =>
  control === "left" || control === "right" || control === "thrust";
// Mismos valores que los tokens de app/globals.css: el canvas no lee variables CSS.
const CYAN = "#00f5ff";
const YELLOW = "#f5ff00";
const MAGENTA = "#ff006e";
const INK = "#e6e9ff";
const FLAME = "rgba(255, 130, 0, 0.85)";
const MAX_STEP = 0.05;
const RESPAWN_DELAY = 2;
const SAFE_DISTANCE = 130;
const BULLET_SPEED = 520;
const TRIPLE_SPREAD = 0.18;
const TRIPLE_DURATION = 5;
const POWER_UP_TTL = 12;
const POWER_UP_CHANCE = 0.15;
const POWER_UP_GUARANTEED_AT = 5; // rocas destruidas en el nivel
const SHIP_ROTATION = 3.5; // rad/s
const SHIP_THRUST = 260; // px/s²
const SHIP_DRAG = 0.987; // por cuadro, a 60 Hz
type RockSize = 1 | 2 | 3;
const ROCKS: Record<RockSize, { radius: number; speed: number; points: number }> = {
  1: { radius: 16, speed: 85, points: 100 },
  2: { radius: 30, speed: 55, points: 50 },
  3: { radius: 50, speed: 32, points: 20 },
};
type Point = { x: number; y: number };
const wrap = (v: number, max: number) => ((v % max) + max) % max;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
const isAlive = (entity: { dead: boolean }) => !entity.dead;
// Avanza en línea recta y reaparece por el lado opuesto.
function drift(entity: Point & { vx: number; vy: number }, dt: number) {
  entity.x = wrap(entity.x + entity.vx * dt, ROCAS_WIDTH);
  entity.y = wrap(entity.y + entity.vy * dt, ROCAS_HEIGHT);
}
class Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl = 1.1;
  dead = false;
  constructor(x: number, y: number, angle: number) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * BULLET_SPEED;
    this.vy = Math.sin(angle) * BULLET_SPEED;
  }
  update(dt: number) {
    drift(this, dt);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    setGlow(ctx, INK);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
class Rock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly size: RockSize;
  readonly radius: number;
  rotation: number;
  rotationSpeed: number;
  vertices: Point[] = [];
  dead = false;
  constructor(x: number, y: number, size: RockSize) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.radius = ROCKS[size].radius;
    const angle = rand(0, Math.PI * 2);
    const speed = ROCKS[size].speed + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotationSpeed = rand(-1.2, 1.2);
    this.rotation = rand(0, Math.PI * 2);
    // Polígono irregular.
    const count = randInt(8, 13);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1);
      this.vertices.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
  }
  update(dt: number) {
    drift(this, dt);
    this.rotation += this.rotationSpeed * dt;
  }
  split(): Rock[] {
    if (this.size === 1) return [];
    const size = this.size === 3 ? 2 : 1;
    return [new Rock(this.x, this.y, size), new Rock(this.x, this.y, size)];
  }
  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    setGlow(ctx, YELLOW);
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (const { x, y } of this.vertices) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}
class PowerUp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly radius = 12;
  ttl = POWER_UP_TTL;
  dead = false;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }
  update(dt: number) {
    drift(this, dt);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  draw(ctx: CanvasRenderingContext2D) {
    // Parpadea cuando está por desaparecer.
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;
    // El pulso sale de `ttl`, y no del reloj, para que se detenga con la pausa.
    const r = this.radius * (0.85 + Math.sin(this.ttl / 0.15) * 0.15);
    ctx.save();
    setGlow(ctx, MAGENTA);
    ctx.translate(this.x, this.y);
    ctx.fillStyle = MAGENTA;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("3x", 0, 0);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = MAGENTA;
    ctx.lineWidth = 2;
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  }
}
class Ship {
  x = ROCAS_WIDTH / 2;
  y = ROCAS_HEIGHT / 2;
  vx = 0;
  vy = 0;
  angle = -Math.PI / 2;
  readonly radius = 12;
  thrusting = false;
  invincible = 3;
  cooldown = 0;
  tripleShot = 0;
  dead = false;
  // Vuelve al centro. El disparo triple se conserva, como en el original.
  reset() {
    this.x = ROCAS_WIDTH / 2;
    this.y = ROCAS_HEIGHT / 2;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.thrusting = false;
    this.invincible = 3;
    this.cooldown = 0;
    this.dead = false;
  }
  update(dt: number, input: RocasInput) {
    if (this.invincible > 0) this.invincible -= dt;
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.tripleShot > 0) this.tripleShot -= dt;
    if (input.left) this.angle -= SHIP_ROTATION * dt;
    if (input.right) this.angle += SHIP_ROTATION * dt;
    this.thrusting = input.thrust;
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * SHIP_THRUST * dt;
      this.vy += Math.sin(this.angle) * SHIP_THRUST * dt;
    }
    // El original frena una vez por cuadro: así, la nave se mueve igual en cualquier monitor.
    const drag = SHIP_DRAG ** (dt * 60);
    this.vx *= drag;
    this.vy *= drag;
    drift(this, dt);
  }
  shoot(): Bullet[] {
    if (this.dead || this.cooldown > 0) return [];
    this.cooldown = 0.2;
    const x = this.x + Math.cos(this.angle) * 21;
    const y = this.y + Math.sin(this.angle) * 21;
    const spread = this.tripleShot > 0 ? [-TRIPLE_SPREAD, 0, TRIPLE_SPREAD] : [0];
    return spread.map((offset) => new Bullet(x, y, this.angle + offset));
  }
  draw(ctx: CanvasRenderingContext2D) {
    if (this.dead) return;
    // Parpadea mientras es invencible.
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;
    ctx.save();
    setGlow(ctx, CYAN);
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    // Triángulo con muesca trasera.
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -9);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 9);
    ctx.closePath();
    ctx.stroke();
    // Llama del propulsor, que titila.
    if (this.thrusting && Math.random() > 0.35) {
      setGlow(ctx, FLAME);
      ctx.strokeStyle = FLAME;
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8, 4);
      ctx.stroke();
    }
    ctx.restore();
  }
}
class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly color: string;
  readonly life: number;
  ttl: number;
  dead = false;
  constructor(x: number, y: number, color: string) {
    this.x = x;
    this.y = y;
    this.color = color;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl = this.life;
  }
  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  // Sin brillo: hay muchas a la vez y `shadowBlur` es costoso.
  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = this.ttl / this.life;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
    ctx.restore();
  }
}
// Tiempo restante del disparo triple, en la esquina superior izquierda.
function drawTripleShot(ctx: CanvasRenderingContext2D, seconds: number) {
  // En pantallas chicas el texto se agranda para medir al menos 11 px reales.
  const size = Math.max(15, (11 * ROCAS_WIDTH) / ctx.canvas.clientWidth);
  ctx.save();
  setGlow(ctx, MAGENTA);
  ctx.fillStyle = MAGENTA;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(`3x ${seconds.toFixed(1)}s`, size, size);
  ctx.restore();
}
function createRocas(): GameEngine {
  const input: RocasInput = { left: false, right: false, thrust: false };
  const ship = new Ship();
  let stats = INITIAL_STATS;
  let bullets: Bullet[] = [];
  let rocks: Rock[] = [];
  let particles: Particle[] = [];
  let powerUps: PowerUp[] = [];
  let powerUpSpawned = false;
  let kills = 0; // rocas destruidas en el nivel, hasta que aparece el potenciador
  let respawnIn = 0;
  const spawnRocks = () => {
    const center = { x: ROCAS_WIDTH / 2, y: ROCAS_HEIGHT / 2 };
    for (let i = 0; i < 3 + stats.level; i++) {
      let position: Point;
      do {
        position = { x: rand(0, ROCAS_WIDTH), y: rand(0, ROCAS_HEIGHT) };
      } while (distance(position, center) < SAFE_DISTANCE);
      rocks.push(new Rock(position.x, position.y, 3));
    }
  };
  const nextLevel = () => {
    stats = { ...stats, level: stats.level + 1 };
    bullets = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    kills = 0;
    ship.reset();
    spawnRocks();
  };
  const explode = ({ x, y }: Point, count: number, color: string) => {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y, color));
  };
  const updateParticles = (dt: number) => {
    for (const particle of particles) particle.update(dt);
    particles = particles.filter(isAlive);
  };
  const collectPowerUps = () => {
    for (const powerUp of powerUps) {
      if (distance(ship, powerUp) >= ship.radius + powerUp.radius) continue;
      powerUp.dead = true;
      ship.tripleShot = TRIPLE_DURATION;
    }
    powerUps = powerUps.filter(isAlive);
  };
  const dropPowerUp = ({ x, y }: Point) => {
    if (powerUpSpawned) return;
    kills++;
    if (kills < POWER_UP_GUARANTEED_AT && Math.random() >= POWER_UP_CHANCE) return;
    powerUps.push(new PowerUp(x, y));
    powerUpSpawned = true;
  };
  const hitRocks = () => {
    const fragments: Rock[] = [];
    for (const bullet of bullets) {
      const rock = rocks.find((r) => !r.dead && distance(bullet, r) < r.radius);
      if (!rock) continue;
      bullet.dead = true;
      rock.dead = true;
      stats = { ...stats, score: stats.score + ROCKS[rock.size].points };
      explode(rock, rock.size * 5, YELLOW);
      fragments.push(...rock.split());
      dropPowerUp(rock);
    }
    rocks = [...rocks.filter(isAlive), ...fragments];
    bullets = bullets.filter(isAlive);
  };
  const crashShip = () => {
    if (ship.invincible > 0) return;
    // El margen de 0,82 perdona los roces con el contorno irregular.
    if (!rocks.some((r) => distance(ship, r) < ship.radius + r.radius * 0.82)) return;
    explode(ship, 14, CYAN);
    ship.dead = true;
    stats = { ...stats, lives: stats.lives - 1 };
    respawnIn = RESPAWN_DELAY;
  };
  spawnRocks();
  return {
    get stats() {
      return stats;
    },
    get over() {
      return stats.lives <= 0;
    },
    press(control) {
      if (control === "fire") bullets.push(...ship.shoot());
      else if (isHeld(control)) input[control] = true;
    },
    release(control) {
      if (isHeld(control)) input[control] = false;
    },
    update(elapsed) {
      const dt = Math.min(elapsed, MAX_STEP);
      if (ship.dead) {
        updateParticles(dt);
        if (stats.lives <= 0) return;
        for (const rock of rocks) rock.update(dt);
        respawnIn -= dt;
        if (respawnIn <= 0) ship.reset();
        return;
      }
      ship.update(dt, input);
      for (const entity of [...bullets, ...rocks, ...powerUps]) entity.update(dt);
      updateParticles(dt);
      bullets = bullets.filter(isAlive);
      powerUps = powerUps.filter(isAlive);
      collectPowerUps();
      hitRocks();
      crashShip();
      if (rocks.length === 0) nextLevel();
    },
    draw(ctx) {
      ctx.clearRect(0, 0, ROCAS_WIDTH, ROCAS_HEIGHT);
      for (const entity of [...particles, ...rocks, ...powerUps, ...bullets, ship]) {
        entity.draw(ctx);
      }
      if (ship.tripleShot > 0) drawTripleShot(ctx, ship.tripleShot);
    },
  };
}
export const ROCAS: GameDefinition = {
  width: ROCAS_WIDTH,
  height: ROCAS_HEIGHT,
  initialStats: INITIAL_STATS,
  help: "← → GIRAR · ↑ PROPULSAR · ESPACIO DISPARAR · P PAUSA",
  keys: { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "thrust", Space: "fire" },
  touch: [
    // \uFE0E pide el símbolo como texto: sin eso, algunos teléfonos muestran un emoji.
    { control: "left", symbol: "◀\uFE0E", label: "Girar a la izquierda" },
    { control: "right", symbol: "▶\uFE0E", label: "Girar a la derecha" },
    { control: "thrust", symbol: "▲\uFE0E", label: "Propulsar", split: true },
    { control: "fire", symbol: "FUEGO", label: "Disparar", wide: true },
  ],
  create: createRocas,
};

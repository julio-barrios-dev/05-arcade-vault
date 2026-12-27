// Motor y definición de CAÍDA, adaptados de references/started-games/03-tetris/game.js.
import { setGlow, type GameDefinition, type GameEngine } from "@/lib/game-engine";
const WIDTH = 480;
const HEIGHT = 630;
const COLS = 10;
const ROWS = 20;
const INITIAL_STATS = { score: 0, level: 1, lines: 0 };
const LINES_PER_LEVEL = 10;
const LINE_POINTS = [0, 100, 300, 500, 800]; // por líneas limpiadas a la vez
const DROP_POINTS = 2; // por fila, al caer hasta el fondo
// Columnas que prueba correrse un giro que choca, en orden.
const KICKS = [0, -1, 1, -2, 2];
// Tiempos, en milisegundos.
const MAX_STEP = 50;
const SOFT_DROP = 50; // por fila, con el control de bajar apretado
const REPEAT_DELAY = 170; // desde que se aprieta un lado hasta que empieza a repetir
const REPEAT_RATE = 50;
// Medidas del dibujo, en coordenadas internas.
const CELL = 30;
const BOARD = { x: 15, y: 15, width: COLS * CELL, height: ROWS * CELL };
const PANEL = { x: 330, width: 135 };
const NEXT_Y = 55;
// Mismos valores que los tokens de app/globals.css: el canvas no lee variables CSS.
const LINE = "rgba(0, 245, 255, 0.18)";
const INK_DIM = "#8a8fb5";
const HIGHLIGHT = "rgba(255, 255, 255, 0.12)";
const COLORS: Record<Kind, string> = {
  I: "#00f5ff", // cyan
  O: "#f5ff00", // yellow
  T: "#b44dff", // propio de CAÍDA
  S: "#00ff88", // green
  Z: "#ff006e", // magenta
  J: "#4d7cff", // propio de CAÍDA
  L: "#ff7700", // naranja de la portada
};
type Kind = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
type Shape = readonly (readonly number[])[];
type Piece = { kind: Kind; shape: Shape; x: number; y: number };
type Cell = { col: number; row: number };
type Side = "left" | "right";
const SHAPES: Record<Kind, Shape> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};
const KINDS = Object.keys(SHAPES) as Kind[];
const emptyRow = (): (Kind | null)[] => Array(COLS).fill(null);
// Celdas del tablero que ocupa una pieza.
function cellsOf({ shape, x, y }: Piece): Cell[] {
  return shape.flatMap((row, r) =>
    row.flatMap((filled, c) => (filled ? [{ col: x + c, row: y + r }] : [])),
  );
}
const rotateClockwise = (shape: Shape): Shape =>
  shape[0].map((_, c) => shape.map((row) => row[c]).reverse());
function spawn(kind: Kind): Piece {
  const shape = SHAPES[kind];
  return { kind, shape, x: COLS / 2 - Math.floor(shape[0].length / 2), y: 0 };
}
// Tablero, piezas y puntaje. No sabe del tiempo: cada método es una acción completa.
class Field {
  stats = INITIAL_STATS;
  over = false;
  rows = Array.from({ length: ROWS }, emptyRow);
  piece: Piece;
  next: Piece;
  private bag: Kind[] = [];
  private readonly random: () => number;
  constructor(random: () => number) {
    this.random = random;
    this.piece = this.takePiece();
    this.next = this.takePiece();
  }
  move(columns: number) {
    this.place({ ...this.piece, x: this.piece.x + columns });
  }
  rotate() {
    const shape = rotateClockwise(this.piece.shape);
    KICKS.some((kick) => this.place({ ...this.piece, shape, x: this.piece.x + kick }));
  }
  // Baja una fila y suma `points`. Si no puede bajar, fija la pieza.
  descend(points: number) {
    if (this.place({ ...this.piece, y: this.piece.y + 1 })) this.addPoints(points);
    else this.lock();
  }
  drop() {
    const landed = this.landed();
    this.addPoints((landed.y - this.piece.y) * DROP_POINTS);
    this.piece = landed;
    this.lock();
  }
  // La pieza en el lugar donde quedaría al caer.
  landed(): Piece {
    let landed = this.piece;
    for (let below = landed; this.fits(below); below = { ...below, y: below.y + 1 }) landed = below;
    return landed;
  }
  private fits(piece: Piece) {
    return cellsOf(piece).every(
      ({ col, row }) => col >= 0 && col < COLS && row < ROWS && this.rows[row][col] === null,
    );
  }
  private place(piece: Piece) {
    if (!this.fits(piece)) return false;
    this.piece = piece;
    return true;
  }
  private addPoints(points: number) {
    if (points > 0) this.stats = { ...this.stats, score: this.stats.score + points };
  }
  private lock() {
    for (const { col, row } of cellsOf(this.piece)) this.rows[row][col] = this.piece.kind;
    this.clearLines();
    this.piece = this.next;
    this.next = this.takePiece();
    // La pieza nueva se superpone con un bloque: es la única forma de perder.
    this.over = !this.fits(this.piece);
  }
  private clearLines() {
    const kept = this.rows.filter((row) => row.includes(null));
    const cleared = ROWS - kept.length;
    if (cleared === 0) return;
    this.rows = [...Array.from({ length: cleared }, emptyRow), ...kept];
    // Los puntos usan el nivel anterior a la limpieza.
    this.addPoints(LINE_POINTS[cleared] * this.stats.level);
    const lines = this.stats.lines + cleared;
    this.stats = { ...this.stats, lines, level: Math.floor(lines / LINES_PER_LEVEL) + 1 };
  }
  // Saca una pieza de la bolsa. Al vaciarse, se mezcla otra con las 7.
  private takePiece(): Piece {
    if (this.bag.length === 0) {
      this.bag = [...KINDS];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    return spawn(this.bag.pop()!);
  }
}
// Milisegundos que tarda la pieza en bajar una fila. Acelera hasta el nivel 19.
const fallInterval = (level: number) =>
  level <= 11 ? 1000 - (level - 1) * 90 : Math.max(20, 100 - (level - 11) * 10);
// Un cuadrado con una franja clara arriba en cada celda. Van en un solo trazo, para que
// el brillo de una celda no tape a la de al lado.
function drawBlocks(ctx: CanvasRenderingContext2D, cells: Cell[], color: string, glow = false) {
  const fill = (style: string, height: number) => {
    ctx.fillStyle = style;
    ctx.beginPath();
    for (const { col, row } of cells) ctx.rect(col * CELL + 1, row * CELL + 1, CELL - 2, height);
    ctx.fill();
  };
  ctx.save();
  if (glow) setGlow(ctx, color);
  fill(color, CELL - 2);
  ctx.shadowBlur = 0;
  fill(HIGHLIGHT, 4);
  ctx.restore();
}
function drawGrid(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let col = 1; col < COLS; col++) {
    ctx.moveTo(col * CELL, 0);
    ctx.lineTo(col * CELL, BOARD.height);
  }
  for (let row = 1; row < ROWS; row++) {
    ctx.moveTo(0, row * CELL);
    ctx.lineTo(BOARD.width, row * CELL);
  }
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeRect(-1, -1, BOARD.width + 2, BOARD.height + 2);
  ctx.restore();
}
// Contorno del lugar donde quedaría la pieza al caer.
function drawShadow(ctx: CanvasRenderingContext2D, piece: Piece) {
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = COLORS[piece.kind];
  ctx.lineWidth = 2;
  for (const { col, row } of cellsOf(piece)) {
    ctx.strokeRect(col * CELL + 2, row * CELL + 2, CELL - 4, CELL - 4);
  }
  ctx.restore();
}
function drawNext(ctx: CanvasRenderingContext2D, { kind, shape }: Piece) {
  const center = PANEL.x + PANEL.width / 2;
  // En pantallas chicas el texto se agranda para medir al menos 11 px reales.
  const size = Math.max(16, (11 * WIDTH) / ctx.canvas.clientWidth);
  ctx.save();
  ctx.fillStyle = INK_DIM;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("SIGUIENTE", center, BOARD.y);
  // Se centra por las celdas ocupadas, y no por la matriz.
  const cells = cellsOf({ kind, shape, x: 0, y: 0 });
  const cols = cells.map(({ col }) => col);
  const first = Math.min(...cols);
  const width = (Math.max(...cols) - first + 1) * CELL;
  const top = Math.min(...cells.map(({ row }) => row));
  ctx.translate(center - width / 2 - first * CELL, NEXT_Y - top * CELL);
  drawBlocks(ctx, cells, COLORS[kind]);
  ctx.restore();
}
function createCaida(random: () => number = Math.random): GameEngine {
  const field = new Field(random);
  let sides: Side[] = []; // lados apretados: vale el último
  let repeatIn = 0; // hasta la próxima repetición del movimiento lateral
  let softDrop = false;
  let clock = 0; // desde la última fila que bajó la pieza
  const moveSide = () => field.move(sides[sides.length - 1] === "left" ? -1 : 1);
  const updateSides = (dt: number) => {
    if (sides.length === 0) return;
    repeatIn -= dt;
    for (; repeatIn <= 0; repeatIn += REPEAT_RATE) moveSide();
  };
  const updateFall = (dt: number) => {
    clock += dt;
    // En un cuadro puede bajar varias filas, y el nivel puede cambiar entre una y otra.
    while (!field.over) {
      const normal = fallInterval(field.stats.level);
      const interval = softDrop ? Math.min(SOFT_DROP, normal) : normal;
      if (clock < interval) return;
      clock -= interval; // el tiempo que sobra pasa a la fila siguiente
      field.descend(softDrop ? 1 : 0);
    }
  };
  return {
    get stats() {
      return field.stats;
    },
    get over() {
      return field.over;
    },
    press(control) {
      if (field.over) return;
      if (control === "left" || control === "right") {
        sides = [...sides.filter((side) => side !== control), control];
        repeatIn = REPEAT_DELAY;
        moveSide();
      } else if (control === "down") {
        softDrop = true;
        clock = 0;
        field.descend(1);
      } else if (control === "rotate") {
        field.rotate();
      } else if (control === "drop") {
        clock = 0;
        field.drop();
      }
    },
    release(control) {
      if (control === "down") softDrop = false;
      // Al soltar el lado que vale, el otro espera de nuevo antes de repetir.
      if (control === sides[sides.length - 1]) repeatIn = REPEAT_DELAY;
      sides = sides.filter((side) => side !== control);
    },
    update(elapsed) {
      if (field.over) return;
      const dt = Math.min(elapsed * 1000, MAX_STEP);
      updateSides(dt);
      updateFall(dt);
    },
    draw(ctx) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      drawNext(ctx, field.next);
      ctx.save();
      ctx.translate(BOARD.x, BOARD.y);
      drawGrid(ctx);
      if (field.over) ctx.globalAlpha = 0.4;
      field.rows.forEach((kinds, row) =>
        kinds.forEach((kind, col) => {
          if (kind) drawBlocks(ctx, [{ col, row }], COLORS[kind]);
        }),
      );
      // Al perder, la pieza que no entra no se dibuja.
      if (!field.over) {
        drawShadow(ctx, field.landed());
        drawBlocks(ctx, cellsOf(field.piece), COLORS[field.piece.kind], true);
      }
      ctx.restore();
    },
  };
}
export const CAIDA: GameDefinition = {
  width: WIDTH,
  height: HEIGHT,
  initialStats: INITIAL_STATS,
  help: "← → MOVER · ↓ BAJAR · ↑ GIRAR · ESPACIO CAER · P PAUSA",
  keys: {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowDown: "down",
    ArrowUp: "rotate",
    KeyX: "rotate",
    Space: "drop",
  },
  touch: [
    // \uFE0E pide el símbolo como texto: sin eso, algunos teléfonos muestran un emoji.
    { control: "left", symbol: "◀\uFE0E", label: "Mover a la izquierda" },
    { control: "right", symbol: "▶\uFE0E", label: "Mover a la derecha" },
    { control: "down", symbol: "▼\uFE0E", label: "Bajar" },
    { control: "rotate", symbol: "↻", label: "Girar", split: true },
    { control: "drop", symbol: "CAER", label: "Caer hasta el fondo", wide: true },
  ],
  create: createCaida,
};

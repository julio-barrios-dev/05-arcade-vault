// Motor y definición de CAÍDA, adaptados de references/started-games/03-tetris/game.js.
import type { GameDefinition, GameEngine } from "@/lib/game-engine";
const COLS = 10;
const ROWS = 20;
const INITIAL_STATS = { score: 0, level: 1, lines: 0 };
const LINES_PER_LEVEL = 10;
const LINE_POINTS = [0, 100, 300, 500, 800]; // por líneas limpiadas a la vez
const DROP_POINTS = 2; // por fila, al caer hasta el fondo
// Columnas que prueba correrse un giro que choca, en orden.
const KICKS = [0, -1, 1, -2, 2];
type Kind = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
type Shape = readonly (readonly number[])[];
type Piece = { kind: Kind; shape: Shape; x: number; y: number };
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
function cellsOf({ shape, x, y }: Piece) {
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
function createCaida(random: () => number = Math.random): GameEngine {
  const field = new Field(random);
  return {
    get stats() {
      return field.stats;
    },
    get over() {
      return field.over;
    },
    press(control) {
      if (field.over) return;
      if (control === "left") field.move(-1);
      else if (control === "right") field.move(1);
      else if (control === "down") field.descend(1);
      else if (control === "rotate") field.rotate();
      else if (control === "drop") field.drop();
    },
    // El tiempo, la repetición al mantener y el dibujo llegan en el paso 6 del SPEC 07.
    release() {},
    update() {},
    draw() {},
  };
}
export const CAIDA: GameDefinition = {
  width: 480,
  height: 630,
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

// Contrato que cumplen todos los juegos jugables. Un motor no conoce React ni el DOM:
// quien lo usa llama a `update` y `draw`, y escala el contexto.
export type RoundStats = {
  score: number;
  level: number;
  lives?: number; // solo en los juegos con vidas
  lines?: number; // solo en los juegos con líneas
};
export type GameEngine = {
  readonly stats: RoundStats; // es otro objeto cada vez que cambia algún valor
  readonly over: boolean; // no depende de las vidas
  press(control: string): void; // una llamada por pulsación
  release(control: string): void;
  update(dt: number): void; // dt en segundos
  draw(ctx: CanvasRenderingContext2D): void;
};
export type TouchButton = {
  control: string;
  symbol: string;
  label: string; // aria-label
  wide?: boolean; // acción principal: más ancho y magenta, como FUEGO
  split?: boolean; // deja un espacio antes, para separar una mano de la otra
};
export type GameDefinition = {
  width: number; // coordenadas internas del canvas
  height: number;
  initialStats: RoundStats;
  help: string; // controles que muestra la pantalla de inicio
  keys: Record<string, string>; // KeyboardEvent.code → control
  touch: TouchButton[];
  create(random?: () => number): GameEngine; // `random` permite repetir una partida al probar
};
const GLOW = 8;
// `shadowBlur` ignora la escala del contexto: se ajusta para que el brillo sea proporcional.
export function setGlow(ctx: CanvasRenderingContext2D, color: string) {
  ctx.shadowColor = color;
  ctx.shadowBlur = GLOW * ctx.getTransform().a;
}

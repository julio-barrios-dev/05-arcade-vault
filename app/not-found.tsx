import Link from "next/link";

export default function NotFound() {
  return (
    <div className="fade-in" style={{ textAlign: "center", padding: "96px 20px" }}>
      <h1 className="pixel neon-magenta" style={{ fontSize: 48, margin: 0 }}>404</h1>
      <p className="pixel neon-cyan" style={{ fontSize: 14, margin: "24px 0 12px" }}>
        PANTALLA NO ENCONTRADA
      </p>
      <p style={{ color: "var(--ink-faint)", margin: "0 0 32px" }}>Este juego o esta página no existe en el vault.</p>
      <Link href="/juegos" className="btn lg">
        VOLVER A LA BIBLIOTECA
      </Link>
    </div>
  );
}

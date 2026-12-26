"use client";
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="fade-in" style={{ textAlign: "center", padding: "96px 20px" }}>
      <h1
        className="pixel neon-magenta"
        style={{ fontSize: 18, lineHeight: 1.6, margin: "0 0 32px" }}
      >
        NO PUDIMOS CONECTAR CON EL VAULT.
      </h1>
      <button type="button" className="btn lg" onClick={() => retry()}>
        REINTENTAR
      </button>
    </div>
  );
}

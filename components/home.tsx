import Link from "next/link";
import { FeatureIcon, type FeatureIconKind } from "@/components/feature-icon";
import { HomeSilhouettes } from "@/components/home-silhouettes";
import { MiniCard } from "@/components/mini-card";
import { Reveal } from "@/components/reveal";
import { CreateAccountButton, StartFreeButton } from "@/components/signup-cta";
import { RECENT_SCORES, TOP_PLAYERS } from "@/lib/activity";
import type { Game, GameColor } from "@/lib/games";

const FEATURES: { icon: FeatureIconKind; title: string; desc: string; color: GameColor }[] = [
  {
    icon: "gamepad",
    title: "JUEGOS CLÁSICOS",
    desc: "Bloque Buster, Caída, Serpentina y muchos más. Los mejores arcades de todos los tiempos en un solo lugar.",
    color: "cyan",
  },
  {
    icon: "free",
    title: "100% GRATIS",
    desc: "Sin suscripciones, sin pagos ocultos. Todos los juegos disponibles de forma gratuita.",
    color: "yellow",
  },
  {
    icon: "trophy",
    title: "LADDER BOARDS",
    desc: "Compite con jugadores de todo el mundo. Escala el ranking y demuestra quién es el mejor.",
    color: "magenta",
  },
  {
    icon: "rocket",
    title: "SIEMPRE CRECIENDO",
    desc: "Agregamos nuevos juegos constantemente. Vuelve seguido, siempre habrá algo nuevo que jugar.",
    color: "green",
  },
];

const PLAN_BENEFITS = [
  "Acceso a todos los juegos",
  "Ranking global y salón de la fama",
  "Sin anuncios entre partidas",
  "Guarda tus puntuaciones",
  "Nuevos juegos cada mes",
  "Funciona en cualquier navegador",
];

const FAQ = [
  {
    question: "¿REALMENTE ES GRATIS?",
    answer:
      'Sí. Arcade Vault es un proyecto sin fines de lucro hecho por amor a los clásicos. No hay versión "premium" escondida.',
  },
  {
    question: "¿NECESITO CREAR CUENTA?",
    answer:
      "No. Puedes jugar como invitado. Si quieres guardar tu puntuación y aparecer en el ranking, regístrate en 10 segundos.",
  },
  {
    question: "¿CÓMO SOBREVIVEN SIN COBRAR?",
    answer: "Es un proyecto comunitario. Si te gusta, compártelo. Esa es toda la moneda que aceptamos.",
  },
];

export function Home({ games }: { games: Game[] }) {
  return (
    <div className="home fade-in">
      <Hero />
      <Reveal>
        <Features />
      </Reveal>
      <Reveal>
        <GamesPreview games={games} />
      </Reveal>
      <Reveal>
        <Stats gameCount={games.length} />
      </Reveal>
      <Reveal>
        <LiveActivity />
      </Reveal>
      <Reveal>
        <Pricing />
      </Reveal>
      <Reveal>
        <FinalCall />
      </Reveal>
    </div>
  );
}

function Hero() {
  return (
    <section className="home-hero">
      <HomeSilhouettes />
      <div className="home-hero-inner">
        <div className="hero-eyebrow pixel neon-yellow">
          ▸ INSERTA UNA MONEDA<span className="blink">_</span>
        </div>
        {/* Los espacios separan las líneas para los lectores de pantalla; no se ven. */}
        <h1 className="home-title">
          <span className="line-1">EL ARCADE</span>{" "}
          <span className="line-2">CLÁSICO ESTÁ</span>{" "}
          <span className="line-3">DE VUELTA</span>
        </h1>
        <p className="home-sub">
          Juega los mejores clásicos directamente en tu navegador.
          <br />
          Sin descargas. Sin costo. Solo diversión.
        </p>
        <div className="home-ctas">
          <Link href="/juegos" className="btn xl pulse">
            ▶ EXPLORAR JUEGOS
          </Link>
          <CreateAccountButton />
        </div>
        <div className="hero-scroll" aria-hidden="true">
          <span>DESLIZA</span>
          <span className="arrow">▼</span>
        </div>
      </div>
    </section>
  );
}

function SectionHead({ number, title, color }: { number: string; title: string; color: GameColor }) {
  return (
    <div className="section-head">
      <div className={`kicker pixel neon-${color}`}>{`// ${number}`}</div>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule" />
    </div>
  );
}

function Features() {
  return (
    <section className="home-section">
      <SectionHead number="01" title="¿POR QUÉ ARCADE VAULT?" color="magenta" />
      <ul className="feature-grid">
        {FEATURES.map((f, i) => (
          <li key={f.title} className={`feature-card ${f.color}`} style={{ transitionDelay: `${i * 80}ms` }}>
            <FeatureIcon kind={f.icon} />
            <h3 className="ft-title pixel">{f.title}</h3>
            <div className="ft-desc">{f.desc}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GamesPreview({ games }: { games: Game[] }) {
  return (
    <section className="home-section">
      <SectionHead number="02" title="JUEGOS DISPONIBLES AHORA" color="cyan" />
      <ul className="mini-rail">
        {games.slice(0, 6).map((game) => (
          <li key={game.id}>
            <MiniCard game={game} />
          </li>
        ))}
      </ul>
      <div style={{ textAlign: "center", marginTop: 24 }}>
        <Link href="/juegos" className="btn lg">
          VER TODOS LOS JUEGOS →
        </Link>
      </div>
    </section>
  );
}

function Stats({ gameCount }: { gameCount: number }) {
  const stats = [
    { value: gameCount, unit: "JUEGOS", note: "Y CONTANDO" },
    { value: "MILES", unit: "DE PARTIDAS", note: "JUGADAS CADA DÍA" },
    { value: "GLOBAL", unit: "RANKING", note: "COMPITE CON EL MUNDO" },
  ];

  return (
    <section className="home-stats">
      {/* La plantilla no le pone título: solo lo oyen los lectores de pantalla. */}
      <h2 className="sr-only">Estadísticas</h2>
      <ul className="stats-inner">
        {stats.map((s, i) => (
          <li key={s.unit} className="stat-block" style={{ transitionDelay: `${i * 90}ms` }}>
            <div className="stat-n neon-yellow">{s.value}</div>
            <div className="stat-u pixel">{s.unit}</div>
            <div className="stat-s">{s.note}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LiveActivity() {
  return (
    <section className="home-section">
      <SectionHead number="03" title="ACTIVIDAD EN VIVO" color="yellow" />
      <div className="activity-grid">
        <div className="activity-card">
          <div className="ac-head">
            <h3 className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</h3>
          </div>
          <ul className="ticker">
            {RECENT_SCORES.map((r, i) => (
              <li key={r.player} className="tick-row" style={{ animationDelay: `${i * 60}ms` }}>
                <span className={`tk-p neon-${r.color}`}>{r.player}</span>
                <span className="tk-mid">▸ {r.game}</span>
                <span className="tk-s">+{r.score.toLocaleString("es-ES")}</span>
                <span className="tk-t">{r.ago}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="activity-card">
          <div className="ac-head">
            <h3 className="ac-title pixel neon-magenta">▸ TOP JUGADORES · HOY</h3>
            <Link href="/salon" className="lb-link">
              VER SALÓN →
            </Link>
          </div>
          <ol className="top-list">
            {TOP_PLAYERS.map((p) => (
              <li key={p.rank} className={"top-row" + (p.rank <= 3 ? ` top${p.rank}` : "")}>
                <span className="tp-rk">#{String(p.rank).padStart(2, "0")}</span>
                <span className="tp-p">{p.player}</span>
                <span className="tp-s">{p.score.toLocaleString("es-ES")}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section className="home-section">
      <SectionHead number="04" title="PRECIOS" color="green" />
      <div className="pricing-grid">
        <div className="price-card">
          <div className="pc-label pixel">PLAN ÚNICO</div>
          <h3 className="pc-name pixel">JUGADOR VAULT</h3>
          <div className="pc-amount">
            <span className="pc-amount-n">$0</span>
            <span className="pc-amount-u">/ SIEMPRE</span>
          </div>
          <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
          <ul className="pc-list">
            {PLAN_BENEFITS.map((benefit) => (
              <li key={benefit}>{`✔ ${benefit}`}</li>
            ))}
          </ul>
          <StartFreeButton />
          <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
          <div className="pc-stamp pixel">
            FREE
            <br />
            PLAY
          </div>
        </div>

        <div className="pricing-faq">
          {FAQ.map((item) => (
            <div key={item.question} className="faq-item">
              <h3 className="faq-q pixel">{item.question}</h3>
              <div className="faq-a">{item.answer}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section className="home-final">
      <h2 className="final-title pixel">¿LISTO PARA JUGAR?</h2>
      <Link href="/juegos" className="btn xl pulse final-cta">
        INSERTAR MONEDA →
      </Link>
      <div className="final-tag">Gratis. Sin registro obligatorio. Empieza en segundos.</div>
    </section>
  );
}

import { ContactForm } from "@/components/contact-form";
import { HighlightIcon, type HighlightIconKind } from "@/components/highlight-icon";
import { Reveal } from "@/components/reveal";
import type { GameColor } from "@/lib/games";

const HIGHLIGHTS: { icon: HighlightIconKind; text: string; color: GameColor }[] = [
  { icon: "heart", text: "HECHO CON ❤️ PARA JUGADORES", color: "magenta" },
  { icon: "browser", text: "JUEGOS EN HTML — CORREN EN CUALQUIER NAVEGADOR", color: "cyan" },
  { icon: "plant", text: "PROYECTO EN CONSTANTE CRECIMIENTO", color: "green" },
];

const DIVIDER_PIXELS = 24;

export function About() {
  return (
    <div className="about fade-in">
      <Hero />
      <Reveal>
        <Divider />
      </Reveal>
      <Reveal>
        <Contact />
      </Reveal>
    </div>
  );
}

function Hero() {
  return (
    <section className="about-hero">
      <div className="kicker pixel neon-yellow">▸ ACERCA DE</div>
      <h1 className="about-title">ACERCA DE ARCADE VAULT</h1>
      <p className="about-mission">
        ARCADE VAULT nació del amor por los videojuegos clásicos. Nuestra misión es preservar y
        celebrar los arcades que definieron una generación, haciéndolos accesibles para todos, en
        cualquier lugar y sin costo.
      </p>
      <ul className="highlight-row">
        {HIGHLIGHTS.map(({ icon, text, color }, i) => (
          <li
            key={icon}
            className={"highlight " + color}
            style={{ transitionDelay: `${i * 80}ms` }}
          >
            <HighlightIcon kind={icon} />
            <div className="hl-text pixel">{text}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Divider() {
  return (
    <div className="about-divider" aria-hidden="true">
      <div className="div-bar" />
      <div className="div-pixels">
        {Array.from({ length: DIVIDER_PIXELS }, (_, i) => (
          <span key={i} style={{ animationDelay: `${i * 80}ms` }} />
        ))}
      </div>
      <div className="div-bar" />
    </div>
  );
}

function Contact() {
  return (
    <section className="about-contact">
      <div className="contact-grid">
        <div className="contact-intro">
          <div className="kicker pixel neon-cyan">▸ CONTACTO</div>
          <h2 className="contact-title">CONTÁCTANOS</h2>
          <p className="contact-sub">
            ¿Tienes alguna sugerencia, quieres proponer un juego, o simplemente quieres saludar?
            Escríbenos.
          </p>
          <ul className="contact-tips">
            <li className="tip">
              <span className="tip-led" />
              RESPUESTA EN 24-48H
            </li>
            <li className="tip">
              <span className="tip-led y" />
              SUGERENCIAS BIENVENIDAS
            </li>
            <li className="tip">
              <span className="tip-led m" />
              SIN SPAM, JAMÁS
            </li>
          </ul>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}

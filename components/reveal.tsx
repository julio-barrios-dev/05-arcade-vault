"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Muestra su contenido con una transición la primera vez que entra en pantalla. */
export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Es estado, y no una clase puesta a mano, para que se conserve al navegar y
  // volver: Next.js oculta la página y vuelve a ejecutar los efectos.
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (shown || !element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setShown(true);
      },
      { threshold: 0.12 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [shown]);

  return (
    <div ref={ref} className={"reveal" + (shown ? " in" : "")}>
      {children}
    </div>
  );
}

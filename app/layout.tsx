import type { Metadata } from "next";
import { Courier_Prime, JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import "./globals.css";

// adjustFontFallback: false evita que un Arial ajustado se cuele antes que las
// fuentes de respaldo del diseño (p. ej. en glifos como ▶ o ★).
//
// Press Start 2P es local: next/font/google descarga una variante que en Windows
// dibuja las letras hasta 1 px distintas a las de la plantilla.
const pressStart = localFont({
  src: "./fonts/press-start-2p-latin.woff2",
  variable: "--font-press-start",
  weight: "400",
  adjustFontFallback: false,
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  adjustFontFallback: false,
});

// Solo es respaldo de JetBrains Mono, por eso no se precarga.
const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  weight: ["400", "700"],
  subsets: ["latin"],
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Arcade Vault · Portal Retro",
  description: "Juega en línea y compite por la mayor cantidad de puntos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${pressStart.variable} ${jetbrainsMono.variable} ${courierPrime.variable}`}
    >
      <body>
        <div className="av-bg" />
        <div className="av-noise" />
        <div id="root">
          <Nav />
          <main className="av-main">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}

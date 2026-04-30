import MenuClient from '@/components/MenuClient'
import Link from 'next/link'

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-darker via-brand-dark to-brand-darker border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-20 flex flex-col items-center text-center gap-6">
          <span className="badge bg-brand-primary/20 text-brand-primary border border-brand-primary/30 text-sm px-4 py-1">
            🔥 Jetzt bestellen – Lieferung & Abholung
          </span>
          <h1 className="hero-title text-white">
            EHSO'S <span className="logo-accent">BURGER</span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-lg">
            Frische Burger, handgemacht mit Liebe. Bestelle online und genieße
            in unter 30 Minuten.
          </p>
          <div className="flex gap-3 flex-wrap justify-center">
            <a
              href="#menu"
              className="btn btn-primary text-base"
            >
              Jetzt bestellen
            </a>
            <Link href="/bestellung" className="btn-secondary text-base">
              Meine Bestellungen
            </Link>
          </div>
          {/* Stats */}
          <div className="flex gap-8 mt-4 text-center">
            <div>
              <p className="text-2xl font-bold text-white">~25 min</p>
              <p className="text-zinc-500 text-sm">Lieferzeit</p>
            </div>
            <div className="w-px bg-zinc-800" />
            <div>
              <p className="text-2xl font-bold text-white">€2,99</p>
              <p className="text-zinc-500 text-sm">Liefergebühr</p>
            </div>
            <div className="w-px bg-zinc-800" />
            <div>
              <p className="text-2xl font-bold text-white">Ab €25</p>
              <p className="text-zinc-500 text-sm">Gratis Lieferung</p>
            </div>
          </div>
        </div>
      </section>

      {/* Menü (client-rendered to avoid large server serialization) */}
      <MenuClient />
    </>
  )
}

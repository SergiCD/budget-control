import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Counter } from '@/ui/bencho/rolling-counter/Counter'
import { Toggle } from '@/ui/bencho/liq-toggle/Toggle'
import { GlassDock } from '@/ui/bencho/dock/GlassDock'
import { StackedBars } from '@/ui/bencho/stacked-bars/StackedBars'
import { ContextMeter } from '@/ui/bencho/context-meter/ContextMeter'
import { SlideConfirm } from '@/ui/bencho/slide-confirm/SlideConfirm'
import { ToastStack } from '@/ui/bencho/toast-stack/ToastStack'
import { LiquidGlass } from '@/ui/bencho/glass-bubble/LiquidGlass'
import '@/ui/bencho/rolling-counter/Counter.css'
import '@/ui/bencho/liq-toggle/Toggle.css'
import '@/ui/bencho/dock/GlassDock.css'
import '@/ui/bencho/stacked-bars/StackedBars.css'
import '@/ui/bencho/context-meter/ContextMeter.css'
import '@/ui/bencho/slide-confirm/SlideConfirm.css'
import '@/ui/bencho/toast-stack/ToastStack.css'
import '@/ui/bencho/glass-bubble/LiquidGlass.css'

export const Route = createFileRoute('/lab')({
  // A workbench for the vendored blocks, not part of the app: only in development.
  beforeLoad: () => {
    if (import.meta.env.PROD) throw redirect({ to: '/' })
  },
  component: Lab,
})

/**
 * A bench for the vendored Bencho blocks, rendered with our tokens before each
 * one is wired into a real screen. Content inside the blocks is still upstream's
 * demo copy; it gets replaced feature by feature.
 */
function Lab() {
  return (
    <main className="mx-auto max-w-[1200px] px-4 pt-12 pb-24 sm:px-10">
      <Link to="/" className="text-label font-medium text-muted hover:text-ink">
        ← Inicio
      </Link>
      <h1 className="mt-4 text-[clamp(32px,5vw,48px)] leading-[1.05] font-medium tracking-[-0.04em]">
        Laboratorio de bloques
      </h1>
      <p className="mt-3 max-w-[62ch] text-body leading-relaxed text-ink-2">
        Bloques gratuitos de Bencho (MIT) con nuestra paleta y tipografía. El contenido de cada bloque sigue siendo el
        de ejemplo; se sustituye al integrarlo en su pantalla.
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Bench name="Rolling counter" use="El total, al pasar de Ahora a Ideal">
          <Counter start={1284} />
        </Bench>
        <Bench name="Liquid toggle" use="El selector Ahora / Ideal">
          <Toggle />
        </Bench>
        <Bench name="Magnifying dock" use="La barra de navegación inferior">
          <GlassDock />
        </Bench>
        <Bench name="Slide to confirm" use="Cancelar una suscripción">
          <SlideConfirm />
        </Bench>
        <Bench name="Stacked bars" use="Gasto diario en el detalle de una categoría" wide>
          <StackedBars />
        </Bench>
        <Bench name="Context meter" use="Reparto del presupuesto mensual" wide>
          <ContextMeter />
        </Bench>
        <Bench name="Toast stack" use="Confirmaciones de guardado y cancelación">
          <ToastStack />
        </Bench>
        <Bench name="Glass bubble" use="Base del shader de las burbujas" wide>
          <LiquidGlass size={170} />
        </Bench>
      </div>
    </main>
  )
}

function Bench({ name, use, wide, children }: { name: string; use: string; wide?: boolean; children: ReactNode }) {
  return (
    <section
      className={`min-w-0 rounded-card bg-surface p-5 shadow-[0_1px_0_var(--color-hair)] ${wide ? 'md:col-span-2' : ''}`}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-medium tracking-[-0.01em]">{name}</h2>
        <p className="text-label font-medium text-muted">{use}</p>
      </header>
      {/* Blocks have fixed widths; on narrow screens they scroll inside the frame instead of pushing the page. */}
      <div className="mt-4 flex min-h-[260px] overflow-x-auto rounded-[16px] bg-ground p-6">
        <div className="m-auto">{children}</div>
      </div>
    </section>
  )
}

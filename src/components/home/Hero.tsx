import Link from 'next/link';
import { ArrowRight, Download, Globe, Radio } from 'lucide-react';
import JanelaDemo from './JanelaDemo';

const NUMEROS = [
  { valor: 'Full HD 60fps', rotulo: 'imagem lisa' },
  { valor: 'Sem eco', rotulo: 'som do jogo isolado' },
  { valor: '< 4 MB', rotulo: 'app leve no Windows' },
];

export default function Hero() {
  return (
    <section
      className="relative pt-24 sm:pt-32 lg:pt-32 pb-16 sm:pb-24 lg:pb-28 overflow-hidden lg:min-h-screen flex items-center bg-[#05070A]"
      aria-labelledby="hero-titulo"
    >
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute -top-28 -left-24 w-[560px] h-[560px] bg-[#37FF94]/[0.10] rounded-full blur-[140px]" />
        <div className="absolute -bottom-24 -right-24 w-[520px] h-[520px] bg-[#53A8FF]/[0.09] rounded-full blur-[140px]" />
        <div className="absolute inset-0 studio-grid" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#0B0F17]" />
      </div>

      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-[1.05fr_1.05fr] 2xl:grid-cols-[1fr_1.15fr] gap-12 lg:gap-10 xl:gap-14 items-center">
        <div className="text-center lg:text-left">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-6 rounded-full border border-[#37FF94]/30 bg-[#0D2B1F]/80 text-[#37FF94] font-mono text-[11px] font-semibold uppercase tracking-[0.18em]">
            <Radio size={13} className="animate-pulse" aria-hidden="true" />
            Sem conta · sem limite de tempo
          </span>

          <h1
            id="hero-titulo"
            className="font-display text-3xl sm:text-5xl md:text-6xl lg:text-[3.5rem] xl:text-7xl 2xl:text-[4.85rem] font-bold leading-[0.98] sm:leading-[0.95] tracking-tight text-[#F4FFF8] text-balance"
          >
            SUA TELA,
            <br />
            <span className="text-gradient">AO VIVO PRA GALERA.</span>
          </h1>

          <p className="max-w-xl mx-auto lg:mx-0 mt-6 mb-9 text-[#94A3B8] text-base sm:text-lg xl:text-xl leading-relaxed text-pretty">
            Compartilhe sua tela e converse com seus amigos sem anúncios e sem travar.{' '}
            <span className="text-[#F4FFF8] font-medium">
              Só abrir e entrar. Sem cadastro e sem limite de tempo.
            </span>
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3.5">
            <Link
              href="/call"
              className="group bg-[#37FF94] text-[#05070A] px-6 xl:px-7 py-4 sm:py-4.5 rounded-2xl font-display font-bold text-sm uppercase tracking-wider whitespace-nowrap flex items-center justify-center gap-2.5 transition-all hover:bg-[#5BFFAA] hover:shadow-[0_0_36px_rgba(55,255,148,0.38)] hover:scale-[1.02] active:scale-95"
            >
              <Globe size={18} aria-hidden="true" />
              Entrar pelo navegador
              <ArrowRight
                size={18}
                className="group-hover:translate-x-1 transition-transform"
                aria-hidden="true"
              />
            </Link>

            <Link
              href="/downloads"
              className="group border border-[#1E293B] hover:border-[#37FF94]/50 bg-[#0F1520] hover:bg-[#161F2E] px-6 xl:px-7 py-4 sm:py-4.5 rounded-2xl font-display font-bold text-sm uppercase tracking-wider whitespace-nowrap flex items-center justify-center gap-2.5 transition-all text-[#F4FFF8]"
            >
              <Download size={18} className="text-[#37FF94]" aria-hidden="true" />
              Baixar apps
            </Link>
          </div>

          <p className="mt-4 font-mono text-xs text-[#64748B]">
            Windows · Mac · Linux · Android · ou direto no navegador sem instalar nada
          </p>

          <dl className="mt-8 sm:mt-10 grid grid-cols-3 gap-3 sm:gap-6 border-t border-[#1E293B] pt-6 sm:pt-7 max-w-lg mx-auto lg:mx-0">
            {NUMEROS.map(({ valor, rotulo }) => (
              <div key={rotulo}>
                <dt className="sr-only">{rotulo}</dt>
                <dd className="font-mono text-base sm:text-xl xl:text-2xl font-bold text-[#F4FFF8] tabular-nums leading-none">
                  {valor}
                </dd>
                <p className="mt-1.5 sm:mt-2 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider sm:tracking-widest text-[#64748B]">
                  {rotulo}
                </p>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <JanelaDemo />
        </div>
      </div>
    </section>
  );
}

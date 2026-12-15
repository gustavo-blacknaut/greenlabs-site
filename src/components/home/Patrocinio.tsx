import { ArrowUpRight, Cpu, MessageCircle, Server, Shield } from 'lucide-react';
import { HOSTMINE, HOSTMINE_DISCORD } from '@/lib/links';
import { SERVIDORES_PUBLICOS } from '@/lib/servers';

const botao =
  'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-display text-xs font-bold ' +
  'uppercase tracking-widest transition-all active:scale-[0.98]';

export default function Patrocinio() {
  const publico = SERVIDORES_PUBLICOS[0];

  return (
    <section
      className="py-20 sm:py-28 lg:py-32 relative overflow-x-clip bg-[#0B0F17]"
      aria-labelledby="patrocinio-titulo"
    >
      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#05070A]/85 backdrop-blur-xl shadow-[0_28px_70px_-24px_rgba(0,0,0,0.9)]">
          <div
            className="absolute -top-24 -right-16 w-[26rem] h-[26rem] bg-[#37FF94]/[0.07] rounded-full blur-[110px] pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-24 -left-16 w-[22rem] h-[22rem] bg-[#53A8FF]/[0.06] rounded-full blur-[100px] pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-14 p-5 sm:p-10 lg:p-14 lg:items-center">
            {/* Styled Hostmine sponsor badge/card (no external image 404) */}
            <a
              href={HOSTMINE}
              target="_blank"
              rel="noreferrer sponsored"
              className="group block rounded-2xl border border-[#1E293B] hover:border-[#37FF94]/45 bg-[#0B0F17] p-6 transition-all duration-300"
            >
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-[#37FF94] block mb-4">
                Patrocinador oficial
              </span>

              <div className="flex items-center gap-4">
                <div className="grid place-items-center w-14 h-14 rounded-2xl bg-[#0D2B1F] border border-[#37FF94]/40 text-[#37FF94] shrink-0 group-hover:scale-105 transition-transform">
                  <Cpu size={26} aria-hidden="true" />
                </div>
                <div>
                  <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4FFF8] group-hover:text-[#37FF94] transition-colors block">
                    Hostmine
                  </span>
                  <span className="font-mono text-[11px] text-[#94A3B8]">
                    Infraestrutura BR
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#1E293B] flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-[#53A8FF]">
                  <Shield size={13} aria-hidden="true" />
                  Servidor BR
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[#64748B] group-hover:text-[#37FF94] transition-colors">
                  hostmine.com.br
                  <ArrowUpRight size={13} aria-hidden="true" />
                </span>
              </div>
            </a>

            <div>
              <h2
                id="patrocinio-titulo"
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#F4FFF8] text-balance"
              >
                Quem mantém o servidor que{' '}
                <span className="text-gradient">você usa de graça</span>
              </h2>

              <p className="mt-4 text-sm lg:text-base text-[#94A3B8] leading-relaxed text-pretty max-w-2xl">
                O GreenLabs roda no seu próprio servidor, mas ninguém precisa alugar uma máquina só
                para testar. O servidor público aberto na tela de entrada é mantido pela Hostmine
                para que todo mundo consiga usar de graça e sem cadastro.
              </p>

              {publico && (
                <div className="mt-5 inline-flex flex-wrap items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl border border-[#1E293B] bg-[#0B0F17] text-xs font-medium text-[#94A3B8] max-w-full">
                  <Server size={14} className="text-[#37FF94] shrink-0" aria-hidden="true" />
                  <span>Servidor público</span>
                  <span className="text-[#334155]">·</span>
                  <span className="text-[#F4FFF8] font-mono break-all">{publico.endereco}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#0D2B1F] text-[#37FF94] font-mono text-[10px] font-bold">
                    {publico.regiao}
                  </span>
                </div>
              )}

              <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <a
                  href={HOSTMINE}
                  target="_blank"
                  rel="noreferrer sponsored"
                  className={`${botao} w-full sm:w-auto bg-[#37FF94] text-[#05070A] hover:bg-[#5BFFAA] hover:shadow-[0_0_28px_rgba(55,255,148,0.3)]`}
                >
                  Conhecer a Hostmine
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <a
                  href={HOSTMINE_DISCORD}
                  target="_blank"
                  rel="noreferrer"
                  className={`${botao} w-full sm:w-auto border border-[#1E293B] bg-[#161F2E] text-[#F4FFF8] hover:border-[#37FF94]/40`}
                >
                  <MessageCircle size={15} className="text-[#53A8FF]" aria-hidden="true" />
                  Discord
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import Link from 'next/link';
import {
  ArrowRight,
  MonitorSpeaker,
  Server,
  ShieldCheck,
  Users,
  VolumeX,
  Zap,
} from 'lucide-react';
import { REPO_SERVER } from '@/lib/links';

const CARDS = [
  {
    Icone: ShieldCheck,
    tag: 'Privacidade',
    titulo: 'Sem cadastro',
    texto:
      'Não pedimos e-mail, telefone nem conta. Só escolher um apelido e entrar na hora.',
    cor: 'emerald' as const,
  },
  {
    Icone: Zap,
    tag: 'Leve de verdade',
    titulo: 'Captura por hardware',
    texto:
      'No Windows, o GreenLabs usa o codificador da placa de vídeo quando disponível. Ajuste a resolução e os FPS para o seu jogo.',
    cor: 'blue' as const,
  },
  {
    Icone: Users,
    tag: 'Todo mundo junto',
    titulo: 'Em qualquer aparelho',
    texto:
      'Windows, Mac, Linux, Android e navegador na mesma sala. Dá para assistir várias telas ao mesmo tempo.',
    cor: 'emerald' as const,
  },
];

export default function Recursos() {
  return (
    <section
      className="py-20 sm:py-28 lg:py-32 relative overflow-hidden bg-[#0B0F17]"
      aria-labelledby="recursos-titulo"
    >
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] bg-[#37FF94]/[0.04] rounded-full blur-[130px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-10 relative z-10">
        <div className="mb-12 sm:mb-16">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-[#37FF94] mb-4 block">
            Simples e direto
          </span>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h2
              id="recursos-titulo"
              className="font-display text-3xl sm:text-4xl md:text-5xl xl:text-6xl font-bold tracking-tight text-[#F4FFF8]"
            >
              Feito pra{' '}
              <span className="text-gradient">jogar junto</span>
            </h2>
            <a
              href={REPO_SERVER}
              target="_blank"
              rel="noreferrer"
              className="group font-mono text-xs font-semibold uppercase tracking-widest text-[#94A3B8] hover:text-[#37FF94] transition-colors flex items-center gap-2 shrink-0"
            >
              Criar meu próprio servidor
              <ArrowRight
                size={14}
                className="group-hover:translate-x-1 transition-transform"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* Featured Audio Isolation Card */}
          <article className="md:col-span-7 bg-[#0B0F17]/85 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between hover:border-[#37FF94]/40 transition-all duration-300 group overflow-hidden relative min-h-[300px] sm:min-h-[360px] lg:min-h-[410px] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
            <div className="relative z-10">
              <div className="flex flex-wrap items-center gap-2.5 mb-6">
                <div
                  className="p-2.5 rounded-xl bg-[#0D2B1F] border border-[#37FF94]/30 text-[#37FF94]"
                  aria-hidden="true"
                >
                  <MonitorSpeaker className="w-5 h-5" />
                </div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#37FF94]">
                  App de Windows
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#161F2E] border border-[#334155] font-mono text-[11px] text-[#53A8FF]">
                  <VolumeX size={12} aria-hidden="true" />
                  Sem eco do Discord
                </span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl xl:text-4xl font-bold text-[#F4FFF8] mb-4 group-hover:text-[#37FF94] transition-colors">
                Som do jogo sem eco do Discord
              </h3>
              <p className="text-[#94A3B8] max-w-lg text-base lg:text-lg leading-relaxed text-pretty">
                Você continua conversando normal com seus amigos enquanto quem assiste ouve só o
                som do jogo. Sem mutar nada e sem voz duplicada.
              </p>
            </div>

            <p className="mt-8 font-mono text-xs text-[#64748B] relative z-10">
              Funciona automaticamente no app de Windows. No navegador você também pode compartilhar
              o som de uma única aba isolada.
            </p>

            <div
              className="absolute -bottom-16 -right-14 opacity-[0.04] group-hover:opacity-[0.08] transition-all duration-500 pointer-events-none"
              aria-hidden="true"
            >
              <MonitorSpeaker size={280} className="text-[#37FF94]" />
            </div>
          </article>

          {/* Right column stack */}
          <div className="md:col-span-5 grid gap-4 sm:gap-5">
            <Link
              href="/call"
              className="bg-[#37FF94] rounded-3xl p-6 sm:p-8 flex flex-col justify-between group hover:-translate-y-0.5 hover:bg-[#5BFFAA] hover:shadow-[0_20px_45px_rgba(55,255,148,0.22)] transition-all duration-300"
            >
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#05070A]/70 block mb-2">
                  Sem instalar nada
                </span>
                <h3 className="font-display text-2xl font-bold text-[#05070A] mb-2">
                  Entrar agora
                </h3>
                <p className="text-[#05070A]/80 text-sm font-medium leading-relaxed">
                  Mande o link e pronto. Compartilhe tela, câmera e microfone direto do navegador.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-[#05070A] font-display font-bold text-xs uppercase tracking-widest">
                Abrir sala
                <ArrowRight
                  size={15}
                  className="group-hover:translate-x-1 transition-transform"
                  aria-hidden="true"
                />
              </span>
            </Link>

            <a
              href={REPO_SERVER}
              target="_blank"
              rel="noreferrer"
              className="bg-[#0B0F17]/85 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 flex flex-col justify-between group hover:border-[#53A8FF]/45 hover:bg-[#0F1520]/90 transition-all duration-300"
            >
              <div>
                <div
                  className="p-2.5 w-fit rounded-xl bg-[#0E223B] border border-[#53A8FF]/30 text-[#53A8FF] mb-4"
                  aria-hidden="true"
                >
                  <Server className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#F4FFF8] mb-2 group-hover:text-[#53A8FF] transition-colors">
                  Seu próprio servidor
                </h3>
                <p className="text-[#94A3B8] text-sm leading-relaxed">
                  Quer uma sala fixa 24 horas só para sua turma? Suba seu próprio servidor com senha
                  e controle total, ou use o nosso servidor gratuito.
                </p>
              </div>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mt-4 sm:mt-5">
          {CARDS.map(({ Icone, tag, titulo, texto, cor }) => (
            <article
              key={titulo}
              className="bg-[#0B0F17]/85 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 sm:p-7 hover:border-white/[0.16] hover:-translate-y-0.5 transition-all duration-300"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div
                  className={
                    cor === 'blue'
                      ? 'p-2.5 w-fit rounded-xl bg-[#0E223B] border border-[#53A8FF]/30 text-[#53A8FF]'
                      : 'p-2.5 w-fit rounded-xl bg-[#0D2B1F] border border-[#37FF94]/30 text-[#37FF94]'
                  }
                  aria-hidden="true"
                >
                  <Icone className="w-5 h-5" />
                </div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#64748B]">
                  {tag}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#F4FFF8] mb-2">{titulo}</h3>
              <p className="text-[#94A3B8] text-sm leading-relaxed">{texto}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { Globe } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import OsBanner from '@/components/downloads/OsBanner';
import CartaoDeDownload, { type Baixavel } from '@/components/downloads/CartaoDeDownload';
import {
  RELEASE_ANDROID,
  RELEASE_SERVER,
  RELEASE_WINDOWS,
  RELEASE_WINDOWS_NATIVO,
  REPO,
  REPO_MOBILE,
  REPO_SERVER,
  REPO_WINDOWS,
} from '@/lib/links';

export const metadata: Metadata = {
  title: 'Downloads',
  description:
    'Baixe o instalador do GreenLabs para Windows, Mac, Linux ou Android. De graça, sem conta e sem limite de tempo.',
};

const APPS_PRINCIPAIS: Baixavel[] = [
  {
    id: 'windows',
    plataforma: 'Windows',
    badge: 'Instalador · < 4 MB',
    titulo: 'GreenLabs para Windows',
    resumo:
      'Feito sob medida para Windows. Abre na hora, ocupa menos de 4 MB, não pesa enquanto você joga e já cria sua própria sala com link pronto.',
    detalhes: [
      'Super leve: menos de 4 MB, não derruba FPS no jogo',
      'Imagem lisa em Full HD a 60 fps com som do jogo isolado sem eco do Discord',
      'Cria sua própria sala e link de convite em um clique, sem precisar de VPS',
    ],
    href: RELEASE_WINDOWS_NATIVO,
    repo: REPO_WINDOWS,
    cta: 'Baixar instalador Windows',
    recomendado: true,
  },
  {
    id: 'mac-linux',
    plataforma: 'Mac & Linux',
    badge: 'Instalador · Desktop',
    titulo: 'GreenLabs para Mac e Linux',
    resumo:
      'O aplicativo completo para computadores Mac e Linux. Compartilhe tela ou janela, use câmera e microfone e crie suas próprias salas sem complicação.',
    detalhes: [
      'Instalador pronto para Mac e Linux',
      'Compartilhe tela inteira ou uma janela específica em Full HD 60fps',
      'Crie sua própria sala e convide os amigos com um link',
    ],
    href: RELEASE_WINDOWS,
    repo: REPO,
    cta: 'Baixar instalador Mac / Linux',
  },
];

const CELULAR_E_SERVIDOR: Baixavel[] = [
  {
    id: 'android',
    plataforma: 'Android',
    badge: 'Instalador APK · Android 8+',
    titulo: 'App Android',
    resumo:
      'Assista e compartilhe direto do celular. Ideal para acompanhar a tela dos amigos de qualquer lugar ou mostrar a tela do seu celular.',
    detalhes: [
      'Compartilha a tela do celular com a galera',
      'Assista várias telas ao mesmo tempo',
      'Entra nas mesmas salas de quem está no computador',
    ],
    href: RELEASE_ANDROID,
    repo: REPO_MOBILE,
    cta: 'Baixar instalador Android',
  },
  {
    id: 'servidor',
    plataforma: 'Servidor próprio',
    badge: 'Opcional · 24h',
    titulo: 'Servidor GreenLabs',
    resumo:
      'Para quem quer deixar uma sala fixa ligada 24 horas para a turma. Para jogar no dia a dia, o servidor gratuito ou o app de computador já resolvem.',
    detalhes: [
      'Roda em qualquer servidor Linux, Windows ou Docker',
      'Proteção por senha para salas privadas da sua turma',
      'Tudo sob seu controle, sem depender de terceiros',
    ],
    href: RELEASE_SERVER,
    repo: REPO_SERVER,
    cta: 'Baixar servidor',
  },
];

export default function Downloads() {
  return (
    <>
      <Navbar />
      <main className="relative overflow-x-clip min-h-screen pt-24 sm:pt-32 lg:pt-36 pb-20 sm:pb-24 bg-[#05070A]">
        <div
          className="absolute inset-0 -z-10 overflow-hidden pointer-events-none"
          aria-hidden="true"
        >
          <div className="absolute -top-24 -left-24 w-[480px] h-[480px] bg-[#37FF94]/[0.09] rounded-full blur-[130px]" />
          <div className="absolute bottom-16 -right-24 w-[460px] h-[460px] bg-[#53A8FF]/[0.08] rounded-full blur-[130px]" />
          <div className="absolute inset-0 studio-grid" />
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10">
          <header className="mb-10 max-w-2xl">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-[#37FF94] block mb-4">
              Downloads
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F4FFF8] text-balance">
              Baixe e{' '}
              <span className="text-gradient">chame a galera.</span>
            </h1>
            <p className="mt-4 text-[#94A3B8] text-base sm:text-lg leading-relaxed text-pretty">
              Tudo de graça, de código aberto, sem conta e sem limite de tempo. Se preferir não
              instalar nada,{' '}
              <Link href="/call" className="text-[#37FF94] hover:underline font-semibold">
                entre direto pelo navegador
              </Link>
              .
            </p>
          </header>

          <OsBanner />

          {/* Computer Installers */}
          <section aria-labelledby="computador-titulo">
            <h2
              id="computador-titulo"
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#53A8FF] mb-5"
            >
              Computador · Instaladores oficiais
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {APPS_PRINCIPAIS.map((item) => (
                <CartaoDeDownload key={item.id} item={item} />
              ))}
            </div>
          </section>

          {/* Mobile & Self-hosted Server */}
          <section aria-labelledby="celular-servidor" className="mt-14">
            <h2
              id="celular-servidor"
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#64748B] mb-5"
            >
              Celular &amp; Servidor próprio
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {CELULAR_E_SERVIDOR.map((item) => (
                <CartaoDeDownload key={item.id} item={item} />
              ))}
            </div>
          </section>

          {/* Browser CTA */}
          <section className="mt-14 rounded-3xl border border-white/[0.08] bg-[#0B0F17]/85 backdrop-blur-xl p-6 sm:p-9 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 justify-between">
              <div className="max-w-xl">
                <div className="flex items-center gap-2.5 mb-2">
                  <Globe size={18} className="text-[#37FF94]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-[#F4FFF8]">
                    Prefere não instalar nada?
                  </h2>
                </div>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Mande o link e pronto. No computador você compartilha a tela, câmera e microfone
                  direto do navegador. No celular dá para assistir e entrar com câmera. Se quiser
                  mostrar a tela do celular, use o app Android acima.
                </p>
              </div>
              <Link
                href="/call"
                className="shrink-0 bg-[#37FF94] text-[#05070A] px-6 py-4 rounded-2xl font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all hover:bg-[#5BFFAA] hover:shadow-[0_0_32px_rgba(55,255,148,0.3)] active:scale-95 whitespace-nowrap"
              >
                <Globe size={16} aria-hidden="true" />
                Entrar pelo navegador
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

import Image from 'next/image';
import Link from 'next/link';
import { HOSTMINE, REPO, REPO_MOBILE, REPO_SERVER, REPO_WINDOWS } from '@/lib/links';

type FooterLink = {
  nome: string;
  href: string;
  externo?: boolean;
};

const COLUNAS: Array<{ titulo: string; itens: FooterLink[] }> = [
  {
    titulo: 'Produto',
    itens: [
      { nome: 'Todas as versões', href: '/downloads' },
      { nome: 'Entrar pelo navegador', href: '/call' },
    ],
  },
  {
    titulo: 'Código aberto',
    itens: [
      { nome: 'App Windows', href: REPO_WINDOWS, externo: true },
      { nome: 'App Mac & Linux', href: REPO, externo: true },
      { nome: 'App Android', href: REPO_MOBILE, externo: true },
      { nome: 'Servidor próprio', href: REPO_SERVER, externo: true },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-[#1E293B] bg-[#05070A]">
      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-10 py-12 sm:py-14 lg:py-20 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10">
        <div className="sm:col-span-2">
          <Link href="/" className="flex items-center gap-3 mb-4 w-fit group">
            <Image
              src="/images/logo-96.png"
              alt="GreenLabs"
              width={32}
              height={32}
              className="object-contain transition-transform group-hover:scale-105"
            />
            <span className="font-display font-bold tracking-tight text-base text-[#F4FFF8]">
              GreenLabs
            </span>
          </Link>
          <p className="text-[#94A3B8] text-sm max-w-xs leading-relaxed">
            Compartilhe sua tela e converse com amigos. Sem conta, de graça e de código aberto.
          </p>
        </div>

        {COLUNAS.map((coluna) => (
          <div key={coluna.titulo}>
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#37FF94] mb-4">
              {coluna.titulo}
            </h2>
            <ul className="flex flex-col gap-2.5">
              {coluna.itens.map((item) => (
                <li key={item.nome}>
                  {item.externo ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-[#94A3B8] hover:text-[#37FF94] transition-colors font-medium"
                    >
                      {item.nome}
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className="text-sm text-[#94A3B8] hover:text-[#37FF94] transition-colors font-medium"
                    >
                      {item.nome}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-[#1E293B]">
        <div className="mx-auto w-full max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-[#64748B] font-medium">
            GreenLabs · um projeto{' '}
            <a
              href="https://greencodes.com.br"
              target="_blank"
              rel="noreferrer"
              className="text-[#94A3B8] hover:text-[#37FF94] transition-colors"
            >
              GreenCodes
            </a>
          </p>
          <p className="text-xs text-[#64748B] font-medium text-center sm:text-right">
            Servidor público BR por{' '}
            <a
              href={HOSTMINE}
              target="_blank"
              rel="noreferrer sponsored"
              className="text-[#94A3B8] hover:text-[#37FF94] transition-colors"
            >
              Hostmine
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

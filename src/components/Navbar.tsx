'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Globe, Menu, X } from 'lucide-react';
import { REPO, REPO_SERVER } from '@/lib/links';
import { cn } from '@/lib/utils';

type MenuItem = {
  nome: string;
  href: string;
  externo?: boolean;
};

const MENU: MenuItem[] = [
  { nome: 'Início', href: '/' },
  { nome: 'Baixar', href: '/downloads' },
  { nome: 'Hospedar', href: REPO_SERVER, externo: true },
  { nome: 'GitHub', href: REPO, externo: true },
];

export default function Navbar() {
  const [aberto, setAberto] = useState(false);
  const [rolado, setRolado] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const aoRolar = () => setRolado(window.scrollY > 20);
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => window.removeEventListener('scroll', aoRolar);
  }, []);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [aberto]);

  return (
    <>
      {aberto && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] md:hidden"
          onClick={() => setAberto(false)}
          aria-hidden="true"
        />
      )}
      <div className="fixed w-full top-0 z-50 px-3 sm:px-6 py-3 sm:py-4 flex justify-center pointer-events-none">
        <nav
          aria-label="Navegação principal"
          className={cn(
            'relative pointer-events-auto transition-all duration-300 flex items-center justify-between gap-3',
            rolado || aberto
              ? 'w-full max-w-4xl bg-[#05070A]/85 backdrop-blur-xl border border-white/[0.08] px-3.5 sm:px-5 py-2.5 rounded-2xl shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)]'
              : 'w-full max-w-7xl 2xl:max-w-[88rem] bg-[#05070A]/85 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none border border-white/[0.08] md:border-transparent px-3.5 sm:px-4 lg:px-10 py-2.5 sm:py-3 rounded-2xl md:rounded-none shadow-[0_12px_36px_-14px_rgba(0,0,0,0.8)] md:shadow-none'
          )}
        >
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group cursor-pointer shrink-0 whitespace-nowrap">
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-300 group-hover:scale-105 shrink-0">
              <Image
                src="/images/logo-192.png"
                alt="GreenLabs"
                fill
                sizes="36px"
                className="object-contain"
                priority
              />
            </div>
            <span className="font-display font-bold tracking-tight text-base sm:text-lg text-[#F4FFF8] whitespace-nowrap">
              GreenLabs
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-5 lg:gap-7 shrink-0">
            {MENU.map((item) => {
              const ativo = !item.externo && pathname === item.href;
              if (item.externo) {
                return (
                  <a
                    key={item.nome}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-semibold uppercase tracking-widest text-[#94A3B8] hover:text-[#37FF94] transition-colors"
                  >
                    {item.nome}
                    <ArrowUpRight size={12} className="opacity-60 shrink-0" aria-hidden="true" />
                  </a>
                );
              }
              return (
                <Link
                  key={item.nome}
                  href={item.href}
                  className={cn(
                    'whitespace-nowrap shrink-0 text-xs font-semibold uppercase tracking-widest transition-colors',
                    ativo ? 'text-[#37FF94]' : 'text-[#94A3B8] hover:text-[#F4FFF8]'
                  )}
                >
                  {item.nome}
                </Link>
              );
            })}

            <Link
              href="/call"
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 px-3.5 lg:px-4 py-2 rounded-xl bg-[#37FF94] text-[#05070A] font-display font-bold text-xs uppercase tracking-wider transition-all hover:bg-[#5BFFAA] hover:shadow-[0_0_24px_rgba(55,255,148,0.38)] active:scale-95"
            >
              <Globe size={14} className="shrink-0" aria-hidden="true" />
              Abrir sala
            </Link>
          </div>

          <button
            type="button"
            className="md:hidden grid place-items-center w-11 h-11 -mr-1 rounded-xl text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-white/[0.06] transition-colors shrink-0"
            onClick={() => setAberto((v) => !v)}
            aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={aberto}
            aria-controls="gl-mobile-menu"
          >
            {aberto ? <X size={22} /> : <Menu size={22} />}
          </button>

          {aberto && (
            <div
              id="gl-mobile-menu"
              className="absolute top-full left-0 right-0 mt-2 md:hidden bg-[#0B0F17]/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-3 flex flex-col gap-1 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.95)]"
            >
              {MENU.map((item) =>
                item.externo ? (
                  <a
                    key={item.nome}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setAberto(false)}
                    className="flex items-center justify-between min-h-[44px] px-4 py-3 rounded-xl text-sm font-semibold uppercase tracking-wider text-[#94A3B8] hover:text-[#37FF94] hover:bg-[#161F2E] transition-colors"
                  >
                    {item.nome}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    key={item.nome}
                    href={item.href}
                    onClick={() => setAberto(false)}
                    className={cn(
                      'flex items-center min-h-[44px] px-4 py-3 rounded-xl text-sm font-semibold uppercase tracking-wider transition-colors',
                      pathname === item.href
                        ? 'text-[#37FF94] bg-[#0D2B1F]/60'
                        : 'text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E]'
                    )}
                  >
                    {item.nome}
                  </Link>
                )
              )}
              <Link
                href="/call"
                onClick={() => setAberto(false)}
                className="mt-1 flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-xl bg-[#37FF94] text-[#05070A] font-display font-bold text-sm uppercase tracking-wider"
              >
                <Globe size={15} aria-hidden="true" />
                Entrar pelo navegador
              </Link>
            </div>
          )}
        </nav>
      </div>
    </>
  );
}

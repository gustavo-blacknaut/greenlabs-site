'use client';

import { useSyncExternalStore } from 'react';
import { ArrowDownRight, Download, Sparkles } from 'lucide-react';
import {
  RELEASE_ANDROID,
  RELEASE_WINDOWS,
  RELEASE_WINDOWS_NATIVO,
} from '@/lib/links';

type PlataformaDetectada = {
  id: 'windows' | 'linux' | 'android' | 'mac' | null;
  nome: string;
  sugestao: string;
  especificacao: string;
  href: string;
  ancora: string;
};

const semInscricao = () => () => {};
const noServidor = (): PlataformaDetectada => ({
  id: null,
  nome: '',
  sugestao: '',
  especificacao: '',
  href: '',
  ancora: '',
});

let cachePlataforma: PlataformaDetectada | null = null;

function detectarPlataforma(): PlataformaDetectada {
  if (cachePlataforma) return cachePlataforma;
  if (typeof navigator === 'undefined') return noServidor();

  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) {
    cachePlataforma = {
      id: 'android',
      nome: 'Android',
      sugestao: 'Instalador para Android',
      especificacao: 'Assista e compartilhe a tela do celular · Android 8+',
      href: RELEASE_ANDROID,
      ancora: '#android',
    };
  } else if (ua.includes('windows')) {
    cachePlataforma = {
      id: 'windows',
      nome: 'Windows',
      sugestao: 'Instalador para Windows x64',
      especificacao: 'Full HD 60fps · som do jogo sem eco · cria sua própria sala',
      href: RELEASE_WINDOWS_NATIVO,
      ancora: '#windows',
    };
  } else if (ua.includes('mac') || ua.includes('linux')) {
    const ehMac = ua.includes('mac');
    cachePlataforma = {
      id: ehMac ? 'mac' : 'linux',
      nome: ehMac ? 'Mac' : 'Linux',
      sugestao: ehMac ? 'GreenLabs no navegador' : 'Instalador para Linux',
      especificacao: 'Full HD 60fps · tela, câmera, microfone e sala própria',
      href: ehMac ? '/call' : RELEASE_WINDOWS,
      ancora: '#mac-linux',
    };
  } else {
    cachePlataforma = noServidor();
  }
  return cachePlataforma;
}

export default function OsBanner() {
  const os = useSyncExternalStore(semInscricao, detectarPlataforma, noServidor);

  if (!os.id) return null;

  return (
    <div className="mb-10 rounded-2xl border border-[#37FF94]/35 bg-[#0D2B1F]/65 backdrop-blur-xl p-4.5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_20px_50px_-20px_rgba(55,255,148,0.18)]">
      <div className="flex items-start gap-3.5 min-w-0">
        <span
          className="grid place-items-center w-10 h-10 rounded-xl bg-[#37FF94]/15 border border-[#37FF94]/40 text-[#37FF94] shrink-0"
          aria-hidden="true"
        >
          <Sparkles size={18} />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#37FF94]">
            ★ Recomendado para seu {os.nome}
          </p>
          <p className="font-display text-base sm:text-lg font-bold text-[#F4FFF8] mt-0.5 break-words">
            {os.sugestao}
          </p>
          <p className="font-mono text-xs text-[#94A3B8] mt-0.5 break-words">{os.especificacao}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 shrink-0">
        <a
          href={os.ancora}
          className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl border border-[#37FF94]/30 bg-[#05070A]/60 text-[#F4FFF8] hover:border-[#37FF94] text-xs font-semibold transition-colors whitespace-nowrap"
        >
          Ver detalhes
          <ArrowDownRight size={14} className="shrink-0" aria-hidden="true" />
        </a>
        <a
          href={os.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 rounded-xl bg-[#37FF94] text-[#05070A] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#5BFFAA] transition-all whitespace-nowrap"
        >
          <Download size={15} className="shrink-0" aria-hidden="true" />
          {os.id === 'mac' ? 'Abrir no navegador' : 'Baixar agora'}
        </a>
      </div>
    </div>
  );
}

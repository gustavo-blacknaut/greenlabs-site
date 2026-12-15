'use client';

import { useState } from 'react';
import {
  Camera,
  Mic,
  MonitorUp,
  PhoneOff,
  ShieldCheck,
  Users,
  VolumeX,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type StreamDemo = {
  id: string;
  dono: string;
  titulo: string;
  qualidade: string;
  detalhe: string;
  accent: string;
};

const STREAMS_DEMO: StreamDemo[] = [
  {
    id: 'tela',
    dono: 'Você',
    titulo: 'Tela · Elden Ring',
    qualidade: 'Full HD 60fps',
    detalhe: 'Imagem lisa · Som do jogo sem eco',
    accent: 'from-[#37FF94]/20 via-[#0F1520] to-[#0B0F17]',
  },
  {
    id: 'rafa',
    dono: 'Rafa',
    titulo: 'Tela · VS Code',
    qualidade: 'Full HD',
    detalhe: 'Texto nítido · Sem atraso',
    accent: 'from-[#53A8FF]/20 via-[#0F1520] to-[#0B0F17]',
  },
];

const PARTICIPANTES = [
  { nome: 'Você', iniciais: 'VC', streamId: 'tela', aoVivo: true },
  { nome: 'Rafa', iniciais: 'RF', streamId: 'rafa', aoVivo: true },
  { nome: 'Bia', iniciais: 'BI', streamId: null, aoVivo: false },
];

export default function JanelaDemo() {
  const [ativoId, setAtivoId] = useState<string>('tela');
  const atual = STREAMS_DEMO.find((s) => s.id === ativoId) ?? STREAMS_DEMO[0];

  return (
    <div className="relative w-full">
      <div
        className="absolute -inset-8 bg-[radial-gradient(circle_at_40%_40%,rgba(55,255,148,0.14),transparent_65%),radial-gradient(circle_at_80%_70%,rgba(83,168,255,0.12),transparent_60%)] blur-2xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative rounded-2xl border border-[#1E293B] bg-[#0B0F17]/95 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl overflow-hidden">
        {/* Top studio bar */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-[#1E293B] bg-[#0F1520]">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FF4D5A]/75 shrink-0" />
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400/75 shrink-0" />
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#37FF94]/75 shrink-0" />
            <span className="ml-1.5 sm:ml-2 font-mono text-[10px] sm:text-[11px] font-medium text-[#94A3B8] truncate">
              sala-do-fds
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md bg-[#0E223B] border border-[#53A8FF]/35 text-[#53A8FF] font-mono text-[10px] font-bold tracking-wider">
              BR
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md bg-[#0D2B1F] border border-[#37FF94]/35 text-[#37FF94] font-mono text-[10px] font-bold tabular-nums">
              14ms
            </span>
          </div>
        </div>

        {/* Stage */}
        <div
          className={cn(
            'relative min-h-[220px] sm:min-h-0 sm:aspect-video bg-gradient-to-br transition-all duration-500 overflow-hidden',
            atual.accent
          )}
        >
          <div
            className="absolute inset-0 bg-[linear-gradient(rgba(55,255,148,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(55,255,148,0.04)_1px,transparent_1px)] bg-[size:32px_32px]"
            aria-hidden="true"
          />

          {/* Top-left live badge & multi-stream indicator */}
          <div className="absolute top-2.5 sm:top-3.5 left-2.5 sm:left-3.5 right-2.5 sm:right-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-[#2D1218]/90 border border-[#FF4D5A]/40 px-2 sm:px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F4FFF8] backdrop-blur-md">
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex w-full h-full rounded-full bg-[#FF4D5A] opacity-70 animate-ping" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-[#FF4D5A]" />
              </span>
              AO VIVO · {atual.qualidade}
            </span>

            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0B0F17]/85 border border-[#1E293B] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#53A8FF] backdrop-blur-md">
              2 telas abertas
            </span>
          </div>

          {/* Audio isolation badge */}
          <div className="absolute top-3.5 right-3.5 hidden sm:flex items-center gap-1.5 rounded-lg bg-[#0D2B1F]/90 border border-[#37FF94]/35 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#37FF94] backdrop-blur-md">
            <VolumeX size={12} aria-hidden="true" />
            Sem eco do Discord
          </div>

          {/* Center visual */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 sm:px-6 pb-8 sm:pb-0 text-center">
            <div className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[#05070A]/75 border border-[#1E293B] backdrop-blur-md max-w-full">
              <p className="font-display font-bold text-sm sm:text-base text-[#F4FFF8]">
                {atual.titulo}
              </p>
              <p className="mt-0.5 sm:mt-1 font-mono text-[10px] sm:text-[11px] text-[#94A3B8]">
                {atual.detalhe}
              </p>
            </div>
          </div>

          {/* Bottom stream info + clickable participant thumbnails */}
          <div className="absolute inset-x-2.5 sm:inset-x-3.5 bottom-2.5 sm:bottom-3.5 flex items-end justify-between gap-2">
            <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg bg-[#05070A]/80 border border-[#1E293B] font-mono text-[9px] sm:text-[10px] text-[#94A3B8] backdrop-blur-md shrink-0">
              <ShieldCheck size={11} className="text-[#37FF94]" aria-hidden="true" />
              Privado e criptografado
            </span>

            <div className="flex gap-1.5 sm:gap-2">
              {PARTICIPANTES.map(({ nome, iniciais, streamId, aoVivo }) => {
                const selecionado = streamId === ativoId;
                return (
                  <button
                    key={nome}
                    type="button"
                    onClick={() => streamId && setAtivoId(streamId)}
                    disabled={!streamId}
                    title={streamId ? `Ver transmissão de ${nome}` : `${nome} assistindo`}
                    className={cn(
                      'w-13 sm:w-16 h-10 sm:h-12 rounded-xl border flex flex-col items-center justify-center gap-0.5 backdrop-blur-md transition-all',
                      selecionado
                        ? 'bg-[#0D2B1F]/90 border-[#37FF94] text-[#37FF94] shadow-[0_0_16px_rgba(55,255,148,0.2)]'
                        : streamId
                          ? 'bg-[#0F1520]/85 border-[#334155] text-[#F4FFF8] hover:border-[#53A8FF] cursor-pointer'
                          : 'bg-[#0B0F17]/75 border-[#1E293B] text-[#64748B] cursor-default'
                    )}
                  >
                    <span className="font-mono text-[9px] sm:text-[10px] font-bold">{iniciais}</span>
                    <span className="text-[8px] sm:text-[9px] font-semibold flex items-center gap-1">
                      {aoVivo && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#37FF94]" />
                      )}
                      {nome}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom studio control bar */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-t border-[#1E293B] bg-[#0B0F17]">
          <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] text-[#64748B]">
            Clique em Você ou Rafa para alternar a tela
          </span>

          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 mx-auto sm:mx-0">
            <span className="inline-flex items-center gap-1 sm:gap-1.5 rounded-xl bg-[#37FF94] text-[#05070A] px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider">
              <MonitorUp size={12} aria-hidden="true" />
              Tela
            </span>
            <span className="inline-flex items-center gap-1 sm:gap-1.5 rounded-xl bg-[#161F2E] text-[#94A3B8] border border-[#1E293B] px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider">
              <Camera size={12} aria-hidden="true" />
              Câmera
            </span>
            <span className="inline-flex items-center gap-1 sm:gap-1.5 rounded-xl bg-[#161F2E] text-[#94A3B8] border border-[#1E293B] px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider">
              <Mic size={12} aria-hidden="true" />
              Mic
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#161F2E] text-[#F4FFF8] border border-[#1E293B] px-2 sm:px-2.5 py-1.5 font-mono text-[10px] sm:text-[11px] font-bold">
              <Users size={12} className="text-[#53A8FF]" aria-hidden="true" />3
            </span>
            <span className="inline-flex items-center rounded-xl bg-[#2D1218] border border-[#FF4D5A]/35 px-2 sm:px-2.5 py-1.5 text-[#FF4D5A]">
              <PhoneOff size={12} aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

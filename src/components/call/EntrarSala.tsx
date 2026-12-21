'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  WifiOff,
  X,
} from 'lucide-react';
import { checarMixedContent, normalizarServidor } from '@/lib/webrtc';
import { PONTE_PUBLICA, SERVIDORES_PUBLICOS, montarPelaPonte } from '@/lib/servers';
import {
  carregarPreferencias,
  carregarServidoresRecentes,
  esquecerServidor,
} from '@/lib/storage';
import type { PedidoDeSenha } from '@/lib/useCall';
import { cn } from '@/lib/utils';

type Props = {
  conectando: boolean;
  erro: string;
  precisaDeSenha: PedidoDeSenha | null;
  temTela: boolean;
  onFecharPedidoSenha: () => void;
  onEntrar: (dados: { nome: string; servidor: string; sala: string; senha?: string }) => void;
};

type HealthState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'ok'; ms: number; detalhe?: string }
  | { status: 'fail'; motivo: string };

const campo =
  'w-full px-4 py-3 rounded-xl bg-[#0B0F17] border border-[#1E293B] text-[#F4FFF8] ' +
  'placeholder:text-[#64748B] font-medium outline-none transition-colors ' +
  'focus:border-[#37FF94]/60 focus:bg-[#0D2B1F]/25';

const rotulo =
  'block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-2';

function derivarHttpBase(wsUrl: string): string | null {
  try {
    const httpUrl = wsUrl.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://');
    const parsed = new URL(httpUrl);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
}

export default function EntrarSala({
  conectando,
  erro,
  precisaDeSenha,
  temTela,
  onFecharPedidoSenha,
  onEntrar,
}: Props) {
  const [nome, setNome] = useState('');
  const [servidor, setServidor] = useState('');
  const [sala, setSala] = useState('call1');
  const [criarComSenha, setCriarComSenha] = useState(false);
  const [senhaNova, setSenhaNova] = useState('');
  const [mostrarSenhaNova, setMostrarSenhaNova] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const pedindoSenha = Boolean(precisaDeSenha);

  useEffect(() => {
    const modal = dialogo.current;
    if (!pedindoSenha || !modal) return;
    modal.showModal();
    return () => modal.close();
  }, [pedindoSenha]);

  const [senhaModal, setSenhaModal] = useState('');
  const [mostrarSenhaModal, setMostrarSenhaModal] = useState(false);
  const [recentes, setRecentes] = useState<string[]>([]);
  const [health, setHealth] = useState<HealthState>({ status: 'idle' });

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const prefs = carregarPreferencias();
    setNome(prefs.nome);
    setRecentes(carregarServidoresRecentes());

    const url = new URLSearchParams(window.location.search);
    const servidorDoConvite = url.get('servidor');
    const salaDoConvite = url.get('sala');

    setServidor(servidorDoConvite || prefs.servidor);
    setSala(salaDoConvite || prefs.sala || 'call1');
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const normalizado = normalizarServidor(servidor);
  const avisoMisto = normalizado ? checarMixedContent(normalizado) : null;

  const pelaPonte = montarPelaPonte(servidor);
  const ofereceRota =
    !!erro &&
    !conectando &&
    !!pelaPonte &&
    normalizado.startsWith('wss://') &&
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:';
  const podeEntrar = nome.trim().length > 0 && servidor.trim().length > 0 && !conectando;

  const testarServidor = async () => {
    if (!normalizado) return;
    const base = derivarHttpBase(normalizado);
    if (!base) {
      setHealth({ status: 'fail', motivo: 'Endereço inválido' });
      return;
    }

    setHealth({ status: 'checking' });

    const tentarHttp = async (path: string) => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 2500);
      const inicio = performance.now();
      try {
        const res = await fetch(`${base}${path}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        const ms = Math.max(1, Math.round(performance.now() - inicio));
        let detalhe: string | undefined;
        try {
          const text = await res.text();
          if (text.trim().startsWith('{')) {
            const json = JSON.parse(text) as Record<string, unknown>;
            const partes: string[] = [];
            if (typeof json.rooms === 'number') partes.push(`${json.rooms} salas`);
            if (partes.length) detalhe = partes.join(' · ');
          }
        } catch {}
        return { ok: res.ok || res.status < 500, ms, detalhe };
      } finally {
        window.clearTimeout(timer);
      }
    };

    const tentarWebSocket = () =>
      new Promise<{ ok: boolean; ms: number }>((resolve) => {
        const inicio = performance.now();
        let concluido = false;
        let ws: WebSocket;
        try {
          ws = new WebSocket(normalizado);
        } catch {
          resolve({ ok: false, ms: 0 });
          return;
        }
        const finalizar = (ok: boolean) => {
          if (concluido) return;
          concluido = true;
          window.clearTimeout(timer);
          const ms = Math.max(1, Math.round(performance.now() - inicio));
          try {
            if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
              ws.close(1000, 'ping');
            }
          } catch {}
          resolve({ ok, ms });
        };
        const timer = window.setTimeout(() => finalizar(false), 4500);
        ws.onopen = () => finalizar(true);
        ws.onerror = () => finalizar(false);
        ws.onclose = () => finalizar(false);
      });

    try {
      const stats = await tentarHttp('/stats');
      if (stats.ok) {
        setHealth({ status: 'ok', ms: stats.ms, detalhe: stats.detalhe });
        return;
      }
    } catch {
      // Fallback para medição direta via WebSocket.
    }

    const wsProbe = await tentarWebSocket();
    if (wsProbe.ok) {
      setHealth({ status: 'ok', ms: wsProbe.ms, detalhe: 'Online' });
      return;
    }

    setHealth({
      status: 'fail',
      motivo: 'Servidor inacessível ou offline',
    });
  };

  const enviarModalSenha = () => {
    if (!senhaModal.trim() || conectando) return;
    onEntrar({
      nome: nome.trim(),
      servidor: servidor.trim(),
      sala: sala.trim() || 'call1',
      senha: senhaModal.trim(),
    });
  };

  return (
    <div className="min-h-dvh flex items-center justify-center px-3.5 sm:px-4 py-8 sm:py-10 relative overflow-x-clip bg-[#05070A]">
      <div
        className="absolute inset-0 -z-10 overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <div className="absolute -top-24 -left-24 w-[480px] h-[480px] bg-[#37FF94]/[0.09] rounded-full blur-[130px]" />
        <div className="absolute -bottom-24 -right-24 w-[460px] h-[460px] bg-[#53A8FF]/[0.08] rounded-full blur-[130px]" />
        <div className="absolute inset-0 studio-grid" />
      </div>

      <form
        className="w-full max-w-md bg-[#0B0F17]/85 border border-white/[0.08] backdrop-blur-xl rounded-3xl p-5 sm:p-8 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (podeEntrar) {
            setSenhaModal('');
            onEntrar({
              nome: nome.trim(),
              servidor: servidor.trim(),
              sala: sala.trim() || 'call1',
              senha: criarComSenha && senhaNova.trim() ? senhaNova.trim() : undefined,
            });
          }
        }}
      >
        <div className="flex flex-col items-center text-center mb-7">
          <Image
            src="/images/logo-192.png"
            alt="GreenLabs"
            width={52}
            height={52}
            className="object-contain mb-3.5"
            priority
          />
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F4FFF8]">
            Entrar numa sala
          </h1>
          <p className="text-[#94A3B8] text-sm mt-1.5 leading-relaxed">
            Sem cadastro. Escolha um apelido e entre na sala.
          </p>
        </div>

        {erro && (
          <div
            role="alert"
            className="mb-5 px-4 py-3 rounded-xl border border-[#FF4D5A]/40 bg-[#2D1218] text-[#FF4D5A] text-sm leading-relaxed font-medium"
          >
            {erro}
          </div>
        )}

        {ofereceRota && (
          <div className="mb-5 px-4 py-3.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.08]">
            <p className="text-amber-300 text-sm font-bold mb-2">
              Esse servidor não tem conexão segura (HTTPS). Duas saídas:
            </p>
            <p className="text-[#94A3B8] text-xs leading-relaxed mb-3">
              <strong className="text-[#F4FFF8]">Se o servidor é seu</strong>, rode com{' '}
              <code className="px-1.5 py-0.5 rounded bg-[#161F2E] text-[#37FF94]">--tunnel</code>{' '}
              para gerar um endereço seguro pronto.
            </p>
            <p className="text-[#94A3B8] text-xs leading-relaxed mb-3">
              <strong className="text-[#F4FFF8]">Ou use a ponte pública</strong> para conectar pelo
              navegador.{' '}
              <span className="text-amber-300/90">
                Ela só ajuda a conectar a sala e não vê sua imagem nem seu som.
              </span>
            </p>
            <button
              type="button"
              onClick={() => {
                setServidor(pelaPonte!);
                setHealth({ status: 'idle' });
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-200 font-mono text-xs font-bold uppercase tracking-wider hover:bg-amber-500/25 transition-colors"
            >
              Usar a ponte de {PONTE_PUBLICA}
            </button>
          </div>
        )}

        {avisoMisto && (
          <p className="mb-5 px-4 py-3 rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-300 text-sm leading-relaxed">
            {avisoMisto}
          </p>
        )}

        <div className="mb-4">
          <label htmlFor="gl-nome" className={rotulo}>
            Seu apelido
          </label>
          <input
            id="gl-nome"
            className={campo}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Como os outros vão te ver"
            maxLength={40}
            autoComplete="nickname"
          />
        </div>

        <div className="mb-3">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="gl-servidor" className={cn(rotulo, 'mb-0')}>
              Servidor
            </label>
            {normalizado && (
              <button
                type="button"
                onClick={testarServidor}
                disabled={health.status === 'checking'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#1E293B] bg-[#161F2E] hover:border-[#53A8FF]/50 text-[#53A8FF] font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
              >
                {health.status === 'checking' ? (
                  <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Activity size={11} aria-hidden="true" />
                )}
                Testar ping
              </button>
            )}
          </div>

          <input
            id="gl-servidor"
            className={cn(campo, 'font-mono text-sm')}
            value={servidor}
            onChange={(e) => {
              setServidor(e.target.value);
              setHealth({ status: 'idle' });
            }}
            placeholder="exemplo.com:25640"
            autoComplete="url"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
          />

          {normalizado && (
            <div role="status" className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] text-[#64748B] break-all">
                Conecta em <span className="text-[#94A3B8]">{normalizado}</span>
              </p>

              {health.status === 'ok' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0D2B1F] border border-[#37FF94]/35 text-[#37FF94] font-mono text-[10px] font-bold">
                  <CheckCircle2 size={11} aria-hidden="true" />
                  {health.ms}ms{health.detalhe ? ` · ${health.detalhe}` : ''}
                </span>
              )}
              {health.status === 'fail' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2D1218] border border-[#FF4D5A]/35 text-[#FF4D5A] font-mono text-[10px] font-semibold">
                  <WifiOff size={11} aria-hidden="true" />
                  {health.motivo}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-xs text-[#64748B] font-semibold">Sem servidor?</span>
          {SERVIDORES_PUBLICOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setServidor(s.endereco);
                setHealth({ status: 'idle' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#37FF94]/35 bg-[#0D2B1F] text-[#37FF94] text-xs font-semibold hover:bg-[#37FF94]/20 transition-colors"
            >
              <span className="px-1.5 py-0.5 rounded bg-[#37FF94]/20 font-mono text-[10px] font-bold">
                {s.regiao}
              </span>
              {s.nome}
            </button>
          ))}
        </div>

        {recentes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {recentes.map((endereco) => (
              <button
                key={endereco}
                type="button"
                onClick={() => {
                  setServidor(endereco);
                  setHealth({ status: 'idle' });
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setRecentes(esquecerServidor(endereco));
                }}
                title="Clique para usar · botão direito para remover"
                className="px-2.5 py-1 rounded-lg border border-[#1E293B] bg-[#0B0F17] text-[#94A3B8] font-mono text-[11px] hover:text-[#F4FFF8] hover:border-[#37FF94]/40 transition-colors max-w-full truncate"
              >
                {endereco}
              </button>
            ))}
          </div>
        )}

        <div className="mb-4">
          <label htmlFor="gl-sala" className={rotulo}>
            Sala
          </label>
          <input
            id="gl-sala"
            className={cn(campo, 'font-mono text-sm')}
            value={sala}
            onChange={(e) => setSala(e.target.value)}
            placeholder="call1"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>

        {/* Optional collapsed toggle for creating a password-protected room */}
        <div className="mb-6">
          {!criarComSenha ? (
            <button
              type="button"
              onClick={() => setCriarComSenha(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#94A3B8] transition-colors"
            >
              <Lock size={12} aria-hidden="true" />
              Criar sala com senha
            </button>
          ) : (
            <div className="rounded-2xl border border-[#1E293B] bg-[#05070A]/60 p-3.5">
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="gl-senha-nova" className={cn(rotulo, 'mb-0')}>
                  Definir senha da sala
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCriarComSenha(false);
                    setSenhaNova('');
                  }}
                  className="text-[11px] font-medium text-[#64748B] hover:text-[#F4FFF8] transition-colors"
                >
                  Remover
                </button>
              </div>
              <div className="relative">
                <Lock
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="gl-senha-nova"
                  type={mostrarSenhaNova ? 'text' : 'password'}
                  className={cn(campo, 'pl-10 pr-11')}
                  value={senhaNova}
                  onChange={(e) => setSenhaNova(e.target.value)}
                  placeholder="Digite uma senha"
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenhaNova((v) => !v)}
                  aria-label={mostrarSenhaNova ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#64748B] hover:text-[#F4FFF8] transition-colors"
                >
                  {mostrarSenhaNova ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!podeEntrar}
          className="w-full min-h-[52px] rounded-2xl bg-[#37FF94] text-[#05070A] font-display font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all hover:bg-[#5BFFAA] hover:shadow-[0_0_32px_rgba(55,255,148,0.35)] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none"
        >
          {conectando ? (
            <>
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              Conectando…
            </>
          ) : (
            <>
              <LogIn size={17} aria-hidden="true" />
              Entrar na sala
            </>
          )}
        </button>

        {!temTela && (
          <p className="mt-5 text-xs text-[#64748B] leading-relaxed">
            Pelo navegador do celular não dá para compartilhar a tela, mas você assiste normal e
            pode entrar com câmera e microfone.
          </p>
        )}

        <Link
          href="/"
          className="mt-6 flex items-center justify-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#64748B] hover:text-[#F4FFF8] transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Voltar ao início
        </Link>
      </form>

      {/* On-demand Password Prompt Modal (only shown if room/server requires password) */}
      {precisaDeSenha && (
        <dialog
          ref={dialogo}
          aria-label="Senha da sala"
          className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none open:flex items-end sm:items-center justify-center bg-black/75 text-inherit backdrop-blur-sm p-3 sm:p-4"
          onCancel={(evento) => {
            evento.preventDefault();
            setSenhaModal('');
            onFecharPedidoSenha();
          }}
          onClick={() => {
            setSenhaModal('');
            onFecharPedidoSenha();
          }}
        >
          <div
            className="w-full max-w-sm max-h-full overflow-y-auto overscroll-contain rounded-3xl border border-white/[0.1] bg-[#0B0F17] p-5 sm:p-6 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.95)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#0D2B1F] border border-[#37FF94]/35 text-[#37FF94] shrink-0">
                  <Lock size={18} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display font-bold text-base text-[#F4FFF8]">
                    {precisaDeSenha.mensagem}
                  </h2>
                  <p className="font-mono text-xs text-[#64748B] mt-0.5 truncate max-w-[14rem]">
                    Sala: {sala || 'call1'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSenhaModal('');
                  onFecharPedidoSenha();
                }}
                aria-label="Fechar"
                className="grid place-items-center w-8 h-8 rounded-lg text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E] transition-colors shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {precisaDeSenha.incorreta && (
              <p
                role="alert"
                className="mb-3.5 px-3.5 py-2.5 rounded-xl border border-[#FF4D5A]/40 bg-[#2D1218] text-[#FF4D5A] text-xs font-semibold"
              >
                Senha incorreta, tente novamente.
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                enviarModalSenha();
              }}
            >
              <label htmlFor="gl-senha-modal" className={rotulo}>
                Senha
              </label>
              <div className="relative mb-5">
                <Lock
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="gl-senha-modal"
                  type={mostrarSenhaModal ? 'text' : 'password'}
                  className={cn(campo, 'pl-10 pr-11')}
                  value={senhaModal}
                  onChange={(e) => setSenhaModal(e.target.value)}
                  placeholder="Digite a senha"
                  autoComplete="off"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenhaModal((v) => !v)}
                  aria-label={mostrarSenhaModal ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#64748B] hover:text-[#F4FFF8] transition-colors"
                >
                  {mostrarSenhaModal ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSenhaModal('');
                    onFecharPedidoSenha();
                  }}
                  className="flex-1 py-3 rounded-xl border border-[#1E293B] bg-[#0F1520] text-[#94A3B8] hover:text-[#F4FFF8] font-display font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!senhaModal.trim() || conectando}
                  className="flex-1 py-3 rounded-xl bg-[#37FF94] text-[#05070A] font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#5BFFAA] transition-colors disabled:opacity-40"
                >
                  {conectando ? (
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <LogIn size={15} aria-hidden="true" />
                  )}
                  {conectando ? 'Entrando…' : 'Entrar'}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}

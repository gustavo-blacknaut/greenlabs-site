'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import {
  Camera,
  Check,
  Columns2,
  Grid2x2,
  Headphones,
  Link2,
  Loader2,
  LogOut,
  Maximize2,
  Mic,
  MicOff,
  MonitorPlay,
  MonitorSpeaker,
  MonitorUp,
  PictureInPicture2,
  Radio,
  Settings,
  SlidersHorizontal,
  Square,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  MODOS_AUDIO,
  QUALIDADES,
  pegarModoAudio,
  soDaParaAssistir,
  suportaSinkId,
  type HTMLMediaElementWithSink,
  type ParticipanteFormatado,
} from '@/lib/webrtc';
import { useAudioLevel } from '@/lib/audioMixer';
import type { StreamNaTela } from '@/lib/useCall';
import { cn } from '@/lib/utils';

type AudioControl = {
  volume: number;
  muted: boolean;
};

function AudioLevelBar({
  stream,
  ativo,
  cor = 'emerald',
}: {
  stream: MediaStream | null;
  ativo: boolean;
  cor?: 'emerald' | 'blue';
}) {
  const nivel = useAudioLevel(stream, ativo);
  const pct = Math.round(nivel * 100);

  return (
    <div
      className="h-1.5 w-full rounded-full bg-[#161F2E] overflow-hidden"
      aria-hidden="true"
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-75',
          cor === 'blue'
            ? 'bg-gradient-to-r from-[#53A8FF] to-[#37FF94]'
            : 'bg-gradient-to-r from-[#37FF94] via-[#37FF94] to-amber-300'
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function VideoTile({
  item,
  fixada,
  audioCtrl,
  masterVolume,
  masterMuted,
  sinkId,
  onFixar,
  onVolumeChange,
  onToggleMute,
  onEncerrar,
}: {
  item: StreamNaTela;
  fixada: boolean;
  audioCtrl: AudioControl;
  masterVolume: number;
  masterMuted: boolean;
  sinkId: string;
  onFixar: () => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onEncerrar?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (el && el.srcObject !== item.stream) el.srcObject = item.stream;
    return () => {
      if (el) el.srcObject = null;
    };
  }, [item.stream]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || item.local) return;
    const efetivo = masterMuted || audioCtrl.muted ? 0 : audioCtrl.volume * masterVolume;
    el.volume = Math.max(0, Math.min(1, efetivo));
    el.muted = masterMuted || audioCtrl.muted;
  }, [audioCtrl.muted, audioCtrl.volume, item.local, masterMuted, masterVolume]);

  useEffect(() => {
    const el = videoRef.current as HTMLMediaElementWithSink | null;
    if (!el || item.local || !el.setSinkId) return;
    if (sinkId) {
      void el.setSinkId(sinkId).catch(() => {});
    } else if (el.sinkId) {
      void el.setSinkId('').catch(() => {});
    }
  }, [item.local, sinkId]);

  const abrirFullscreen = () => {
    const target = containerRef.current ?? videoRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void target.requestFullscreen?.().catch(() => {});
    }
  };

  const abrirPiP = async () => {
    const el = videoRef.current;
    if (!el) return;
    try {
      if (document.pictureInPictureElement === el) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await el.requestPictureInPicture();
      }
    } catch {}
  };

  const temAudioRemoto = !item.local && item.stream.getAudioTracks().length > 0;
  const silenciado = masterMuted || audioCtrl.muted || audioCtrl.volume === 0;

  return (
    <div
      ref={containerRef}
      className={cn(
        'group relative overflow-hidden rounded-2xl border bg-[#05070A] aspect-video transition-colors',
        fixada ? 'border-[#37FF94]/70 shadow-[0_0_24px_rgba(55,255,148,0.12)]' : 'border-[#1E293B]'
      )}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-contain block"
        autoPlay
        playsInline
        muted={item.local || masterMuted || audioCtrl.muted}
      />

      {/* Clique no vídeo fixa ou desafixa no palco */}
      <button
        type="button"
        onClick={onFixar}
        title={fixada ? 'Desafixar' : 'Ver esta tela na frente'}
        aria-label={fixada ? `Desafixar ${item.nome}` : `Ver ${item.nome} na frente`}
        aria-pressed={fixada}
        className="absolute inset-0 w-full h-full cursor-pointer"
      />

      {/* Top-left badge */}
      {fixada && (
        <span className="absolute left-3 top-3 px-2.5 py-1 rounded-lg bg-[#37FF94] text-[#05070A] font-mono text-[10px] font-bold uppercase tracking-wider pointer-events-none">
          fixada
        </span>
      )}

      {/* Top-right: close button for local streams */}
      {item.local && onEncerrar && (
        <button
          type="button"
          onClick={onEncerrar}
          title="Encerrar esta transmissão"
          aria-label={`Encerrar ${item.nome}`}
          className="absolute top-3 right-3 z-10 grid place-items-center w-9 h-9 rounded-xl bg-[#2D1218]/90 backdrop-blur-md text-[#FF4D5A] border border-[#FF4D5A]/40 transition-colors hover:bg-[#FF4D5A] hover:text-[#05070A]"
        >
          <X size={16} />
        </button>
      )}

      {/* Bottom-left label & resolution */}
      <span className="absolute left-2.5 sm:left-3 bottom-2.5 sm:bottom-3 max-w-[52%] sm:max-w-[55%] inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-[#05070A]/80 border border-[#1E293B] backdrop-blur-md text-[#37FF94] text-[11px] sm:text-xs font-semibold pointer-events-none">
        {item.kind === 'camera' ? (
          <Camera size={13} className="shrink-0" aria-hidden="true" />
        ) : (
          <MonitorPlay size={13} className="shrink-0" aria-hidden="true" />
        )}
        <span className="truncate text-[#F4FFF8]">{item.nome}</span>
        <Resolucao stream={item.stream} />
      </span>

      {/* Bottom-right overlay controls: Volume + PiP + Fullscreen */}
      <div
        className="absolute right-2.5 sm:right-3 bottom-2.5 sm:bottom-3 z-10 flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-xl bg-[#05070A]/85 border border-[#1E293B] backdrop-blur-md opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        {temAudioRemoto && (
          <div className="flex items-center gap-1 sm:gap-1.5 pr-1 border-r border-[#1E293B]">
            <button
              type="button"
              onClick={onToggleMute}
              title={silenciado ? 'Ativar som' : 'Silenciar esta transmissão'}
              aria-label={silenciado ? `Ativar som de ${item.nome}` : `Silenciar ${item.nome}`}
              className={cn(
                'grid place-items-center w-7 h-7 rounded-lg transition-colors',
                silenciado
                  ? 'text-[#FF4D5A] bg-[#2D1218]'
                  : 'text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E]'
              )}
            >
              {silenciado ? (
                <VolumeX size={14} aria-hidden="true" />
              ) : (
                <Volume2 size={14} aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={silenciado ? 0 : audioCtrl.volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label={`Volume de ${item.nome}`}
              className="hidden xs:block sm:block w-14 sm:w-20 accent-[#37FF94] cursor-pointer h-1.5"
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => void abrirPiP()}
          title="Picture-in-Picture (PiP)"
          aria-label={`Abrir ${item.nome} em Picture-in-Picture`}
          className="grid place-items-center w-7 h-7 rounded-lg text-[#94A3B8] hover:text-[#53A8FF] hover:bg-[#161F2E] transition-colors"
        >
          <PictureInPicture2 size={14} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={abrirFullscreen}
          title="Tela cheia"
          aria-label={`Abrir ${item.nome} em tela cheia`}
          className="grid place-items-center w-7 h-7 rounded-lg text-[#94A3B8] hover:text-[#37FF94] hover:bg-[#161F2E] transition-colors"
        >
          <Maximize2 size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function AudioPlayer({
  stream,
  volume,
  muted,
  sinkId,
}: {
  stream: MediaStream;
  volume: number;
  muted: boolean;
  sinkId: string;
}) {
  const ref = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && el.srcObject !== stream) el.srcObject = stream;
    return () => {
      if (el) el.srcObject = null;
    };
  }, [stream]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.volume = Math.max(0, Math.min(1, volume));
    el.muted = muted;
  }, [muted, volume]);

  useEffect(() => {
    const el = ref.current as HTMLMediaElementWithSink | null;
    if (!el || !el.setSinkId) return;
    if (sinkId) {
      void el.setSinkId(sinkId).catch(() => {});
    } else if (el.sinkId) {
      void el.setSinkId('').catch(() => {});
    }
  }, [sinkId]);

  return <audio ref={ref} autoPlay playsInline />;
}

function Resolucao({ stream }: { stream: MediaStream }) {
  const [texto, setTexto] = useState('');

  useEffect(() => {
    const faixa = stream.getVideoTracks()[0];
    if (!faixa) return;

    const ler = () => {
      const { width, height, frameRate } = faixa.getSettings();
      if (!width || !height) return;
      const fps = frameRate ? ` ${Math.round(frameRate)}fps` : '';
      setTexto(`${width}×${height}${fps}`);
    };

    const tamanho = window.matchMedia('(min-width: 640px)');
    let relogio: number | undefined;
    const atualizar = () => {
      window.clearInterval(relogio);
      if (document.hidden || !tamanho.matches) return;
      ler();
      relogio = window.setInterval(ler, 2000);
    };
    atualizar();
    document.addEventListener('visibilitychange', atualizar);
    tamanho.addEventListener('change', atualizar);
    return () => {
      window.clearInterval(relogio);
      document.removeEventListener('visibilitychange', atualizar);
      tamanho.removeEventListener('change', atualizar);
    };
  }, [stream]);

  if (!texto) return null;
  return (
    <span className="hidden sm:inline font-mono text-[11px] text-[#94A3B8] shrink-0">
      {texto}
    </span>
  );
}

type Props = {
  nome: string;
  servidor: string;
  sala: string;
  modoSfu: boolean;
  pingMs: number;
  reconectando: boolean;
  streams: StreamNaTela[];
  participantes: ParticipanteFormatado[];
  temTela: boolean;
  modoAudio: string;
  qualidade: string;
  cameraId: string;
  micId: string;
  micAtivo: boolean;
  micMudo: boolean;
  micGain: number;
  micStream: MediaStream | null;
  telaComAudioAtiva: boolean;
  telaAudioMudo: boolean;
  telaAudioGain: number;
  telaAudioStream: MediaStream | null;
  temMicSomente: boolean;
  aviso: string;
  onModoAudioChange: (id: string) => void;
  onQualidadeChange: (id: string) => void;
  onCameraIdChange: (id: string) => void;
  onMicIdChange: (id: string) => void;
  onCompartilharTela: (qualidadeEscolhida?: string, modoAudioEscolhido?: string) => void;
  onLigarCamera: () => void;
  onAlternarMicrofone: () => void;
  onMicGainChange: (v: number) => void;
  onAlternarAudioTela: () => void;
  onTelaAudioGainChange: (v: number) => void;
  onDesligarMicSomente: () => void;
  onEncerrarStream: (id: string) => void;
  onSair: () => void;
  onFecharAviso: () => void;
};

const DIVISOES = [
  { quantas: 1, Icone: Square, titulo: 'Uma tela' },
  { quantas: 2, Icone: Columns2, titulo: 'Duas telas' },
  { quantas: 4, Icone: Grid2x2, titulo: 'Quatro telas' },
] as const;

const acaoDock =
  'flex-1 min-w-0 flex flex-col items-center justify-center gap-1 min-h-[52px] px-1 rounded-xl ' +
  'text-[10px] font-display font-bold uppercase tracking-wider transition-colors';

const iconeDoTopo =
  'grid place-items-center w-9 h-9 rounded-xl border border-[#1E293B] bg-[#161F2E] ' +
  'text-[#94A3B8] transition-colors hover:text-[#F4FFF8] hover:border-[#334155] shrink-0';

const pastilha =
  'px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors text-left';

const semInscricao = () => () => {};
const inseguroNoCliente = () => soDaParaAssistir();
const inseguroNoServidor = () => false;
const sinkSuportadoCliente = () => suportaSinkId();
const sinkSuportadoServidor = () => false;

function inscreverViewportMobile(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(max-width: 767px)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}
const ehMobileCliente = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
const ehMobileServidor = () => false;

const PADRAO_AUDIO: AudioControl = { volume: 1, muted: false };

export default function SalaAoVivo({
  nome,
  servidor,
  sala,
  modoSfu,
  pingMs,
  reconectando,
  streams,
  participantes,
  temTela,
  modoAudio,
  qualidade,
  cameraId,
  micId,
  micAtivo,
  micMudo,
  micGain,
  micStream,
  telaComAudioAtiva,
  telaAudioMudo,
  telaAudioGain,
  telaAudioStream,
  temMicSomente,
  aviso,
  onModoAudioChange,
  onQualidadeChange,
  onCameraIdChange,
  onMicIdChange,
  onCompartilharTela,
  onLigarCamera,
  onAlternarMicrofone,
  onMicGainChange,
  onAlternarAudioTela,
  onTelaAudioGainChange,
  onDesligarMicSomente,
  onEncerrarStream,
  onSair,
  onFecharAviso,
}: Props) {
  const [painelAberto, setPainelAberto] = useState(false);
  const [configAberta, setConfigAberta] = useState(false);
  const [mixerAberto, setMixerAberto] = useState(false);
  const [compartilharAberto, setCompartilharAberto] = useState(false);
  const [divisoes, setDivisoes] = useState(1);
  const [fixada, setFixada] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [volumes, setVolumes] = useState<Record<string, AudioControl>>({});
  const [masterVolume, setMasterVolume] = useState(1);
  const [masterMuted, setMasterMuted] = useState(false);
  const [sinkId, setSinkId] = useState('');
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [saidasAudio, setSaidasAudio] = useState<MediaDeviceInfo[]>([]);

  const total = participantes.length + 1;
  const soAssiste = useSyncExternalStore(semInscricao, inseguroNoCliente, inseguroNoServidor);
  const podeEscolherSaida = useSyncExternalStore(
    semInscricao,
    sinkSuportadoCliente,
    sinkSuportadoServidor
  );
  const ehMobile = useSyncExternalStore(
    inscreverViewportMobile,
    ehMobileCliente,
    ehMobileServidor
  );

  // Enumera câmeras, microfones e saídas de áudio quando Configurações ou Mixer abre.
  useEffect(() => {
    if (
      (!configAberta && !mixerAberto) ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.enumerateDevices
    ) {
      return;
    }
    let ativo = true;
    const listar = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!ativo) return;
        setCameras(devices.filter((d) => d.kind === 'videoinput'));
        setMics(devices.filter((d) => d.kind === 'audioinput'));
        setSaidasAudio(devices.filter((d) => d.kind === 'audiooutput'));
      } catch {}
    };
    void listar();
    navigator.mediaDevices.addEventListener?.('devicechange', listar);
    return () => {
      ativo = false;
      navigator.mediaDevices.removeEventListener?.('devicechange', listar);
    };
  }, [configAberta, mixerAberto]);

  const comImagem = streams.filter((s) => s.temVideo);
  const soSom = streams.filter((s) => !s.temVideo && !s.local);
  const remotosComAudio = useMemo(
    () => streams.filter((s) => !s.local && s.stream.getAudioTracks().length > 0),
    [streams]
  );

  const dosOutros = comImagem.filter((s) => !s.local);
  const minhas = comImagem.filter((s) => s.local);
  const candidatas = dosOutros.length > 0 ? dosOutros : minhas;

  const ordenadas = fixada
    ? [
        ...candidatas.filter((s) => s.id === fixada),
        ...candidatas.filter((s) => s.id !== fixada),
      ]
    : candidatas;

  // No celular (< 768px), sempre 1 slot no palco para não desperdiçar espaço.
  const divisoesEfetivas = ehMobile ? 1 : divisoes;
  const visiveis = ordenadas.slice(0, divisoesEfetivas);
  const vagas = Math.max(0, divisoesEfetivas - visiveis.length);
  const escondidas = ordenadas.length - visiveis.length;

  // Mapa de quem está transmitindo para exibir na lista de participantes.
  const streamsPorPeer = useMemo(() => {
    const mapa = new Map<string, Array<'screen' | 'camera' | 'mic'>>();
    for (const s of streams) {
      const chave = s.local ? '__local__' : s.peerId;
      if (!chave) continue;
      const tipo: 'screen' | 'camera' | 'mic' =
        s.kind ?? (s.temVideo ? 'screen' : 'mic');
      const lista = mapa.get(chave) ?? [];
      if (!lista.includes(tipo)) lista.push(tipo);
      mapa.set(chave, lista);
    }
    return mapa;
  }, [streams]);

  const pegarAudio = (id: string): AudioControl => volumes[id] ?? PADRAO_AUDIO;

  const alterarVolume = (id: string, volume: number) => {
    setVolumes((prev) => ({
      ...prev,
      [id]: { volume, muted: volume === 0 },
    }));
  };

  const alternarMuteStream = (id: string) => {
    setVolumes((prev) => {
      const atual = prev[id] ?? PADRAO_AUDIO;
      return {
        ...prev,
        [id]: {
          volume: atual.volume === 0 ? 1 : atual.volume,
          muted: !atual.muted,
        },
      };
    });
  };

  const copiarConvite = async () => {
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('servidor', servidor);
    url.searchParams.set('sala', sala);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copie o link do convite:', url.toString());
    }
  };

  const gradeDoPalco =
    divisoesEfetivas === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2';

  const rotuloTipoStream = (tipo: 'screen' | 'camera' | 'mic') => {
    if (tipo === 'screen') return 'Tela';
    if (tipo === 'camera') return 'Câmera';
    return 'Mic';
  };

  const modoAudioAtual = pegarModoAudio(modoAudio);

  return (
    <div className="min-h-dvh flex flex-col bg-[#05070A] text-[#F4FFF8]">
      {/* Top Studio Header */}
      <header className="flex items-center gap-1.5 sm:gap-2 mx-2.5 sm:mx-4 mt-2.5 sm:mt-3 px-2.5 sm:px-3 py-2 rounded-2xl border border-[#1E293B] bg-[#0B0F17]/90 backdrop-blur-xl">
        <Image
          src="/images/logo-96.png"
          alt="GreenLabs"
          width={24}
          height={24}
          className="object-contain shrink-0 sm:w-[26px] sm:h-[26px]"
        />
        <span
          className={cn(
            'w-2 h-2 rounded-full shrink-0',
            reconectando ? 'bg-amber-400 animate-pulse' : 'bg-[#37FF94]'
          )}
          aria-label={reconectando ? 'reconectando' : 'conectado'}
        />

        {/* Room invite pill */}
        <button
          type="button"
          onClick={copiarConvite}
          title="Copiar link do convite"
          className={cn(
            'inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-display font-bold transition-colors min-w-0 flex-1 md:flex-none',
            copiado
              ? 'border-[#37FF94]/50 bg-[#0D2B1F] text-[#37FF94]'
              : 'border-[#1E293B] bg-[#0F1520] text-[#F4FFF8] hover:border-[#334155]'
          )}
        >
          {copiado ? (
            <Check size={13} className="shrink-0" aria-hidden="true" />
          ) : (
            <Link2 size={13} className="text-[#37FF94] shrink-0" aria-hidden="true" />
          )}
          <span className="truncate max-w-[6.5rem] sm:max-w-[13rem]">
            {copiado ? 'Copiado' : sala}
          </span>
        </button>

        {/* Connection mode badge */}
        <span
          title={
            modoSfu
              ? 'Conectado pelo servidor da sala'
              : 'Conexão direta entre quem está na sala'
          }
          className={cn(
            'inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg border font-mono text-[10px] font-bold uppercase tracking-wider shrink-0',
            modoSfu
              ? 'border-[#53A8FF]/40 bg-[#0E223B] text-[#53A8FF]'
              : 'border-[#37FF94]/35 bg-[#0D2B1F] text-[#37FF94]'
          )}
        >
          <Radio size={10} aria-hidden="true" />
          {modoSfu ? 'Servidor' : 'Direto'}
        </span>

        {/* Stage layout switcher (desktop >= 768px) */}
        <div
          className="hidden md:flex gap-0.5 p-0.5 rounded-xl border border-[#1E293B] bg-[#0F1520]"
          role="group"
          aria-label="Divisão da tela"
        >
          {DIVISOES.map(({ quantas, Icone, titulo }) => (
            <button
              key={quantas}
              type="button"
              onClick={() => setDivisoes(quantas)}
              title={titulo}
              aria-label={titulo}
              aria-pressed={divisoes === quantas}
              className={cn(
                'grid place-items-center w-8 h-8 rounded-[0.6rem] transition-colors',
                divisoes === quantas
                  ? 'bg-[#0D2B1F] text-[#37FF94]'
                  : 'text-[#64748B] hover:text-[#F4FFF8] hover:bg-[#161F2E]'
              )}
            >
              <Icone size={15} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="flex-1 hidden md:block" />

        {/* Ping / Reconnecting (visible on mobile too!) */}
        {reconectando ? (
          <span className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-300 font-mono text-[11px] sm:text-xs font-bold shrink-0">
            <Loader2 size={12} className="animate-spin" aria-hidden="true" />
            <span className="hidden sm:inline">Reconectando…</span>
          </span>
        ) : (
          <span className="inline-flex items-center px-2 sm:px-3 py-1.5 rounded-xl border border-[#1E293B] bg-[#0F1520] text-[#37FF94] font-mono text-[11px] sm:text-xs font-bold tabular-nums shrink-0">
            {pingMs > 0 ? `${pingMs}ms` : '—'}
          </span>
        )}

        {/* Desktop controls (>= 768px) */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setCompartilharAberto(true)}
            disabled={!temTela}
            title={
              temTela
                ? 'Transmitir tela'
                : soAssiste
                  ? 'Precisa de HTTPS para transmitir a tela'
                  : 'Não disponível neste navegador'
            }
            aria-label="Transmitir tela"
            className={cn(iconeDoTopo, 'disabled:opacity-30')}
          >
            <MonitorUp size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onLigarCamera}
            disabled={soAssiste}
            title={soAssiste ? 'Precisa de HTTPS para acessar a câmera' : 'Ligar câmera'}
            aria-label="Ligar câmera"
            className={cn(iconeDoTopo, 'disabled:opacity-30')}
          >
            <Camera size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onAlternarMicrofone}
            disabled={soAssiste}
            title={
              soAssiste
                ? 'Precisa de HTTPS para acessar o microfone'
                : !micAtivo
                  ? 'Ligar microfone'
                  : micMudo
                    ? 'Desmutar microfone'
                    : 'Mutar microfone'
            }
            aria-label={
              !micAtivo ? 'Ligar microfone' : micMudo ? 'Desmutar microfone' : 'Mutar microfone'
            }
            className={cn(
              iconeDoTopo,
              'disabled:opacity-30',
              micAtivo && !micMudo && 'border-[#37FF94]/50 bg-[#0D2B1F] text-[#37FF94]',
              micAtivo && micMudo && 'border-[#FF4D5A]/50 bg-[#2D1218] text-[#FF4D5A]'
            )}
          >
            {micAtivo && micMudo ? (
              <MicOff size={16} aria-hidden="true" />
            ) : (
              <Mic size={16} aria-hidden="true" />
            )}
          </button>

          {/* Studio Audio Mixer button */}
          <button
            type="button"
            onClick={() => setMixerAberto(true)}
            title="Mixer de Áudio (volumes, canais e saída)"
            aria-label="Abrir Mixer de Áudio"
            className={cn(
              iconeDoTopo,
              'relative',
              masterMuted && 'border-[#FF4D5A]/50 bg-[#2D1218] text-[#FF4D5A]',
              !masterMuted &&
                (remotosComAudio.length > 0 || telaComAudioAtiva) &&
                'border-[#53A8FF]/40 text-[#53A8FF]'
            )}
          >
            {masterMuted ? (
              <VolumeX size={16} aria-hidden="true" />
            ) : (
              <SlidersHorizontal size={16} aria-hidden="true" />
            )}
            {remotosComAudio.length > 0 && !masterMuted && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 grid place-items-center rounded-full bg-[#53A8FF] text-[#05070A] font-mono text-[10px] font-bold">
                {remotosComAudio.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPainelAberto(true)}
            title="Participantes na sala"
            aria-label="Participantes"
            className={cn(iconeDoTopo, 'relative')}
          >
            <Users size={16} aria-hidden="true" />
            <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 grid place-items-center rounded-full bg-[#37FF94] text-[#05070A] font-mono text-[10px] font-bold">
              {total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setConfigAberta(true)}
            title="Configurações"
            aria-label="Configurações"
            className={iconeDoTopo}
          >
            <Settings size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onSair}
            title="Sair da sala"
            aria-label="Sair"
            className="grid place-items-center w-9 h-9 rounded-xl border border-[#FF4D5A]/35 bg-[#2D1218] text-[#FF4D5A] transition-colors hover:bg-[#FF4D5A] hover:text-[#05070A] shrink-0"
          >
            <LogOut size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Mobile settings button (< 768px) */}
        <button
          type="button"
          onClick={() => setConfigAberta(true)}
          title="Configurações"
          aria-label="Configurações"
          className={cn(iconeDoTopo, 'md:hidden')}
        >
          <Settings size={16} aria-hidden="true" />
        </button>
      </header>

      {soAssiste && (
        <div className="mx-2.5 sm:mx-4 mt-2.5 px-4 py-3 rounded-xl border border-amber-500/35 bg-amber-500/10">
          <p className="text-amber-300 text-xs sm:text-sm leading-relaxed">
            <strong className="font-bold">Neste endereço você só assiste.</strong> O navegador só
            libera captura de tela, câmera e microfone em páginas HTTPS.
          </p>
        </div>
      )}

      {aviso && (
        <div className="mx-2.5 sm:mx-4 mt-2.5 flex items-start justify-between gap-3 px-4 py-3 rounded-xl border border-[#FF4D5A]/40 bg-[#2D1218]">
          <p className="text-[#FF4D5A] text-xs sm:text-sm leading-relaxed">{aviso}</p>
          <button
            type="button"
            onClick={onFecharAviso}
            className="text-[#FF4D5A]/70 hover:text-[#FF4D5A] shrink-0"
            aria-label="Fechar aviso"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Independent Local Audio Channels Status Bar (Mic & Screen Audio) */}
      {(temMicSomente || telaComAudioAtiva) && (
        <div className="mx-2.5 sm:mx-4 mt-2.5 flex flex-wrap items-center gap-2">
          {temMicSomente && (
            <div className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-[#37FF94]/30 bg-[#0D2B1F]/60 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[#F4FFF8] min-w-0">
                {micMudo ? (
                  <MicOff size={14} className="text-[#FF4D5A] shrink-0" aria-hidden="true" />
                ) : (
                  <Mic size={14} className="text-[#37FF94] shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">
                  Mic {micMudo ? 'mutado' : `${Math.round(micGain * 100)}%`}
                </span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onAlternarMicrofone}
                  className="px-2.5 py-1 rounded-lg bg-[#161F2E] border border-[#1E293B] text-xs font-semibold text-[#F4FFF8] hover:border-[#334155]"
                >
                  {micMudo ? 'Desmutar' : 'Mutar'}
                </button>
                <button
                  type="button"
                  onClick={onDesligarMicSomente}
                  className="px-2.5 py-1 rounded-lg bg-[#2D1218] border border-[#FF4D5A]/35 text-xs font-semibold text-[#FF4D5A] hover:bg-[#FF4D5A] hover:text-[#05070A]"
                >
                  Desligar
                </button>
              </div>
            </div>
          )}

          {telaComAudioAtiva && (
            <div className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-[#53A8FF]/35 bg-[#0E223B]/60 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[#F4FFF8] min-w-0">
                {telaAudioMudo ? (
                  <VolumeX size={14} className="text-[#FF4D5A] shrink-0" aria-hidden="true" />
                ) : (
                  <MonitorSpeaker size={14} className="text-[#53A8FF] shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">
                  Áudio da tela {telaAudioMudo ? 'mutado' : `${Math.round(telaAudioGain * 100)}%`}
                </span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onAlternarAudioTela}
                  className="px-2.5 py-1 rounded-lg bg-[#161F2E] border border-[#1E293B] text-xs font-semibold text-[#F4FFF8] hover:border-[#334155]"
                >
                  {telaAudioMudo ? 'Ativar som' : 'Silenciar tela'}
                </button>
                <button
                  type="button"
                  onClick={() => setMixerAberto(true)}
                  className="px-2.5 py-1 rounded-lg bg-[#0F1520] border border-[#53A8FF]/35 text-xs font-semibold text-[#53A8FF] hover:bg-[#53A8FF]/15"
                >
                  Mixer
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stage */}
      <main className="flex-1 min-h-0 mx-2.5 sm:mx-4 my-2.5 sm:my-3 flex flex-col gap-3">
        {visiveis.length === 0 ? (
          <div className="flex-1 min-h-[42dvh] flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-[#1E293B] bg-[#0B0F17]/50 text-center px-5 py-12">
            <MonitorPlay size={36} className="text-[#334155]" aria-hidden="true" />
            <p className="font-display font-bold text-base sm:text-lg text-[#F4FFF8]">
              Ninguém transmitindo vídeo ainda
            </p>
            <p className="text-[#94A3B8] text-xs sm:text-sm max-w-md">
              Compartilhe sua tela, ligue a câmera ou ative o microfone para começar.
            </p>
            {temTela && (
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#37FF94]/25 bg-[#0D2B1F]/50 font-mono text-[11px] text-[#37FF94]">
                <MonitorSpeaker size={13} aria-hidden="true" />
                <span>Áudio da tela: {modoAudioAtual.badge}</span>
                <button
                  type="button"
                  onClick={() => setConfigAberta(true)}
                  className="underline text-[#F4FFF8] hover:text-[#37FF94] ml-1"
                >
                  trocar
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className={cn('grid gap-3', gradeDoPalco)}>
            {visiveis.map((item) => (
              <VideoTile
                key={item.id}
                item={item}
                fixada={fixada === item.id}
                audioCtrl={pegarAudio(item.id)}
                masterVolume={masterVolume}
                masterMuted={masterMuted}
                sinkId={sinkId}
                onFixar={() => setFixada(fixada === item.id ? null : item.id)}
                onVolumeChange={(v) => alterarVolume(item.id, v)}
                onToggleMute={() => alternarMuteStream(item.id)}
                onEncerrar={item.local ? () => onEncerrarStream(item.id) : undefined}
              />
            ))}

            {!ehMobile &&
              Array.from({ length: vagas }).map((_, indice) => (
                <div
                  key={`vaga-${indice}`}
                  className="hidden md:flex aspect-video flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#1E293B] bg-[#0B0F17]/40"
                >
                  <MonitorPlay size={22} className="text-[#334155]" aria-hidden="true" />
                  <span className="font-mono text-[#64748B] text-xs">vaga livre</span>
                </div>
              ))}
          </div>
        )}

        {escondidas > 0 && (
          <p className="text-center font-mono text-xs text-[#64748B]">
            +{escondidas} fora do palco — {ehMobile ? 'toque' : 'aumente a divisão ou clique'} em
            uma tela para fixar.
          </p>
        )}

        {/* Remote audio-only streams with per-stream volume/mute */}
        {soSom.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {soSom.map((s) => {
              const ctrl = pegarAudio(s.id);
              const silenciado = masterMuted || ctrl.muted || ctrl.volume === 0;
              const efetivo = masterMuted || ctrl.muted ? 0 : ctrl.volume * masterVolume;
              return (
                <div
                  key={s.id}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#1E293B] bg-[#0F1520] max-w-full"
                >
                  <AudioPlayer
                    stream={s.stream}
                    volume={efetivo}
                    muted={masterMuted || ctrl.muted}
                    sinkId={sinkId}
                  />
                  <Mic size={13} className="text-[#37FF94] shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#F4FFF8] max-w-[8rem] sm:max-w-[10rem] truncate">
                    {s.nome}
                  </span>
                  <button
                    type="button"
                    onClick={() => alternarMuteStream(s.id)}
                    aria-label={silenciado ? `Desmutar ${s.nome}` : `Mutar ${s.nome}`}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors',
                      silenciado
                        ? 'text-[#FF4D5A] bg-[#2D1218]'
                        : 'text-[#94A3B8] hover:text-[#F4FFF8]'
                    )}
                  >
                    {silenciado ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={silenciado ? 0 : ctrl.volume}
                    onChange={(e) => alterarVolume(s.id, Number(e.target.value))}
                    aria-label={`Volume de ${s.nome}`}
                    className="w-16 accent-[#37FF94] cursor-pointer h-1.5"
                  />
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Unified Floating Mobile Bottom Dock (< 768px) */}
      <nav
        aria-label="Controles da chamada"
        className="md:hidden sticky bottom-0 z-30 px-2.5 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center gap-1 p-1.5 rounded-2xl border border-[#1E293B] bg-[#0B0F17]/95 backdrop-blur-xl shadow-[0_-10px_35px_rgba(0,0,0,0.75)]">
          <button
            type="button"
            onClick={() => setCompartilharAberto(true)}
            disabled={!temTela}
            className={cn(
              acaoDock,
              'text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E] disabled:opacity-30'
            )}
          >
            <MonitorUp size={17} aria-hidden="true" />
            Tela
          </button>

          <button
            type="button"
            onClick={onLigarCamera}
            disabled={soAssiste}
            className={cn(
              acaoDock,
              'text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E] disabled:opacity-30'
            )}
          >
            <Camera size={17} aria-hidden="true" />
            Câmera
          </button>

          <button
            type="button"
            onClick={onAlternarMicrofone}
            disabled={soAssiste}
            className={cn(
              acaoDock,
              'disabled:opacity-30',
              micAtivo && !micMudo
                ? 'text-[#37FF94] bg-[#0D2B1F]'
                : micAtivo && micMudo
                  ? 'text-[#FF4D5A] bg-[#2D1218]'
                  : 'text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E]'
            )}
          >
            {micAtivo && micMudo ? (
              <MicOff size={17} aria-hidden="true" />
            ) : (
              <Mic size={17} aria-hidden="true" />
            )}
            {micAtivo && micMudo ? 'Mudo' : 'Mic'}
          </button>

          <button
            type="button"
            onClick={() => setMixerAberto(true)}
            className={cn(
              acaoDock,
              masterMuted
                ? 'text-[#FF4D5A] bg-[#2D1218]'
                : 'text-[#94A3B8] hover:text-[#53A8FF] hover:bg-[#161F2E]'
            )}
          >
            <span className="relative grid place-items-center">
              {masterMuted ? (
                <VolumeX size={17} aria-hidden="true" />
              ) : (
                <SlidersHorizontal size={17} aria-hidden="true" />
              )}
              {remotosComAudio.length > 0 && !masterMuted && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 grid place-items-center rounded-full bg-[#53A8FF] text-[#05070A] font-mono text-[9px] font-bold">
                  {remotosComAudio.length}
                </span>
              )}
            </span>
            Mixer
          </button>

          <button
            type="button"
            onClick={() => setPainelAberto(true)}
            className={cn(acaoDock, 'text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E]')}
          >
            <span className="relative grid place-items-center">
              <Users size={17} aria-hidden="true" />
              <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 grid place-items-center rounded-full bg-[#37FF94] text-[#05070A] font-mono text-[9px] font-bold">
                {total}
              </span>
            </span>
            Pessoas
          </button>

          <button
            type="button"
            onClick={onSair}
            className={cn(acaoDock, 'text-[#FF4D5A] hover:bg-[#2D1218]')}
          >
            <LogOut size={17} aria-hidden="true" />
            Sair
          </button>
        </div>
      </nav>

      {/* Share Screen Modal (Quality + Screen Audio asked on-demand) */}
      {compartilharAberto && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
          onClick={() => setCompartilharAberto(false)}
        >
          <div
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl md:rounded-3xl border border-[#1E293B] bg-[#0B0F17] pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b border-[#1E293B] bg-[#0B0F17]/95 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#0D2B1F] border border-[#37FF94]/35 text-[#37FF94] shrink-0">
                  <MonitorUp size={18} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display font-bold text-[#F4FFF8] leading-tight">
                    Compartilhar tela
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Escolha a qualidade e o áudio antes de selecionar a tela.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCompartilharAberto(false)}
                className="grid place-items-center w-9 h-9 rounded-xl text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E] transition-colors shrink-0"
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-5">
              {/* Quality selector */}
              <section>
                <label
                  htmlFor="gl-share-quality"
                  className="block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-2"
                >
                  Qualidade
                </label>
                <select
                  id="gl-share-quality"
                  value={qualidade}
                  onChange={(e) => onQualidadeChange(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-[#0F1520] border border-[#1E293B] text-sm font-medium text-[#F4FFF8] outline-none focus:border-[#37FF94]/60"
                >
                  {QUALIDADES.map((q) => (
                    <option key={q.id} value={q.id} className="bg-[#0B0F17] text-[#F4FFF8]">
                      {q.label}
                    </option>
                  ))}
                </select>
              </section>

              {/* Screen Audio Mode */}
              <section>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-2.5">
                  Áudio da tela
                </h3>
                <div className="flex flex-col gap-2">
                  {MODOS_AUDIO.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onModoAudioChange(m.id)}
                      className={cn(
                        pastilha,
                        'flex flex-col gap-1',
                        modoAudio === m.id
                          ? 'border-[#37FF94]/50 bg-[#0D2B1F] text-[#37FF94]'
                          : 'border-[#1E293B] bg-[#0F1520] text-[#94A3B8] hover:text-[#F4FFF8]'
                      )}
                    >
                      <span className="flex items-center justify-between gap-2 w-full">
                        <span className="text-sm font-semibold">{m.label}</span>
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-md font-mono text-[10px] font-bold shrink-0',
                            modoAudio === m.id
                              ? 'bg-[#37FF94]/20 text-[#37FF94]'
                              : 'bg-[#161F2E] text-[#64748B]'
                          )}
                        >
                          {m.badge}
                        </span>
                      </span>
                      <span className="text-[11px] font-normal text-[#94A3B8] leading-relaxed">
                        {m.resumo}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>

            <div className="px-5 pb-5">
              <button
                type="button"
                onClick={() => {
                  setCompartilharAberto(false);
                  onCompartilharTela(qualidade, modoAudio);
                }}
                className="w-full py-3.5 rounded-xl bg-[#37FF94] text-[#05070A] font-display font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors hover:bg-[#5BFFAA]"
              >
                <MonitorUp size={16} aria-hidden="true" />
                Escolher tela e transmitir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Studio Audio Mixer Modal / Bottom Sheet */}
      {mixerAberto && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
          onClick={() => setMixerAberto(false)}
        >
          <div
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl md:rounded-3xl border border-[#1E293B] bg-[#0B0F17] pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b border-[#1E293B] bg-[#0B0F17]/95 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#0E223B] border border-[#53A8FF]/35 text-[#53A8FF] shrink-0">
                  <SlidersHorizontal size={18} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display font-bold text-[#F4FFF8] leading-tight">
                    Mixer de Áudio
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Canais independentes, nível ao vivo e dispositivo de saída.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMixerAberto(false)}
                className="grid place-items-center w-9 h-9 rounded-xl text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E] transition-colors shrink-0"
                aria-label="Fechar mixer"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-6">
              {/* Master Output & Mute All */}
              <section className="rounded-2xl border border-[#1E293B] bg-[#0F1520] p-4">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <Headphones size={15} className="text-[#37FF94]" aria-hidden="true" />
                    <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8]">
                      Saída geral (Master)
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMasterMuted((m) => !m)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors',
                      masterMuted
                        ? 'border-[#FF4D5A]/45 bg-[#2D1218] text-[#FF4D5A]'
                        : 'border-[#1E293B] bg-[#161F2E] text-[#F4FFF8] hover:border-[#334155]'
                    )}
                  >
                    {masterMuted ? (
                      <>
                        <VolumeX size={13} aria-hidden="true" />
                        Tudo silenciado
                      </>
                    ) : (
                      <>
                        <Volume2 size={13} aria-hidden="true" />
                        Silenciar tudo
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={masterMuted ? 0 : masterVolume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setMasterVolume(v);
                      setMasterMuted(v === 0);
                    }}
                    aria-label="Volume geral da chamada"
                    className="flex-1 accent-[#37FF94] cursor-pointer h-2"
                  />
                  <span className="w-10 text-right font-mono text-xs font-bold text-[#F4FFF8] tabular-nums">
                    {masterMuted ? '0%' : `${Math.round(masterVolume * 100)}%`}
                  </span>
                </div>

                {/* Audio Output Device Selector (setSinkId) */}
                <div className="mt-4 pt-3.5 border-t border-[#1E293B]">
                  <label
                    htmlFor="gl-sink-select"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-2"
                  >
                    Dispositivo de saída (Fone / Caixa)
                  </label>
                  {podeEscolherSaida ? (
                    <select
                      id="gl-sink-select"
                      value={sinkId}
                      onChange={(e) => setSinkId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0B0F17] border border-[#1E293B] text-xs font-medium text-[#F4FFF8] outline-none focus:border-[#37FF94]/60"
                    >
                      <option value="">Padrão do sistema</option>
                      {saidasAudio.map((dev, idx) => (
                        <option key={dev.deviceId || idx} value={dev.deviceId}>
                          {dev.label || `Saída de áudio ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      Seu navegador não suporta trocar a saída de áudio pela página (use Chrome ou
                      Edge para rotear o GreenLabs para um fone separado).
                    </p>
                  )}
                </div>
              </section>

              {/* Local Outgoing Channels: Mic vs Screen/Tab Audio */}
              {!soAssiste && (
                <section>
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-3">
                    Seus canais de saída (independentes)
                  </h3>
                  <div className="flex flex-col gap-2.5">
                    {/* Local Microphone Channel */}
                    <div className="rounded-2xl border border-[#1E293B] bg-[#0F1520] p-3.5">
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn(
                              'grid place-items-center w-8 h-8 rounded-xl shrink-0',
                              micAtivo && !micMudo
                                ? 'bg-[#0D2B1F] text-[#37FF94]'
                                : micAtivo && micMudo
                                  ? 'bg-[#2D1218] text-[#FF4D5A]'
                                  : 'bg-[#161F2E] text-[#64748B]'
                            )}
                          >
                            {micAtivo && micMudo ? <MicOff size={15} /> : <Mic size={15} />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#F4FFF8] truncate">
                              Microfone local
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {!micAtivo
                                ? 'Desligado'
                                : micMudo
                                  ? 'Mutado'
                                  : `Ganho ${Math.round(micGain * 100)}%`}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={onAlternarMicrofone}
                          className={cn(
                            'px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors shrink-0',
                            !micAtivo
                              ? 'border-[#37FF94]/40 bg-[#0D2B1F] text-[#37FF94]'
                              : micMudo
                                ? 'border-[#FF4D5A]/45 bg-[#2D1218] text-[#FF4D5A]'
                                : 'border-[#1E293B] bg-[#161F2E] text-[#F4FFF8]'
                          )}
                        >
                          {!micAtivo ? 'Ligar' : micMudo ? 'Desmutar' : 'Mutar'}
                        </button>
                      </div>

                      {micAtivo && (
                        <>
                          <div className="flex items-center gap-3 mb-2">
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={micMudo ? 0 : micGain}
                              onChange={(e) => onMicGainChange(Number(e.target.value))}
                              aria-label="Ganho do microfone local"
                              className="flex-1 accent-[#37FF94] cursor-pointer h-1.5"
                            />
                            <span className="w-9 text-right font-mono text-[11px] text-[#94A3B8] tabular-nums">
                              {micMudo ? '0%' : `${Math.round(micGain * 100)}%`}
                            </span>
                          </div>
                          <AudioLevelBar
                            stream={micStream}
                            ativo={mixerAberto && micAtivo && !micMudo}
                            cor="emerald"
                          />
                        </>
                      )}
                    </div>

                    {/* Local Screen / Tab Audio Channel */}
                    {temTela && (
                      <div className="rounded-2xl border border-[#1E293B] bg-[#0F1520] p-3.5">
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={cn(
                                'grid place-items-center w-8 h-8 rounded-xl shrink-0',
                                telaComAudioAtiva && !telaAudioMudo
                                  ? 'bg-[#0E223B] text-[#53A8FF]'
                                  : telaComAudioAtiva && telaAudioMudo
                                    ? 'bg-[#2D1218] text-[#FF4D5A]'
                                    : 'bg-[#161F2E] text-[#64748B]'
                              )}
                            >
                              {telaComAudioAtiva && telaAudioMudo ? (
                                <VolumeX size={15} />
                              ) : (
                                <MonitorSpeaker size={15} />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#F4FFF8] truncate">
                                Áudio da tela / aba
                              </p>
                              <p className="text-[11px] text-[#64748B] truncate">
                                {telaComAudioAtiva
                                  ? telaAudioMudo
                                    ? 'Mutado (imagem continua)'
                                    : `Ganho ${Math.round(telaAudioGain * 100)}% · ${modoAudioAtual.badge}`
                                  : `Modo atual: ${modoAudioAtual.badge}`}
                              </p>
                            </div>
                          </div>

                          {telaComAudioAtiva ? (
                            <button
                              type="button"
                              onClick={onAlternarAudioTela}
                              className={cn(
                                'px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors shrink-0',
                                telaAudioMudo
                                  ? 'border-[#FF4D5A]/45 bg-[#2D1218] text-[#FF4D5A]'
                                  : 'border-[#1E293B] bg-[#161F2E] text-[#F4FFF8]'
                              )}
                            >
                              {telaAudioMudo ? 'Ativar' : 'Mutar'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setMixerAberto(false);
                                setConfigAberta(true);
                              }}
                              className="px-3 py-1.5 rounded-xl border border-[#1E293B] bg-[#161F2E] text-xs font-semibold text-[#94A3B8] hover:text-[#F4FFF8] shrink-0"
                            >
                              Modo
                            </button>
                          )}
                        </div>

                        {telaComAudioAtiva && (
                          <>
                            <div className="flex items-center gap-3 mb-2">
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.05}
                                value={telaAudioMudo ? 0 : telaAudioGain}
                                onChange={(e) => onTelaAudioGainChange(Number(e.target.value))}
                                aria-label="Ganho do áudio da tela"
                                className="flex-1 accent-[#53A8FF] cursor-pointer h-1.5"
                              />
                              <span className="w-9 text-right font-mono text-[11px] text-[#94A3B8] tabular-nums">
                                {telaAudioMudo ? '0%' : `${Math.round(telaAudioGain * 100)}%`}
                              </span>
                            </div>
                            <AudioLevelBar
                              stream={telaAudioStream}
                              ativo={mixerAberto && telaComAudioAtiva && !telaAudioMudo}
                              cor="blue"
                            />
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Remote Streams Mixer */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8]">
                    Transmissões remotas ({remotosComAudio.length})
                  </h3>
                </div>

                {remotosComAudio.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#1E293B] bg-[#0F1520]/50 px-4 py-6 text-center text-xs text-[#64748B]">
                    Nenhuma transmissão remota com áudio no momento.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {remotosComAudio.map((s) => {
                      const ctrl = pegarAudio(s.id);
                      const silenciado = masterMuted || ctrl.muted || ctrl.volume === 0;
                      return (
                        <div
                          key={s.id}
                          className="rounded-2xl border border-[#1E293B] bg-[#0F1520] p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="grid place-items-center w-7 h-7 rounded-lg bg-[#161F2E] text-[#37FF94] shrink-0">
                                {s.kind === 'camera' ? (
                                  <Camera size={14} />
                                ) : s.temVideo ? (
                                  <MonitorPlay size={14} />
                                ) : (
                                  <Mic size={14} />
                                )}
                              </span>
                              <span className="text-xs font-bold text-[#F4FFF8] truncate">
                                {s.nome}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => alternarMuteStream(s.id)}
                              aria-label={silenciado ? `Ativar som de ${s.nome}` : `Silenciar ${s.nome}`}
                              className={cn(
                                'grid place-items-center w-8 h-8 rounded-lg border transition-colors shrink-0',
                                silenciado
                                  ? 'border-[#FF4D5A]/45 bg-[#2D1218] text-[#FF4D5A]'
                                  : 'border-[#1E293B] bg-[#161F2E] text-[#94A3B8] hover:text-[#F4FFF8]'
                              )}
                            >
                              {silenciado ? <VolumeX size={14} /> : <Volume2 size={14} />}
                            </button>
                          </div>

                          <div className="flex items-center gap-3 mb-2">
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={silenciado ? 0 : ctrl.volume}
                              onChange={(e) => alterarVolume(s.id, Number(e.target.value))}
                              aria-label={`Volume de ${s.nome}`}
                              className="flex-1 accent-[#37FF94] cursor-pointer h-1.5"
                            />
                            <span className="w-9 text-right font-mono text-[11px] text-[#94A3B8] tabular-nums">
                              {silenciado ? '0%' : `${Math.round(ctrl.volume * 100)}%`}
                            </span>
                          </div>

                          <AudioLevelBar
                            stream={s.stream}
                            ativo={mixerAberto && !silenciado}
                            cor={s.temVideo ? 'blue' : 'emerald'}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {configAberta && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
          onClick={() => setConfigAberta(false)}
        >
          <div
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl md:rounded-3xl border border-[#1E293B] bg-[#0B0F17] pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b border-[#1E293B] bg-[#0B0F17]/95 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#0D2B1F] border border-[#37FF94]/35 text-[#37FF94] shrink-0">
                  <Settings size={18} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display font-bold text-[#F4FFF8] leading-tight">
                    Configurações
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Aplicadas na próxima transmissão iniciada.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfigAberta(false)}
                className="grid place-items-center w-9 h-9 rounded-xl text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E] transition-colors shrink-0"
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-6">
              {/* Quality */}
              <section>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-3">
                  Qualidade de transmissão
                </h3>
                <div className="flex flex-col gap-2">
                  {QUALIDADES.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onQualidadeChange(q.id)}
                      className={cn(
                        pastilha,
                        qualidade === q.id
                          ? 'border-[#37FF94]/50 bg-[#0D2B1F] text-[#37FF94]'
                          : 'border-[#1E293B] bg-[#0F1520] text-[#94A3B8] hover:text-[#F4FFF8]'
                      )}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Screen Audio Mode */}
              {temTela && (
                <section>
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-3">
                    Áudio ao transmitir tela
                  </h3>
                  <div className="flex flex-col gap-2">
                    {MODOS_AUDIO.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onModoAudioChange(m.id)}
                        className={cn(
                          pastilha,
                          'flex flex-col gap-1',
                          modoAudio === m.id
                            ? 'border-[#37FF94]/50 bg-[#0D2B1F] text-[#37FF94]'
                            : 'border-[#1E293B] bg-[#0F1520] text-[#94A3B8] hover:text-[#F4FFF8]'
                        )}
                      >
                        <span className="flex items-center justify-between gap-2 w-full">
                          <span>{m.label}</span>
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-md font-mono text-[10px] font-bold shrink-0',
                              modoAudio === m.id
                                ? 'bg-[#37FF94]/20 text-[#37FF94]'
                                : 'bg-[#161F2E] text-[#64748B]'
                            )}
                          >
                            {m.badge}
                          </span>
                        </span>
                        <span className="text-[11px] font-normal text-[#94A3B8] leading-relaxed">
                          {m.resumo}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Camera & Microphone device selectors */}
              {!soAssiste && (
                <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="gl-camera-select"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-2"
                    >
                      Câmera
                    </label>
                    <select
                      id="gl-camera-select"
                      value={cameraId}
                      onChange={(e) => onCameraIdChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0F1520] border border-[#1E293B] text-xs font-medium text-[#F4FFF8] outline-none focus:border-[#37FF94]/60"
                    >
                      <option value="">Padrão do sistema</option>
                      {cameras.map((cam, idx) => (
                        <option key={cam.deviceId || idx} value={cam.deviceId}>
                          {cam.label || `Câmera ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="gl-mic-select"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8] mb-2"
                    >
                      Microfone
                    </label>
                    <select
                      id="gl-mic-select"
                      value={micId}
                      onChange={(e) => onMicIdChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0F1520] border border-[#1E293B] text-xs font-medium text-[#F4FFF8] outline-none focus:border-[#37FF94]/60"
                    >
                      <option value="">Padrão do sistema</option>
                      {mics.map((m, idx) => (
                        <option key={m.deviceId || idx} value={m.deviceId}>
                          {m.label || `Microfone ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </section>
              )}
            </div>

            <div className="px-5 pb-5">
              <button
                type="button"
                onClick={() => setConfigAberta(false)}
                className="w-full py-3 rounded-xl bg-[#37FF94] text-[#05070A] font-display font-bold text-sm uppercase tracking-wider transition-colors hover:bg-[#5BFFAA]"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Participants Modal */}
      {painelAberto && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
          onClick={() => setPainelAberto(false)}
        >
          <div
            className="w-full max-w-md max-h-[82dvh] overflow-y-auto rounded-t-3xl md:rounded-3xl border border-[#1E293B] bg-[#0B0F17] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display font-bold text-[#F4FFF8]">Na sala ({total})</h2>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-md font-mono text-[10px] font-bold',
                    modoSfu
                      ? 'bg-[#0E223B] text-[#53A8FF] border border-[#53A8FF]/35'
                      : 'bg-[#0D2B1F] text-[#37FF94] border border-[#37FF94]/35'
                  )}
                >
                  {modoSfu ? 'Servidor' : 'Direto'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPainelAberto(false)}
                className="grid place-items-center w-9 h-9 rounded-xl text-[#94A3B8] hover:text-[#F4FFF8] hover:bg-[#161F2E] transition-colors"
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {/* Local user */}
              <div className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-[#37FF94]/30 bg-[#0D2B1F]/50">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#37FF94]/20 text-[#37FF94] font-mono text-xs font-bold shrink-0">
                  {(nome || 'VC').slice(0, 2).toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-bold text-[#F4FFF8]">
                    {nome || 'Você'} <span className="text-[#94A3B8] font-normal">(você)</span>
                  </p>
                  {(streamsPorPeer.get('__local__')?.length ?? 0) > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {streamsPorPeer.get('__local__')!.map((tipo) => (
                        <span
                          key={tipo}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#05070A]/70 border border-[#37FF94]/35 font-mono text-[10px] font-semibold text-[#37FF94]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D5A]" />
                          {rotuloTipoStream(tipo)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {pingMs > 0 && (
                  <span className="font-mono text-[#37FF94] text-xs font-bold tabular-nums">
                    {pingMs}ms
                  </span>
                )}
              </div>

              {/* Remote participants */}
              {participantes.map((p) => {
                const tipos = streamsPorPeer.get(p.id) ?? [];
                return (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-[#1E293B] bg-[#0F1520]"
                  >
                    <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#161F2E] text-[#94A3B8] font-mono text-xs font-bold shrink-0">
                      {p.nomeExibido.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-bold text-[#F4FFF8]">{p.nomeExibido}</p>
                      {tipos.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {tipos.map((tipo) => (
                            <span
                              key={tipo}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0E223B] border border-[#53A8FF]/35 font-mono text-[10px] font-semibold text-[#53A8FF]"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D5A]" />
                              {rotuloTipoStream(tipo)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {p.pingMs > 0 && (
                      <span className="font-mono text-[#37FF94] text-xs font-bold tabular-nums">
                        {p.pingMs}ms
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

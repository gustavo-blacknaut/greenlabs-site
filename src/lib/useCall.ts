'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ICE_SERVERS,
  ajustarSender,
  formatarParticipantes,
  gerarId,
  candidatosDeServidor,
  motivoDaFalha,
  type ParticipanteFormatado,
  type Qualidade,
} from './webrtc';

export type StreamKind = 'screen' | 'camera' | 'mic';

export type StreamNaTela = {
  id: string;
  streamId: string;
  stream: MediaStream;
  nome: string;
  local: boolean;
  peerId?: string;
  quality?: Qualidade;
  kind?: StreamKind;
  temVideo: boolean;
};

export type DadosConexao = {
  servidor: string;
  nome: string;
  sala: string;
  senha?: string;
};

export type PedidoDeSenha = {
  mensagem: string;
  incorreta: boolean;
};

export class ErroSenhaNecessaria extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroSenhaNecessaria';
  }
}

type MensagemSinalizacao = {
  type: string;
  from?: string;
  to?: string;
  peerId?: string;
  peers?: Array<{ peerId: string; name: string; pingMs?: number }>;
  name?: string;
  kind?: StreamKind;
  pings?: Record<string, number>;
  sdp?: RTCSessionDescriptionInit;
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  streamId?: string;
  id?: string;
  sfu?: boolean;
  message?: string;
  error?: string;
};

function ehRejeicaoDeSenha(code: number, reason: string): boolean {
  const lower = (reason || '').trim().toLowerCase();
  return (
    code === 4001 ||
    code === 1008 ||
    lower.includes('password') ||
    lower.includes('senha') ||
    lower.includes('unauthorized')
  );
}

function mensagemDeSenha(reason: string): string {
  const lower = (reason || '').trim().toLowerCase();
  if (lower.includes('server') || lower.includes('servidor')) {
    return 'Este servidor pede senha';
  }
  return 'Esta sala pede senha';
}

/**
 * Traduz códigos permanentes de fechamento do WebSocket em mensagens claras
 * para o usuário. Quando retorna uma string, NÃO devemos entrar em loop de
 * reconexão automática.
 */
function mensagemRejeicaoPermanente(code: number, reason: string): string | null {
  const motivoLimpo = (reason || '').trim();
  const lower = motivoLimpo.toLowerCase();

  if (code === 1013 || lower.includes('full') || lower.includes('cheia')) {
    return 'Sala cheia. Escolha outra sala ou aguarde alguém sair.';
  }
  if (ehRejeicaoDeSenha(code, reason)) {
    return 'Senha incorreta ou acesso negado pela sala.';
  }
  if (code === 4003 || lower.includes('forbidden')) {
    return 'Acesso negado pela sala.';
  }
  if (code === 4004) {
    return 'Sala não encontrada neste servidor.';
  }
  if (code >= 4000 && code < 5000) {
    return motivoLimpo || 'Conexão recusada pelo servidor.';
  }
  return null;
}

/**
 * Cliente da chamada: um WebSocket para sinalização e uma RTCPeerConnection por
 * participante (P2P) ou uma única conexão com o servidor retransmissor (SFU).
 */
export function useCall() {
  const [conectado, setConectado] = useState(false);
  const [conectando, setConectando] = useState(false);
  const [erro, setErro] = useState('');
  const [precisaDeSenha, setPrecisaDeSenha] = useState<PedidoDeSenha | null>(null);
  const [streams, setStreams] = useState<StreamNaTela[]>([]);
  const [participantes, setParticipantes] = useState<ParticipanteFormatado[]>([]);
  const [pingMs, setPingMs] = useState(0);
  const [reconectando, setReconectando] = useState(false);
  const [modoSfu, setModoSfu] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const peersRef = useRef(new Map<string, RTCPeerConnection>());
  const meuIdRef = useRef<string | null>(null);
  const candidatosPendentesRef = useRef(new Map<string, RTCIceCandidateInit[]>());

  const modoSfuRef = useRef(false);
  const streamsLocaisRef = useRef<StreamNaTela[]>([]);
  const nomesRef = useRef(new Map<string, { nome: string; ping: number }>());
  const metaRef = useRef(new Map<string, { name: string; kind?: StreamKind }>());
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const enviadoEmRef = useRef(0);
  const desligandoRef = useRef(false);
  const pingMsRef = useRef(0);
  const dadosRef = useRef<DadosConexao | null>(null);
  const tentativasRef = useRef(0);
  const reconexaoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const conectarRef = useRef<
    (dados: DadosConexao, ehReconexao?: boolean) => Promise<void>
  >(async () => {});

  useEffect(() => {
    pingMsRef.current = pingMs;
  }, [pingMs]);

  const enviar = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
  }, []);

  const avisarTodos = useCallback(
    (base: Record<string, unknown>) => {
      for (const peerId of nomesRef.current.keys()) {
        enviar({ ...base, to: peerId });
      }
    },
    [enviar]
  );

  const sincronizarParticipantes = useCallback(() => {
    const lista = [...nomesRef.current.entries()].map(([peerId, dados]) => ({
      id: peerId,
      name: dados.nome,
      pingMs: dados.ping || 0,
    }));
    setParticipantes(formatarParticipantes(lista));
  }, []);

  const fazerOfertaRef = useRef<(peerId: string, iceRestart?: boolean) => Promise<void>>(
    async () => {}
  );

  const vagaParaEnviar = (pc: RTCPeerConnection, tipo: string) =>
    pc
      .getTransceivers()
      .find(
        (t) =>
          !t.sender.track &&
          (t.direction === 'sendrecv' || t.direction === 'sendonly') &&
          t.receiver.track?.kind === tipo
      );

  const aplicarCandidatosPendentes = useCallback(async (peerId: string, pc: RTCPeerConnection) => {
    if (!pc.remoteDescription) return;
    const fila = candidatosPendentesRef.current.get(peerId);
    if (!fila?.length) return;
    candidatosPendentesRef.current.delete(peerId);
    for (const candidato of fila) {
      try {
        await pc.addIceCandidate(candidato);
      } catch {}
    }
  }, []);

  const criarPeer = useCallback(
    (peerId: string): RTCPeerConnection => {
      const existente = peersRef.current.get(peerId);
      if (existente) return existente;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peersRef.current.set(peerId, pc);

      let temVideoLocal = false;
      let temAudioLocal = false;
      if (!modoSfuRef.current) {
        for (const item of streamsLocaisRef.current) {
          for (const track of item.stream.getTracks()) {
            const sender = pc.addTrack(track, item.stream);
            if (track.kind === 'video') {
              temVideoLocal = true;
              if (item.quality) void ajustarSender(sender, item.quality);
            } else {
              temAudioLocal = true;
            }
          }
        }

        if (!temVideoLocal) pc.addTransceiver('video', { direction: 'recvonly' });
        if (!temAudioLocal) pc.addTransceiver('audio', { direction: 'recvonly' });
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) enviar({ type: 'ice', to: peerId, candidate: ev.candidate });
      };

      pc.ontrack = (ev) => {
        const stream = ev.streams[0] ?? new MediaStream([ev.track]);
        const streamId = ev.streams[0]?.id ?? ev.track.id;
        const id = `${peerId}:${streamId}`;

        const atualizar = () => {
          const temVideo = stream.getVideoTracks().length > 0;
          const dono = nomesRef.current.get(peerId)?.nome ?? 'Participante';
          setStreams((atual) => {
            const meta =
              metaRef.current.get(id) ??
              [...metaRef.current.entries()].find(([chave]) => chave.endsWith(`:${streamId}`))?.[1];
            const nome = meta?.name ?? `${dono} - ${temVideo ? 'tela' : 'áudio'}`;
            const kind = meta?.kind;
            const existente = atual.find((s) => s.id === id);
            if (existente) {
              if (
                existente.nome === nome &&
                existente.temVideo === temVideo &&
                existente.kind === kind
              ) {
                return atual;
              }
              return atual.map((s) => (s.id === id ? { ...s, nome, temVideo, kind } : s));
            }
            return [...atual, { id, streamId, stream, local: false, peerId, nome, kind, temVideo }];
          });
        };

        atualizar();
        stream.addEventListener('addtrack', atualizar);
        stream.addEventListener('removetrack', () => {
          if (stream.getTracks().length === 0) {
            setStreams((atual) => atual.filter((s) => s.id !== id));
          } else {
            atualizar();
          }
        });
        ev.track.addEventListener(
          'ended',
          () => {
            if (stream.getTracks().every((track) => track.readyState === 'ended')) {
              setStreams((atual) => atual.filter((s) => s.id !== id));
            }
          },
          { once: true }
        );
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') void fazerOfertaRef.current(peerId, true);
      };

      return pc;
    },
    [enviar]
  );

  const fazerOferta = useCallback(
    async (peerId: string, iceRestart = false) => {
      const pc = peersRef.current.get(peerId) ?? criarPeer(peerId);
      try {
        const offer = await pc.createOffer({ iceRestart });
        await pc.setLocalDescription(offer);
        enviar({
          type: 'offer',
          to: peerId,
          sdp: pc.localDescription,
          description: pc.localDescription,
        });
      } catch {
        // Uma oferta que falha é retomada pelo onconnectionstatechange.
      }
    },
    [criarPeer, enviar]
  );

  useEffect(() => {
    fazerOfertaRef.current = fazerOferta;
  }, [fazerOferta]);

  const removerPeer = useCallback(
    (peerId: string) => {
      peersRef.current.get(peerId)?.close();
      peersRef.current.delete(peerId);
      candidatosPendentesRef.current.delete(peerId);
      nomesRef.current.delete(peerId);
      setStreams((atual) => atual.filter((s) => s.peerId !== peerId));
      sincronizarParticipantes();
    },
    [sincronizarParticipantes]
  );

  const removerStreamLocal = useCallback(
    async (id: string) => {
      const item = streamsLocaisRef.current.find((s) => s.id === id);
      streamsLocaisRef.current = streamsLocaisRef.current.filter((s) => s.id !== id);
      setStreams((atual) => atual.filter((s) => s.id !== id));
      if (!item) return;

      for (const track of item.stream.getTracks()) {
        try {
          track.stop();
        } catch {}
      }

      avisarTodos({ type: 'stream-ended', id: item.id, streamId: item.stream.id });

      for (const [peerId, pc] of peersRef.current.entries()) {
        if (modoSfuRef.current) {
          for (const transceptor of pc.getTransceivers()) {
            if (
              transceptor.sender.track &&
              item.stream.getTracks().includes(transceptor.sender.track)
            ) {
              try {
                await transceptor.sender.replaceTrack(null);
              } catch {}
            }
          }
          continue;
        }
        for (const sender of pc.getSenders()) {
          if (sender.track && item.stream.getTracks().includes(sender.track)) {
            try {
              pc.removeTrack(sender);
            } catch {}
          }
        }
        await fazerOferta(peerId);
      }
    },
    [avisarTodos, fazerOferta]
  );

  const publicarStream = useCallback(
    async (
      kind: StreamKind,
      nome: string,
      stream: MediaStream,
      quality?: Qualidade
    ): Promise<StreamNaTela> => {
      const item: StreamNaTela = {
        id: gerarId(),
        streamId: stream.id,
        kind,
        nome,
        stream,
        quality,
        local: true,
        temVideo: stream.getVideoTracks().length > 0,
      };
      streamsLocaisRef.current = [...streamsLocaisRef.current, item];
      setStreams((atual) => [...atual, item]);

      for (const track of stream.getTracks()) {
        track.addEventListener('ended', () => void removerStreamLocal(item.id));
      }

      avisarTodos({
        type: 'stream-meta',
        id: item.id,
        streamId: stream.id,
        name: nome,
        kind,
      });

      for (const [peerId, pc] of peersRef.current.entries()) {
        if (modoSfuRef.current) {
          let precisaRenegociar = false;
          for (const track of stream.getTracks()) {
            const vaga = vagaParaEnviar(pc, track.kind);
            if (vaga) {
              await vaga.sender.replaceTrack(track);
              if (track.kind === 'video' && quality) void ajustarSender(vaga.sender, quality);
            } else {
              // Sem slot livre (ex: tela + câmera simultâneas no SFU): abre novo
              // transceiver sendonly e renegocia com o servidor SFU.
              const transceptor = pc.addTransceiver(track, {
                direction: 'sendonly',
                streams: [stream],
              });
              if (track.kind === 'video' && quality) {
                void ajustarSender(transceptor.sender, quality);
              }
              precisaRenegociar = true;
            }
          }
          if (precisaRenegociar) {
            await fazerOferta(peerId);
          }
          continue;
        }
        for (const track of stream.getTracks()) {
          const sender = pc.addTrack(track, stream);
          if (track.kind === 'video' && quality) void ajustarSender(sender, quality);
        }
        await fazerOferta(peerId);
      }
      return item;
    },
    [avisarTodos, fazerOferta, removerStreamLocal]
  );

  const tratarMensagem = useCallback(
    async (msg: MensagemSinalizacao) => {
      switch (msg.type) {
        case 'joined': {
          tentativasRef.current = 0;
          meuIdRef.current = msg.peerId ?? null;
          const isSfu = msg.sfu === true;
          modoSfuRef.current = isSfu;
          setModoSfu(isSfu);

          for (const peer of msg.peers ?? []) {
            nomesRef.current.set(peer.peerId, { nome: peer.name, ping: peer.pingMs || 0 });
            if (isSfu) continue;
            criarPeer(peer.peerId);
            await fazerOferta(peer.peerId);
          }
          sincronizarParticipantes();
          return;
        }
        case 'peer-joined': {
          if (!msg.peerId) return;
          nomesRef.current.set(msg.peerId, { nome: msg.name ?? 'Participante', ping: 0 });
          if (!modoSfuRef.current) criarPeer(msg.peerId);
          sincronizarParticipantes();
          return;
        }
        case 'peer-left': {
          if (msg.peerId) removerPeer(msg.peerId);
          return;
        }
        case 'room-pings': {
          let mudou = false;
          for (const [peerId, ping] of Object.entries(msg.pings ?? {})) {
            const atual = nomesRef.current.get(peerId);
            if (atual && Number.isFinite(ping) && atual.ping !== ping) {
              atual.ping = ping;
              mudou = true;
            }
          }
          if (mudou) sincronizarParticipantes();
          return;
        }
        case 'pong': {
          setPingMs(Math.max(1, Math.round(performance.now() - enviadoEmRef.current)));
          return;
        }
        case 'stream-meta': {
          if (msg.from && msg.streamId) {
            const meta = {
              name: msg.name ?? '',
              kind: msg.kind,
            };
            metaRef.current.set(`${msg.from}:${msg.streamId}`, meta);
            setStreams((atual) =>
              atual.map((item) =>
                item.streamId === msg.streamId
                  ? { ...item, nome: meta.name || item.nome, kind: msg.kind }
                  : item
              )
            );
          }
          return;
        }
        case 'stream-ended': {
          setStreams((atual) =>
            atual.filter(
              (s) => s.id !== `${msg.from}:${msg.streamId}` && s.streamId !== msg.streamId
            )
          );
          return;
        }
        case 'error': {
          const texto = msg.message || msg.error;
          if (texto) setErro(texto);
          return;
        }
        case 'offer': {
          const desc = msg.sdp ?? msg.description;
          if (!msg.from || !desc) return;
          const pc = peersRef.current.get(msg.from) ?? criarPeer(msg.from);

          const educado =
            msg.from === 'sfu' || (meuIdRef.current ? msg.from < meuIdRef.current : true);
          if (pc.signalingState !== 'stable' && !educado) return;
          if (pc.signalingState !== 'stable') {
            try {
              await pc.setLocalDescription({ type: 'rollback' });
            } catch {}
          }
          await pc.setRemoteDescription(new RTCSessionDescription(desc));
          await aplicarCandidatosPendentes(msg.from, pc);

          const extrasParaRenegociar: Array<{
            track: MediaStreamTrack;
            stream: MediaStream;
            quality?: Qualidade;
          }> = [];

          if (modoSfuRef.current) {
            const marcados = new Set<string>();
            for (const transceptor of pc.getTransceivers()) {
              const tipo = transceptor.receiver.track?.kind;
              if (!tipo || marcados.has(tipo)) continue;
              marcados.add(tipo);
              try {
                transceptor.direction = 'sendrecv';
              } catch {}
            }

            for (const item of streamsLocaisRef.current) {
              for (const track of item.stream.getTracks()) {
                const vaga = vagaParaEnviar(pc, track.kind);
                if (vaga) {
                  await vaga.sender.replaceTrack(track);
                  if (track.kind === 'video' && item.quality) {
                    void ajustarSender(vaga.sender, item.quality);
                  }
                } else {
                  extrasParaRenegociar.push({
                    track,
                    stream: item.stream,
                    quality: item.quality,
                  });
                }
              }
            }
          }

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          enviar({
            type: 'answer',
            to: msg.from,
            sdp: pc.localDescription,
            description: pc.localDescription,
          });

          // Se sobraram faixas locais além dos slots iniciais do SFU, abre
          // transceivers extras e renegocia logo após enviar o answer.
          if (extrasParaRenegociar.length > 0) {
            for (const extra of extrasParaRenegociar) {
              const t = pc.addTransceiver(extra.track, {
                direction: 'sendonly',
                streams: [extra.stream],
              });
              if (extra.track.kind === 'video' && extra.quality) {
                void ajustarSender(t.sender, extra.quality);
              }
            }
            await fazerOferta(msg.from);
          }
          return;
        }
        case 'answer': {
          const desc = msg.sdp ?? msg.description;
          if (!msg.from || !desc) return;
          const pc = peersRef.current.get(msg.from);
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(desc));
            await aplicarCandidatosPendentes(msg.from, pc);
          }
          return;
        }
        case 'ice': {
          if (!msg.from || !msg.candidate) return;
          const pc = peersRef.current.get(msg.from) ?? criarPeer(msg.from);
          if (!pc.remoteDescription) {
            const fila = candidatosPendentesRef.current.get(msg.from) ?? [];
            fila.push(msg.candidate);
            candidatosPendentesRef.current.set(msg.from, fila);
            return;
          }
          try {
            await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
          } catch {}
        }
      }
    },
    [
      aplicarCandidatosPendentes,
      criarPeer,
      enviar,
      fazerOferta,
      removerPeer,
      sincronizarParticipantes,
    ]
  );

  const MAX_TENTATIVAS = 6;

  const agendarReconexao = useCallback(() => {
    const dados = dadosRef.current;
    if (!dados) {
      setConectado(false);
      setConectando(false);
      setErro('A conexão com o servidor caiu.');
      return;
    }

    if (tentativasRef.current >= MAX_TENTATIVAS) {
      setConectado(false);
      setConectando(false);
      setReconectando(false);
      setErro('A conexão com o servidor caiu e não voltou. Verifique se ele ainda está no ar.');
      return;
    }

    tentativasRef.current += 1;
    setReconectando(true);
    const espera =
      Math.min(1000 * 2 ** (tentativasRef.current - 1), 15000) * (0.8 + Math.random() * 0.4);

    if (reconexaoTimerRef.current) clearTimeout(reconexaoTimerRef.current);
    reconexaoTimerRef.current = setTimeout(() => {
      if (desligandoRef.current) return;
      conectarRef.current(dados, true).catch(() => {});
    }, espera);
  }, []);

  const conectar = useCallback(
    ({ servidor, nome, sala, senha }: DadosConexao, ehReconexao = false) =>
      new Promise<void>((resolve, reject) => {
        const candidatos = candidatosDeServidor(servidor);
        const url = candidatos[0];
        if (!url) {
          reject(new Error('Informe o endereço do servidor.'));
          return;
        }
        const proximo = candidatos[1];
        let abriuAlgumaVez = false;
        let resolvido = false;

        if (!ehReconexao) {
          tentativasRef.current = 0;
          setReconectando(false);
        }

        dadosRef.current = { servidor, nome, sala, senha };
        desligandoRef.current = false;
        setConectando(true);

        let ws: WebSocket;
        try {
          ws = new WebSocket(url);
        } catch {
          setConectando(false);
          reject(new Error('Endereço inválido.'));
          return;
        }
        wsRef.current = ws;

        const limite = setTimeout(() => {
          if (ws.readyState !== WebSocket.OPEN) {
            try {
              ws.close();
            } catch {}
            setConectando(false);
            if (!resolvido) {
              resolvido = true;
              reject(new Error(motivoDaFalha(url)));
            }
          }
        }, 10000);

        ws.onopen = () => {
          clearTimeout(limite);
          if (wsRef.current !== ws) {
            ws.close();
            if (!resolvido) {
              resolvido = true;
              reject(new Error('Conexão substituída.'));
            }
            return;
          }
          abriuAlgumaVez = true;
          setConectado(true);
          setConectando(false);
          setReconectando(false);
          setErro('');
          setPrecisaDeSenha(null);

          const joinPayload: Record<string, unknown> = {
            type: 'join',
            roomId: sala || 'call1',
            name: nome || 'Visitante',
          };
          if (senha && senha.trim()) {
            joinPayload.password = senha.trim();
          }
          enviar(joinPayload);

          pingTimerRef.current = setInterval(() => {
            enviadoEmRef.current = performance.now();
            enviar({ type: 'ping', timestamp: Date.now(), rtt: pingMsRef.current });
          }, 2000);

          if (!resolvido) {
            resolvido = true;
            resolve();
          }
        };

        ws.onmessage = (ev) => {
          if (wsRef.current !== ws) return;
          try {
            void tratarMensagem(JSON.parse(ev.data as string) as MensagemSinalizacao).catch(() => {
              if (wsRef.current === ws) ws.close();
            });
          } catch {}
        };

        let tentouAlternativo = false;
        const tentarAlternativo = () => {
          if (tentouAlternativo || !proximo || abriuAlgumaVez) return false;
          tentouAlternativo = true;
          clearTimeout(limite);
          conectarRef
            .current({ servidor: proximo, nome, sala, senha }, ehReconexao)
            .then(
              () => {
                if (!resolvido) {
                  resolvido = true;
                  resolve();
                }
              },
              (err) => {
                if (!resolvido) {
                  resolvido = true;
                  reject(err);
                }
              }
            );
          return true;
        };

        ws.onerror = () => {
          clearTimeout(limite);
          if (wsRef.current !== ws) return;
          if (desligandoRef.current || ws.readyState === WebSocket.OPEN) return;
          if (tentarAlternativo()) return;
          setConectando(false);
          if (!resolvido) {
            resolvido = true;
            reject(new Error(motivoDaFalha(url)));
          }
        };

        ws.onclose = (ev) => {
          clearTimeout(limite);
          if (wsRef.current !== ws) {
            if (!resolvido) {
              resolvido = true;
              reject(new Error('Conexão substituída.'));
            }
            return;
          }
          if (pingTimerRef.current) clearInterval(pingTimerRef.current);

          if (!abriuAlgumaVez && !desligandoRef.current && tentarAlternativo()) return;

          for (const pc of peersRef.current.values()) pc.close();
          peersRef.current.clear();
          candidatosPendentesRef.current.clear();
          meuIdRef.current = null;
          nomesRef.current.clear();
          metaRef.current.clear();
          modoSfuRef.current = false;
          setModoSfu(false);
          setParticipantes([]);
          setStreams((atual) => atual.filter((s) => s.local));

          if (desligandoRef.current) {
            setConectado(false);
            setConectando(false);
            return;
          }

          // Rejeição por senha (4001/1008 ou motivo com "senha"): abre modal de senha
          // sob demanda sem poluir o lobby com erro genérico.
          if (ehRejeicaoDeSenha(ev.code, ev.reason)) {
            if (reconexaoTimerRef.current) clearTimeout(reconexaoTimerRef.current);
            const jaTentouComSenha = Boolean(dadosRef.current?.senha?.trim());
            dadosRef.current = null;
            tentativasRef.current = 0;
            for (const item of streamsLocaisRef.current) {
              for (const track of item.stream.getTracks()) {
                try {
                  track.stop();
                } catch {}
              }
            }
            streamsLocaisRef.current = [];
            setStreams([]);
            setConectado(false);
            setConectando(false);
            setReconectando(false);
            setErro('');
            const mensagem = mensagemDeSenha(ev.reason);
            setPrecisaDeSenha({
              mensagem,
              incorreta: jaTentouComSenha,
            });
            if (!resolvido) {
              resolvido = true;
              reject(new ErroSenhaNecessaria(mensagem));
            }
            return;
          }

          // Rejeição permanente do servidor (ex: 1013 sala cheia):
          // para imediatamente, exibe o erro e NÃO entra em loop de reconexão.
          const erroPermanente = mensagemRejeicaoPermanente(ev.code, ev.reason);
          if (erroPermanente) {
            if (reconexaoTimerRef.current) clearTimeout(reconexaoTimerRef.current);
            dadosRef.current = null;
            tentativasRef.current = 0;
            for (const item of streamsLocaisRef.current) {
              for (const track of item.stream.getTracks()) {
                try {
                  track.stop();
                } catch {}
              }
            }
            streamsLocaisRef.current = [];
            setStreams([]);
            setConectado(false);
            setConectando(false);
            setReconectando(false);
            setErro(erroPermanente);
            if (!resolvido) {
              resolvido = true;
              reject(new Error(erroPermanente));
            }
            return;
          }

          if (!abriuAlgumaVez) {
            setConectado(false);
            setConectando(false);
            const msg = motivoDaFalha(url);
            setErro(msg);
            if (!resolvido) {
              resolvido = true;
              reject(new Error(msg));
            }
            return;
          }

          agendarReconexao();
        };
      }),
    [agendarReconexao, enviar, tratarMensagem]
  );

  useEffect(() => {
    conectarRef.current = conectar;
  }, [conectar]);

  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible') return;
      if (desligandoRef.current || !dadosRef.current) return;
      const ws = wsRef.current;
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
      if (reconexaoTimerRef.current) clearTimeout(reconexaoTimerRef.current);
      tentativasRef.current = 0;
      setReconectando(true);
      conectarRef.current(dadosRef.current, true).catch(() => {});
    };
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('online', aoVoltar);
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('online', aoVoltar);
    };
  }, []);

  const desconectar = useCallback(() => {
    desligandoRef.current = true;
    if (reconexaoTimerRef.current) clearTimeout(reconexaoTimerRef.current);
    dadosRef.current = null;
    tentativasRef.current = 0;
    modoSfuRef.current = false;
    setModoSfu(false);
    setReconectando(false);
    for (const item of streamsLocaisRef.current) {
      for (const track of item.stream.getTracks()) {
        try {
          track.stop();
        } catch {}
      }
    }
    streamsLocaisRef.current = [];
    setStreams([]);
    try {
      wsRef.current?.close();
    } catch {}
  }, []);

  useEffect(() => () => desconectar(), [desconectar]);

  const limparPedidoSenha = useCallback(() => {
    setPrecisaDeSenha(null);
  }, []);

  return {
    conectado,
    conectando,
    reconectando,
    modoSfu,
    erro,
    setErro,
    precisaDeSenha,
    limparPedidoSenha,
    streams,
    participantes,
    pingMs,
    conectar,
    desconectar,
    publicarStream,
    removerStreamLocal,
  };
}

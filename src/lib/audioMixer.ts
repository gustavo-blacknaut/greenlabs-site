'use client';

import { useEffect, useState } from 'react';

export type CanalDeGanho = {
  /** MediaStream pronto para publicar (vídeo original + áudio processado pelo GainNode). */
  stream: MediaStream;
  /** Ajusta o ganho de saída (0 a 1.5). */
  setGain: (valor: number) => void;
  /** Muta/desmuta o canal sem encerrar a captura. */
  setMuted: (mudo: boolean) => void;
  /** Libera o AudioContext e interrompe as faixas originais. */
  dispose: () => void;
};

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

function obterConstrutorAudioContext(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return window.AudioContext ?? (window as WindowWithWebkitAudio).webkitAudioContext ?? null;
}

/**
 * Cria um canal de ganho independente usando Web Audio API (`GainNode`) para
 * controlar o volume de saída (microfone ou áudio de tela/aba) separadamente.
 * Se a stream não tiver áudio ou o navegador não suportar AudioContext, faz
 * fallback seguro para `track.enabled`.
 */
export function criarCanalDeGanho(
  origem: MediaStream,
  ganhoInicial = 1,
  mudoInicial = false
): CanalDeGanho {
  const audioTracks = origem.getAudioTracks();
  const Ctx = obterConstrutorAudioContext();

  if (audioTracks.length === 0 || !Ctx) {
    let mudo = mudoInicial;
    for (const t of audioTracks) t.enabled = !mudo;
    return {
      stream: origem,
      setGain: () => {},
      setMuted: (proximoMudo: boolean) => {
        mudo = proximoMudo;
        for (const t of origem.getAudioTracks()) t.enabled = !mudo;
      },
      dispose: () => {
        for (const t of origem.getTracks()) {
          try {
            t.stop();
          } catch {}
        }
      },
    };
  }

  let ctx: AudioContext | null = null;
  try {
    ctx = new Ctx();
    const audioOnlyStream = new MediaStream(audioTracks);
    const source = ctx.createMediaStreamSource(audioOnlyStream);
    const gainNode = ctx.createGain();
    const destination = ctx.createMediaStreamDestination();

    let ganhoAtual = Math.max(0, Math.min(1.5, ganhoInicial));
    let mudoAtual = mudoInicial;

    const aplicar = () => {
      const valor = mudoAtual ? 0 : ganhoAtual;
      if (ctx) {
        gainNode.gain.setTargetAtTime(valor, ctx.currentTime, 0.015);
      } else {
        gainNode.gain.value = valor;
      }
      for (const t of destination.stream.getAudioTracks()) {
        t.enabled = !mudoAtual;
      }
    };

    source.connect(gainNode);
    gainNode.connect(destination);
    aplicar();

    const combinado = new MediaStream([
      ...origem.getVideoTracks(),
      ...destination.stream.getAudioTracks(),
    ]);

    // Se a faixa de origem encerrar (ex: botão nativo "Parar compartilhamento"),
    // encerramos também a faixa de destino para disparar `ended` no useCall.
    let encerrado = false;
    const encerrarOrigem = () => {
      if (encerrado) return;
      encerrado = true;
      for (const t of destination.stream.getTracks()) {
        try {
          t.stop();
        } catch {}
      }
      try {
        source.disconnect();
        gainNode.disconnect();
      } catch {}
      if (ctx && ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
      ctx = null;
    };

    for (const t of origem.getTracks()) {
      t.addEventListener('ended', encerrarOrigem, { once: true });
    }

    return {
      stream: combinado,
      setGain: (valor: number) => {
        ganhoAtual = Math.max(0, Math.min(1.5, valor));
        if (ctx?.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        aplicar();
      },
      setMuted: (proximoMudo: boolean) => {
        mudoAtual = proximoMudo;
        if (ctx?.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        aplicar();
      },
      dispose: () => {
        encerrarOrigem();
        for (const t of origem.getTracks()) {
          try {
            t.stop();
          } catch {}
        }
      },
    };
  } catch {
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {});
    }
    return {
      stream: origem,
      setGain: () => {},
      setMuted: (proximoMudo: boolean) => {
        for (const t of origem.getAudioTracks()) t.enabled = !proximoMudo;
      },
      dispose: () => {
        for (const t of origem.getTracks()) {
          try {
            t.stop();
          } catch {}
        }
      },
    };
  }
}

let sharedAnalyserCtx: AudioContext | null = null;

function pegarAnalyserContext(): AudioContext | null {
  const Ctx = obterConstrutorAudioContext();
  if (!Ctx) return null;
  if (!sharedAnalyserCtx || sharedAnalyserCtx.state === 'closed') {
    try {
      sharedAnalyserCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAnalyserCtx.state === 'suspended') {
    void sharedAnalyserCtx.resume().catch(() => {});
  }
  return sharedAnalyserCtx;
}

/**
 * Mede o nível de atividade de áudio (0..1) de uma MediaStream usando
 * Web Audio `AnalyserNode` com `requestAnimationFrame` throttled (~16fps)
 * e limpeza completa ao desmontar.
 */
export function useAudioLevel(stream: MediaStream | null, ativo: boolean): number {
  const [nivel, setNivel] = useState(0);

  useEffect(() => {
    if (!ativo || !stream) {
      return;
    }

    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) {
      return;
    }

    const ctx = pegarAnalyserContext();
    if (!ctx) return;

    let source: MediaStreamAudioSourceNode | null = null;
    let analyser: AnalyserNode | null = null;
    let rafId = 0;
    let ultimoUpdate = 0;
    let desmontado = false;
    let atualizarVisibilidade: () => void;

    try {
      const audioOnly = new MediaStream(audioTracks);
      source = ctx.createMediaStreamSource(audioOnly);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      const dados = new Uint8Array(analyser.frequencyBinCount);

      const medir = (agora: number) => {
        if (desmontado || !analyser) return;
        rafId = window.requestAnimationFrame(medir);

        // Throttle para ~16fps para manter o React leve mesmo com vários streams
        if (agora - ultimoUpdate < 60) return;
        ultimoUpdate = agora;

        const algumaHabilitada = audioTracks.some(
          (t) => t.readyState === 'live' && t.enabled
        );
        if (!algumaHabilitada) {
          setNivel(0);
          return;
        }

        analyser.getByteTimeDomainData(dados);
        let soma = 0;
        for (let i = 0; i < dados.length; i += 1) {
          const centrado = (dados[i] - 128) / 128;
          soma += centrado * centrado;
        }
        const rms = Math.sqrt(soma / dados.length);
        // Curva perceptiva suave (ganho visual para voz e jogos)
        const normalizado = Math.min(1, Math.pow(rms * 3.6, 0.85));
        setNivel(normalizado < 0.02 ? 0 : normalizado);
      };

      atualizarVisibilidade = () => {
        window.cancelAnimationFrame(rafId);
        if (!document.hidden) rafId = window.requestAnimationFrame(medir);
      };
      document.addEventListener('visibilitychange', atualizarVisibilidade);
      atualizarVisibilidade();
    } catch {
      return;
    }

    return () => {
      desmontado = true;
      document.removeEventListener('visibilitychange', atualizarVisibilidade);
      if (rafId) window.cancelAnimationFrame(rafId);
      try {
        source?.disconnect();
        analyser?.disconnect();
      } catch {}
    };
  }, [ativo, stream]);

  return ativo && stream ? nivel : 0;
}
